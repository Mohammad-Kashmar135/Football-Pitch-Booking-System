import { ClockService } from "../common/clock.service";
import { PitchesService } from "../pitches/pitches.service";
import { PricingService } from "./pricing.service";

describe("PricingService", () => {
  const clock = {
    now: () => new Date("2026-06-10T09:30:00.000Z"),
  } as ClockService;
  const service = new PricingService(clock);
  const pitch = new PitchesService().findById("pitch-a");

  beforeAll(() => {
    process.env.VENUE_TIME_ZONE = "Asia/Damascus";
  });

  it("prices normal and peak hours independently", () => {
    expect(service.calculateTotalPrice(pitch, 17, 2)).toBe(50);
  });

  it("returns a detailed quote", () => {
    expect(service.getQuote(pitch, "2026-06-11", "17:00", 2)).toMatchObject({
      startTime: "17:00",
      endTime: "19:00",
      durationHours: 2,
      totalPrice: 50,
      hours: [
        { startTime: "17:00", price: 20, isPeak: false },
        { startTime: "18:00", price: 30, isPeak: true },
      ],
    });
  });

  it("rejects a past date", () => {
    expect(() => service.getQuote(pitch, "2026-06-09", "17:00", 1)).toThrow(
      /from today up to 14 days/,
    );
  });
});
