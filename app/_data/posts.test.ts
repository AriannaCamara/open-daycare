import { describe, expect, it } from "vitest";
import { formatPostTime } from "./posts";

describe("formatPostTime", () => {
  it("formats an instant in the daycare timezone", () => {
    // 17:30 UTC = 14:30 en Argentina.
    expect(formatPostTime("2026-12-07T17:30:00.000Z")).toBe("14:30");
  });

  it("formats another instant with leading zero", () => {
    // 09:05 UTC = 06:05 en Argentina.
    expect(formatPostTime("2026-12-07T09:05:00.000Z")).toBe("06:05");
  });
});
