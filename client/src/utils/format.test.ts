import { describe, expect, it } from "vitest";
import { formatDate, formatDuration, formatPrice, formatTime } from "./format";

describe("format utilities", () => {
  it("formats valid dates without timezone shifts", () => {
    expect(formatDate("2026-10-16")).toBe("Fri, 16 Oct 2026");
  });

  it("leaves invalid dates unchanged", () => {
    expect(formatDate("2026-02-31")).toBe("2026-02-31");
  });

  it("formats prices, times and durations", () => {
    expect(formatPrice(30)).toBe("$30");
    expect(formatTime("8:00")).toBe("08:00");
    expect(formatDuration(2)).toBe("2 hours");
  });
});
