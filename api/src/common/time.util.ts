import { DateTime, IANAZone } from "luxon";
import { MAX_ADVANCE_DAYS } from "./constants";

export const DEFAULT_VENUE_TIME_ZONE = "Asia/Damascus";

export function getVenueTimeZone(): string {
  return process.env.VENUE_TIME_ZONE?.trim() || DEFAULT_VENUE_TIME_ZONE;
}

export function assertValidVenueTimeZone(zone = getVenueTimeZone()): void {
  if (!IANAZone.isValidZone(zone)) {
    throw new Error(
      `VENUE_TIME_ZONE must be a valid IANA time zone; received "${zone}".`,
    );
  }
}

export function parseHour(time: string): number {
  return Number(time.split(":")[0]);
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function toDateString(date: Date, zone = getVenueTimeZone()): string {
  const value = DateTime.fromJSDate(date).setZone(zone).toISODate();
  if (!value) throw new Error("Unable to format the venue date.");
  return value;
}

export function toDateTime(
  date: string,
  hour: number,
  zone = getVenueTimeZone(),
): Date {
  const value = DateTime.fromISO(`${date}T${formatHour(hour)}`, { zone });
  if (!value.isValid) {
    throw new Error("Unable to build the venue date and time.");
  }
  return value.toJSDate();
}

export function toDatabaseDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

export function fromDatabaseDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isPastSlot(
  date: string,
  hour: number,
  now: Date,
  zone = getVenueTimeZone(),
): boolean {
  return toDateTime(date, hour, zone) <= now;
}

export function isWithinBookingWindow(
  date: string,
  now: Date,
  zone = getVenueTimeZone(),
): boolean {
  const requested = DateTime.fromISO(date, { zone }).startOf("day");
  const today = DateTime.fromJSDate(now).setZone(zone).startOf("day");
  return (
    requested.isValid &&
    requested >= today &&
    requested <= today.plus({ days: MAX_ADVANCE_DAYS })
  );
}
