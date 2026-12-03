import { describe, expect, it } from "vitest";
import { GLOW_POTS, HEX, PAINT_POTS, binColors, colorFromName, colorWord, nearColor } from "./colors";

describe("colours", () => {
  it("reads colour words and hexes from scanned materials", () => {
    expect(colorFromName("dark green")).toBe("#3c8a55");
    expect(colorFromName("#3A2F46")).toBe("#3a2f46");
    expect(colorFromName("plaid")).toBeNull();
    expect(binColors([{ color: ["silver"] }, { color: ["Foil", "red"] }])).toEqual(["#c3c7cf", "#c8463a"]);
  });

  it("treats near-identical swatches as the same colour", () => {
    expect(nearColor("#c3c7cf", "#c9ccd3")).toBe(true);
    expect(nearColor("#c3c7cf", "#efe3c8")).toBe(false);
  });

  it("offers distinct, valid pots", () => {
    for (const pots of [PAINT_POTS, GLOW_POTS]) {
      expect(pots.every((c) => HEX.test(c))).toBe(true);
      for (let i = 0; i < pots.length; i++) for (let j = i + 1; j < pots.length; j++) expect(nearColor(pots[i]!, pots[j]!)).toBe(false);
    }
  });

  it("names colours in plain words", () => {
    expect(colorWord("#1f1d26")).toBe("black");
    expect(colorWord("#c8463a")).toBe("red");
  });
});
