import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { DateTime } from "luxon";
import request = require("supertest");
import { AppModule } from "../src/app.module";
import { AllExceptionsFilter } from "../src/common/all-exceptions.filter";
import { createValidationPipe } from "../src/common/validation.pipe";
import { PrismaService } from "../src/prisma/prisma.service";

describe("Football Pitch Booking API (e2e)", () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    if (!process.env.DATABASE_URL?.toLowerCase().includes("test")) {
      throw new Error('E2E tests require a DATABASE_URL containing "test".');
    }
    process.env.VENUE_TIME_ZONE = "Asia/Damascus";

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    app.useGlobalPipes(createValidationPipe());
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    prisma = app.get(PrismaService);
    await prisma.booking.deleteMany();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await app.close();
  });

  it("lists the pitch catalogue", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/pitches")
      .expect(200);
    expect(response.body).toHaveLength(4);
  });

  it("rejects past quotes and string booking durations", async () => {
    await request(app.getHttpServer())
      .get("/api/pitches/pitch-a/quote")
      .query({ date: "2020-01-01", startTime: "10:00", durationHours: 1 })
      .expect(400);

    const date = DateTime.now()
      .setZone("Asia/Damascus")
      .plus({ days: 2 })
      .toISODate();
    await request(app.getHttpServer())
      .post("/api/bookings")
      .send({
        pitchId: "pitch-a",
        date,
        startTime: "12:00",
        durationHours: "1",
        customerName: "Test User",
        customerPhone: "0999999999",
      })
      .expect(400);
  });

  it("persists, finds and cancels a booking", async () => {
    const date = DateTime.now()
      .setZone("Asia/Damascus")
      .plus({ days: 3 })
      .toISODate();
    const created = await request(app.getHttpServer())
      .post("/api/bookings")
      .send({
        pitchId: "pitch-b",
        date,
        startTime: "14:00",
        durationHours: 1,
        customerName: "Persistent User",
        customerPhone: "0999999998",
      })
      .expect(201);

    expect(created.body.code).toMatch(/^PB-[A-F0-9]{16}$/);

    await request(app.getHttpServer())
      .post("/api/bookings/find")
      .send({ code: created.body.code, customerPhone: "0999999998" })
      .expect(200)
      .expect(({ body }) => expect(body.status).toBe("Confirmed"));

    await request(app.getHttpServer())
      .patch(`/api/bookings/${created.body.code}/cancel`)
      .send({ customerPhone: "0999999998" })
      .expect(200)
      .expect(({ body }) => expect(body.status).toBe("Cancelled"));
  });

  it("allows only one of two concurrent overlapping bookings", async () => {
    const date = DateTime.now()
      .setZone("Asia/Damascus")
      .plus({ days: 4 })
      .toISODate();
    const payload = {
      pitchId: "pitch-c",
      date,
      startTime: "18:00",
      durationHours: 2,
      customerName: "Concurrent User",
      customerPhone: "0999999997",
    };

    const responses = await Promise.all([
      request(app.getHttpServer()).post("/api/bookings").send(payload),
      request(app.getHttpServer()).post("/api/bookings").send(payload),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([
      201, 409,
    ]);
    expect(
      await prisma.booking.count({
        where: {
          pitchId: "pitch-c",
          bookingDate: new Date(`${date}T00:00:00.000Z`),
        },
      }),
    ).toBe(1);
  });
});
