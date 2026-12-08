import { describe, expect, it } from "vitest";
import { daycareShortName } from "./daycare";

describe("daycareShortName", () => {
  it("drops the Guardería prefix", () => {
    expect(daycareShortName("Guardería Sala Soles")).toBe("Sala Soles");
    expect(daycareShortName("guardería Peques")).toBe("Peques");
  });

  it("keeps the name when there is no prefix", () => {
    expect(daycareShortName("Sala Soles")).toBe("Sala Soles");
  });

  it("falls back to the full name when nothing remains", () => {
    expect(daycareShortName("Guardería")).toBe("Guardería");
  });
});
