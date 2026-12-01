import { describe, it, expect } from "vitest";
import { formatWaste, formatDuration, difficultyColor, difficultyBg, cn } from "./utils";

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

describe("difficultyColor", () => {
  it("returns emerald for easy", () => {
    expect(difficultyColor("easy")).toContain("emerald");
  });

  it("returns amber for medium", () => {
    expect(difficultyColor("medium")).toContain("amber");
  });

  it("returns red for hard", () => {
    expect(difficultyColor("hard")).toContain("red");
  });

  it("returns zinc for unknown", () => {
    expect(difficultyColor("unknown")).toContain("zinc");
  });
});

describe("difficultyBg", () => {
  it("returns different classes for each difficulty", () => {
    const easy = difficultyBg("easy");
    const medium = difficultyBg("medium");
    const hard = difficultyBg("hard");
    expect(easy).not.toBe(medium);
    expect(medium).not.toBe(hard);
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
});
