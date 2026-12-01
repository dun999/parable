import { describe, it, expect } from "vitest";
import {
  buildMaterialAnalysisPrompt,
  buildCostumeGenerationPrompt,
  buildRenderPrompt,
} from "./prompts";

describe("buildMaterialAnalysisPrompt", () => {
  it("contains JSON schema requirement", () => {
    const prompt = buildMaterialAnalysisPrompt();
    expect(prompt).toContain("JSON");
    expect(prompt).toContain("condition");
    expect(prompt).toContain("costumeUsefulness");
  });

  it("asks for an array response", () => {
    const prompt = buildMaterialAnalysisPrompt();
    expect(prompt).toContain("array");
  });
});

describe("buildCostumeGenerationPrompt", () => {
  it("includes provided materials", () => {
    const prompt = buildCostumeGenerationPrompt(
      "1. cardboard — color: brown",
      "Height: 170cm",
      "scary"
    );
    expect(prompt).toContain("cardboard");
    expect(prompt).toContain("170cm");
    expect(prompt).toContain("scary");
  });

  it("omits preferences section when not provided", () => {
    const prompt = buildCostumeGenerationPrompt("cardboard", "170cm");
    expect(prompt).not.toContain("preferences:");
  });

  it("includes all required schema fields", () => {
    const prompt = buildCostumeGenerationPrompt("cardboard", "170cm");
    for (const field of ["costumeName", "components", "assemblySteps", "safetyNotes", "wasteDivertedKg", "difficultyLevel"]) {
      expect(prompt).toContain(field);
    }
  });
});

describe("buildRenderPrompt", () => {
  it("includes costume name and render prompt", () => {
    const result = buildRenderPrompt("Cardboard Knight", "A knight in shining cardboard");
    expect(result).toContain("Cardboard Knight");
    expect(result).toContain("knight in shining cardboard");
  });
});
