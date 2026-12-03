import { describe, it, expect } from "vitest";
import { formatWaste, formatDuration, cn } from "./utils";

describe("formatWaste", () => {
  it("formats kg values >= 1 with one decimal", () => {
    expect(formatWaste(1.5)).toBe("1.5 kg");
    expect(formatWaste(2)).toBe("2.0 kg");
  });

  it("formats sub-kg values in grams", () => {
    expect(formatWaste(0.5)).toBe("500 g");
    expect(formatWaste(0.123)).toBe("123 g");
  });
});

describe("formatDuration", () => {
  it("formats sub-hour durations in minutes", () => {
    expect(formatDuration(0.5)).toBe("30 min");
    expect(formatDuration(0.25)).toBe("15 min");
  });

  it("formats 1 hour correctly", () => {
    expect(formatDuration(1)).toBe("1 hour");
  });

  it("formats multi-hour durations", () => {
    expect(formatDuration(3)).toBe("3 hours");
  });
});

describe("cn", () => {
  it("merges class names correctly", () => {
    expect(cn("px-4", "py-2")).toBe("px-4 py-2");
  });

  it("resolves tailwind conflicts (last wins)", () => {
    const result = cn("px-4", "px-8");
    expect(result).toBe("px-8");
  });

  it("handles conditional classes", () => {
    expect(cn("base", false && "skip", "include")).toBe("base include");
  });

  it("keeps a type-scale size next to a text colour", () => {
    expect(cn("text-small text-ink", "text-ink-muted")).toBe("text-small text-ink-muted");
  });
});
