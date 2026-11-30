import { randomBytes } from "node:crypto";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { CANCEL_LIMIT_HOURS } from "../common/constants";
import { ClockService } from "../common/clock.service";
import {
  formatHour,
  isPastSlot,
  isWithinBookingWindow,
  parseHour,
  toDateTime,
} from "../common/time.util";
import { PitchesService } from "../pitches/pitches.service";
import { PricingService } from "../pricing/pricing.service";
import { BookingsStore } from "./bookings.store";
import { BookingResponse, StoredBooking } from "./bookings.types";
import { CancelBookingDto } from "./dto/CancelBookingDto";
import { CreateBookingDto } from "./dto/CreateBookingDto";
import { FindBookingDto } from "./dto/FindBookingDto";

const BOOKING_WINDOW_MESSAGE =
  "Bookings can only be made from today up to 14 days in advance.";

@Injectable()
export class BookingsService {
  constructor(
    private readonly store: BookingsStore,
    private readonly pitchesService: PitchesService,
    private readonly pricingService: PricingService,
    private readonly clock: ClockService,
  ) {}

  async createBooking(dto: CreateBookingDto): Promise<BookingResponse> {
    const now = this.clock.now();
    const pitch = this.pitchesService.findById(dto.pitchId);

    if (!isWithinBookingWindow(dto.date, now)) {
      throw new BadRequestException(BOOKING_WINDOW_MESSAGE);
    }

    const startHour = parseHour(dto.startTime);
    const endHour = startHour + dto.durationHours;

    if (
      startHour < parseHour(pitch.openingTime) ||
      endHour > parseHour(pitch.closingTime)
    ) {
      throw new BadRequestException(
        "The booking must be within the pitch's opening hours.",
      );
    }

    if (isPastSlot(dto.date, startHour, now)) {
      throw new BadRequestException(
        "This time has already started or passed. Please choose a future time.",
      );
    }

    const booking: StoredBooking = {
      code: this.generateBookingCode(),
      pitchId: pitch.id,
      date: dto.date,
      startTime: formatHour(startHour),
      endTime: formatHour(endHour),
      durationHours: dto.durationHours,
      customerName: dto.customerName,
      customerPhone: dto.customerPhone,
      totalPrice: this.pricingService.calculateTotalPrice(
        pitch,
        startHour,
        dto.durationHours,
      ),
      status: "Confirmed",
      createdAt: now.toISOString(),
    };

    const created = await this.store.createIfAvailable(booking);
    if (!created) {
      throw new ConflictException(
        "This time is already booked on this pitch. Please choose another time.",
      );
    }

    return this.toBookingResponse(created);
  }

  getBookingStatus(
    booking: StoredBooking,
    now: Date,
  ): "Confirmed" | "Cancelled" | "Completed" {
    if (booking.status === "Cancelled") return "Cancelled";

    const endDateTime = toDateTime(booking.date, parseHour(booking.endTime));
    return endDateTime <= now ? "Completed" : "Confirmed";
  }

  canCancel(booking: StoredBooking, now: Date): boolean {
    if (this.getBookingStatus(booking, now) !== "Confirmed") return false;

    const startDateTime = toDateTime(
      booking.date,
      parseHour(booking.startTime),
    );
    const limitMs = CANCEL_LIMIT_HOURS * 60 * 60 * 1000;
    return startDateTime.getTime() - now.getTime() > limitMs;
  }

  toBookingResponse(booking: StoredBooking): BookingResponse {
    const now = this.clock.now();
    const pitch = this.pitchesService.findById(booking.pitchId);

    return {
      code: booking.code,
      pitchId: booking.pitchId,
      pitchName: pitch.name,
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
      durationHours: booking.durationHours,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      totalPrice: booking.totalPrice,
      status: this.getBookingStatus(booking, now),
      canCancel: this.canCancel(booking, now),
      createdAt: booking.createdAt,
      ...(booking.cancelledAt ? { cancelledAt: booking.cancelledAt } : {}),
    };
  }

  async findBooking(dto: FindBookingDto): Promise<BookingResponse> {
    const booking = await this.store.findByCode(dto.code);

    if (!booking || booking.customerPhone !== dto.customerPhone) {
      throw new NotFoundException(
        "Booking not found. Check your phone number and booking code.",
      );
    }

    return this.toBookingResponse(booking);
  }

  async cancelBooking(
    code: string,
    dto: CancelBookingDto,
  ): Promise<BookingResponse> {
    const now = this.clock.now();
    const booking = await this.store.findByCode(code);

    if (!booking || booking.customerPhone !== dto.customerPhone) {
      throw new NotFoundException(
        "Booking not found. Check your phone number and booking code.",
      );
    }
    if (booking.status === "Cancelled") {
      throw new BadRequestException("This booking is already cancelled.");
    }
    if (this.getBookingStatus(booking, now) === "Completed") {
      throw new BadRequestException(
        "This booking is completed and cannot be cancelled.",
      );
    }
    if (!this.canCancel(booking, now)) {
      throw new BadRequestException(
        "Cancellation is no longer possible. The match starts in 2 hours or less.",
      );
    }
    if (!booking.id)
      throw new Error("Stored booking is missing its identifier.");

    const cancelled = await this.store.cancelConfirmed(booking.id, now);
    if (!cancelled) {
      throw new ConflictException("This booking was already updated.");
    }

    return this.toBookingResponse(cancelled);
  }

  private generateBookingCode(): string {
    return `PB-${randomBytes(8).toString("hex").toUpperCase()}`;
  }
}
