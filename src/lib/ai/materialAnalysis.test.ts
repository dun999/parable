import { describe, expect, it, vi } from "vitest";
import { IdentifiedMaterialSchema, repairMaterial, stripFences } from "./materialAnalysis";

vi.mock("@/lib/env", () => ({ env: { OPENROUTER_API_KEY: "", OPENAI_API_KEY: "", BOUNDLESS_API_KEY: "" } }));

describe("stripFences", () => {
  it("removes markdown code fences around JSON", () => {
    expect(stripFences('```json\n{"materials":[]}\n```')).toBe('{"materials":[]}');
    expect(stripFences("```\n[1]\n```")).toBe("[1]");
    expect(stripFences('  {"a":1}  ')).toBe('{"a":1}');
  });
});

describe("repairMaterial", () => {
  it("normalises a loosely shaped item into the strict schema", () => {
    const m = repairMaterial(
      { name: " Cardboard box ", color: "brown, tan", estimatedQuantity: 2, condition: "GOOD", costumeUsefulness: "High", suggestedUses: "helmet and armour" },
      4
    );
    expect(m).toEqual({
      id: "material-5",
      name: "Cardboard box",
      color: ["brown", "tan"],
      texture: "unknown",
      estimatedQuantity: "2",
      condition: "good",
      costumeUsefulness: "high",
      suggestedUses: ["helmet", "armour"],
    });
    expect(IdentifiedMaterialSchema.safeParse(m).success).toBe(true);
  });

  it("falls back to safe defaults for unknown ratings and missing colors", () => {
    const m = repairMaterial({ id: 7, name: "Foil", condition: "mint", costumeUsefulness: "amazing" });
    expect(m).toMatchObject({ id: "7", color: ["unknown"], condition: "fair", costumeUsefulness: "medium", estimatedQuantity: "some" });
  });

  it("caps list fields at four entries", () => {
    const m = repairMaterial({ name: "Rags", color: ["a", "b", "c", "d", "e", "f"] });
    expect(m?.color).toHaveLength(4);
  });

  it("rejects items without a usable name", () => {
    expect(repairMaterial({ color: "red" })).toBeNull();
    expect(repairMaterial({ name: "" })).toBeNull();
    expect(repairMaterial("cardboard")).toBeNull();
    expect(repairMaterial(null)).toBeNull();
  });
});
