import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { calculateAge, formatBirthDate, formatNoteDate } from "./child-mapper";

describe("calculateAge", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Hoy fijo: 7 dic 2026 al mediodía (la función usa la fecha local).
    vi.setSystemTime(new Date(2026, 11, 7, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns 0 for a birth that is not a year old yet", () => {
    expect(calculateAge("2026-12-06")).toBe(0);
  });

  it("returns the age for a distant birth", () => {
    expect(calculateAge("2010-05-01")).toBe(16);
  });

  it("counts the age on the exact birthday", () => {
    expect(calculateAge("2025-12-07")).toBe(1);
  });

  it("does not count the birthday until the day arrives", () => {
    expect(calculateAge("2025-12-08")).toBe(0);
  });
});

describe("formatBirthDate", () => {
  it("formats an ISO date as DD mon YYYY", () => {
    expect(formatBirthDate("2020-05-03")).toBe("03 may 2020");
    expect(formatBirthDate("2019-12-25")).toBe("25 dic 2019");
  });
});

describe("formatNoteDate", () => {
  it("formats a timestamp in the daycare timezone", () => {
    // 11/11 15:00 UTC = 11/11 12:00 en Argentina.
    expect(formatNoteDate("2026-11-11T15:00:00.000Z")).toBe("11 nov 2026");
  });

  it("uses the daycare day even when UTC already changed it", () => {
    // 11/11 02:00 UTC = 10/11 23:00 en Argentina.
    expect(formatNoteDate("2026-11-11T02:00:00.000Z")).toBe("10 nov 2026");
  });
});
