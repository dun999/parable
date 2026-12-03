import { describe, expect, it } from "vitest";
import { PRESET_BY_ID } from "@/lib/costume/catalog";
import { flattenSvgColors, mixOklab } from "./flatten";

describe("mixOklab", () => {
  it("returns the end colors at 100% and 0%", () => {
    expect(mixOklab("#ff0000", 100, "#0000ff")).toBe("#ff0000");
    expect(mixOklab("#ff0000", 0, "#0000ff")).toBe("#0000ff");
  });

  it("mixes black and white to a perceptual mid grey, and expands short hex", () => {
    // oklab L=0.5 is about #636363, darker than the sRGB midpoint #808080
    expect(mixOklab("#000", 50, "#fff")).toBe("#636363");
  });

  it("clamps the percentage and rejects non-hex input", () => {
    expect(mixOklab("#123456", 150, "#abcdef")).toBe("#123456");
    expect(mixOklab("red", 50, "#fff")).toBeNull();
  });
});

describe("flattenSvgColors", () => {
  const look = PRESET_BY_ID.knight.look;

  it("swaps slot variables for the look's colors", () => {
    const svg = `<path fill="var(--head-main,#111111)" stroke="var(--legs-trim, #222222)"/>`;
    expect(flattenSvgColors(svg, look)).toBe(`<path fill="${look.colors.head.main}" stroke="${look.colors.legs.trim}"/>`);
  });

  it("uses the inline fallback without a look", () => {
    expect(flattenSvgColors(`fill="var(--torso-main,#abcabc)"`)).toBe(`fill="#abcabc"`);
  });

  it("resolves nested color-mix() over several passes", () => {
    const svg = `fill="color-mix(in oklab, color-mix(in oklab, #000000 50%, #ffffff) 100%, #ff0000)"`;
    expect(flattenSvgColors(svg)).toBe(`fill="#636363"`);
  });

  it("leaves no var() or color-mix() behind in a mixed expression", () => {
    const svg = `fill="color-mix(in oklab, var(--back-main,#7a2333) 60%, #000000)"`;
    const out = flattenSvgColors(svg, look);
    expect(out).not.toMatch(/var\(|color-mix\(/);
    expect(out).toMatch(/^fill="#[0-9a-f]{6}"$/);
  });
});
