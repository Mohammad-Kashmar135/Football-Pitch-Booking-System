import { Injectable } from "@nestjs/common";
import { Booking, BookingStatus } from "@prisma/client";
import {
  fromDatabaseDate,
  parseHour,
  toDatabaseDate,
} from "../common/time.util";
import { PrismaService } from "../prisma/prisma.service";
import { StoredBooking } from "./bookings.types";

@Injectable()
export class BookingsStore {
  constructor(private readonly prisma: PrismaService) {}

  async findByCode(code: string): Promise<StoredBooking | undefined> {
    const booking = await this.prisma.booking.findUnique({ where: { code } });
    return booking ? this.toStoredBooking(booking) : undefined;
  }

  async findActiveByPitchAndDate(
    pitchId: string,
    date: string,
  ): Promise<StoredBooking[]> {
    const rows = await this.prisma.booking.findMany({
      where: {
        pitchId,
        bookingDate: toDatabaseDate(date),
        status: BookingStatus.CONFIRMED,
      },
      orderBy: { startHour: "asc" },
    });
    return rows.map((row) => this.toStoredBooking(row));
  }

  async createIfAvailable(
    booking: StoredBooking,
  ): Promise<StoredBooking | null> {
    return this.prisma.$transaction(async (transaction) => {
      const lockKey = `${booking.pitchId}:${booking.date}`;
      await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const startHour = parseHour(booking.startTime);
      const endHour = parseHour(booking.endTime);
      const overlap = await transaction.booking.findFirst({
        where: {
          pitchId: booking.pitchId,
          bookingDate: toDatabaseDate(booking.date),
          status: BookingStatus.CONFIRMED,
          startHour: { lt: endHour },
          endHour: { gt: startHour },
        },
        select: { id: true },
      });

      if (overlap) return null;

      const created = await transaction.booking.create({
        data: {
          code: booking.code,
          pitchId: booking.pitchId,
          bookingDate: toDatabaseDate(booking.date),
          startHour,
          endHour,
          durationHours: booking.durationHours,
          customerName: booking.customerName,
          customerPhone: booking.customerPhone,
          totalPrice: booking.totalPrice,
          status: BookingStatus.CONFIRMED,
          createdAt: new Date(booking.createdAt),
        },
      });

      return this.toStoredBooking(created);
    });
  }

  async cancelConfirmed(
    id: string,
    cancelledAt: Date,
  ): Promise<StoredBooking | null> {
    const result = await this.prisma.booking.updateMany({
      where: { id, status: BookingStatus.CONFIRMED },
      data: { status: BookingStatus.CANCELLED, cancelledAt },
    });
    if (result.count !== 1) return null;

    const updated = await this.prisma.booking.findUniqueOrThrow({
      where: { id },
    });
    return this.toStoredBooking(updated);
  }

  private toStoredBooking(booking: Booking): StoredBooking {
    return {
      id: booking.id,
      code: booking.code,
      pitchId: booking.pitchId,
      date: fromDatabaseDate(booking.bookingDate),
      startTime: `${String(booking.startHour).padStart(2, "0")}:00`,
      endTime: `${String(booking.endHour).padStart(2, "0")}:00`,
      durationHours: booking.durationHours as 1 | 2,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      totalPrice: booking.totalPrice,
      status:
        booking.status === BookingStatus.CANCELLED ? "Cancelled" : "Confirmed",
      createdAt: booking.createdAt.toISOString(),
      ...(booking.cancelledAt
        ? { cancelledAt: booking.cancelledAt.toISOString() }
        : {}),
    };
  }
}
