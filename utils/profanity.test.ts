import { describe, expect, it } from "vitest";
import { containsProfanity } from "./profanity";

describe("containsProfanity", () => {
  it("returns false for clean text", () => {
    expect(containsProfanity("Qué lindo día en la guardería")).toBe(false);
  });

  it("returns true when the text contains a banned word", () => {
    expect(containsProfanity("esto es una mierda")).toBe(true);
  });

  it("matches regardless of case", () => {
    expect(containsProfanity("Mierda, otra vez")).toBe(true);
    expect(containsProfanity("Qué CAbrón")).toBe(true);
  });

  it("matches whole words only, not substrings", () => {
    expect(containsProfanity("computo las horas de siesta")).toBe(false);
    expect(containsProfanity("hoy comió puta")).toBe(true);
  });
});
