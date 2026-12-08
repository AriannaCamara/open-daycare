import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatRelativeTime } from "./announcements";

describe("formatRelativeTime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("labels an event from minutes ago", () => {
    expect(formatRelativeTime("2026-12-07T11:48:00.000Z")).toBe("Hace 12 min");
  });

  it("labels an event from hours ago", () => {
    expect(formatRelativeTime("2026-12-07T07:00:00.000Z")).toBe("Hace 5 h");
  });

  it("falls back to date and time for older events", () => {
    expect(formatRelativeTime("2026-12-04T14:30:00.000Z")).toBe(
      "04/12 11:30",
    );
  });
});
