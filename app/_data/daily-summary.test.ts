import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatSleepMinutes, todayUtcDate } from "./daily-summary";

describe("formatSleepMinutes", () => {
  it("formats zero minutes", () => {
    expect(formatSleepMinutes(0)).toBe("0h");
  });

  it("formats minutes below an hour", () => {
    expect(formatSleepMinutes(45)).toBe("0h 45");
  });

  it("formats hours with minutes", () => {
    expect(formatSleepMinutes(90)).toBe("1h 30");
  });

  it("formats whole hours without minutes", () => {
    expect(formatSleepMinutes(120)).toBe("2h");
  });
});

describe("todayUtcDate", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the current UTC day as YYYY-MM-DD", () => {
    vi.setSystemTime(new Date("2026-12-07T15:30:00.000Z"));
    expect(todayUtcDate()).toBe("2026-12-07");
  });

  it("uses the UTC day, not the local one", () => {
    // 08/12 01:00 UTC sigue siendo 07/12 en Argentina.
    vi.setSystemTime(new Date("2026-12-08T01:00:00.000Z"));
    expect(todayUtcDate()).toBe("2026-12-08");
  });
});
