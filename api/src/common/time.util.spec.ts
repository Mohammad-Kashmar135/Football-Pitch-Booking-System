import { isPastSlot, isWithinBookingWindow, toDateString } from "./time.util";

describe("time utilities", () => {
  const zone = "Asia/Damascus";
  const now = new Date("2026-06-10T09:30:00.000Z"); // 12:30 in Damascus

  it("uses the venue timezone when formatting dates", () => {
    expect(toDateString(now, zone)).toBe("2026-06-10");
  });

  it("accepts today through the next 14 days only", () => {
    expect(isWithinBookingWindow("2026-06-10", now, zone)).toBe(true);
    expect(isWithinBookingWindow("2026-06-24", now, zone)).toBe(true);
    expect(isWithinBookingWindow("2026-06-09", now, zone)).toBe(false);
    expect(isWithinBookingWindow("2026-06-25", now, zone)).toBe(false);
  });

  it("marks a slot as past in venue local time", () => {
    expect(isPastSlot("2026-06-10", 12, now, zone)).toBe(true);
    expect(isPastSlot("2026-06-10", 13, now, zone)).toBe(false);
  });
});
