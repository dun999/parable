import { describe, expect, it } from "vitest";
import { CATALOGS } from "@/lib/make/catalog";
import { binColors, colorFromName } from "@/lib/make/colors";
import { NONE, OPTIONAL_SLOTS, PARTS, PART_BY_ID, PRESET_BY_ID, PRESETS, SLOTS } from "./catalog";
import {
  DEFAULT_SAFETY,
  LookSchema,
  assemblyFromPlan,
  buildPlan,
  describeLook,
  lookFromModel,
  sizeRecipe,
  withPart,
} from "./look";

const knight = PRESET_BY_ID.knight.look;
const witch = PRESET_BY_ID.witch.look;

describe("catalog", () => {
  it("has unique part ids and at least one part per slot", () => {
    expect(new Set(PARTS.map((p) => p.id)).size).toBe(PARTS.length);
    for (const slot of SLOTS) expect(CATALOGS.costume.partsForSlot(slot).length).toBeGreaterThan(0);
  });

  it("only leaves optional slots empty in presets, and every preset look validates", () => {
    for (const preset of PRESETS) {
      expect(LookSchema.safeParse(preset.look).success).toBe(true);
      for (const slot of SLOTS) {
        if (preset.look.parts[slot] === NONE) expect(OPTIONAL_SLOTS).toContain(slot);
      }
    }
  });

  it("rejects a part placed in the wrong slot", () => {
    const bad = { ...knight, parts: { ...knight.parts, head: "knight-cuirass" } };
    expect(LookSchema.safeParse(bad).success).toBe(false);
  });
});

describe("lookFromModel", () => {
  it("keeps every valid slot the model returned, lower-casing its colors", () => {
    const raw = {
      parts: { ...witch.parts },
      colors: Object.fromEntries(SLOTS.map((s) => [s, { main: "#AABBCC", trim: "#112233" }])),
    };
    const { look, slotsFromModel } = lookFromModel(raw, knight);
    expect(slotsFromModel).toBe(SLOTS.length);
    expect(look.parts).toEqual(witch.parts);
    expect(look.colors.head).toEqual({ main: "#aabbcc", trim: "#112233" });
  });

  it("falls back per slot for unknown ids, wrong-slot ids and NONE in a required slot", () => {
    const raw = { parts: { head: "made-up-hat", torso: "witch-hat", arms: NONE, legs: "witch-skirt" } };
    const { look, slotsFromModel } = lookFromModel(raw, knight);
    expect(slotsFromModel).toBe(1);
    expect(look.parts.head).toBe(knight.parts.head);
    expect(look.parts.torso).toBe(knight.parts.torso);
    expect(look.parts.arms).toBe(knight.parts.arms);
    expect(look.parts.legs).toBe("witch-skirt");
  });

  it("uses the part's default colors when the model's colors are not hex", () => {
    const raw = { parts: { legs: "witch-skirt" }, colors: { legs: { main: "black", trim: "#12" } } };
    const { look } = lookFromModel(raw, knight);
    expect(look.colors.legs).toEqual(PART_BY_ID["witch-skirt"]!.defaults);
  });

  it("accepts NONE for optional slots", () => {
    const { look, slotsFromModel } = lookFromModel({ parts: { prop: NONE } }, knight);
    expect(slotsFromModel).toBe(1);
    expect(look.parts.prop).toBe(NONE);
  });

  it("returns a copy of the fallback for garbage input without mutating it", () => {
    for (const raw of [null, undefined, "look", 42, { parts: "x" }]) {
      const { look, slotsFromModel } = lookFromModel(raw, knight);
      expect(slotsFromModel).toBe(0);
      expect(look).toEqual(knight);
      expect(look).not.toBe(knight);
    }
  });
});

describe("sizeRecipe", () => {
  it("fills placeholders from measurements and an average adult otherwise", () => {
    expect(sizeRecipe("{chest} cm chest, {waist} cm waist", { chestCm: 100 })).toBe("100 cm chest, 80 cm waist");
    expect(sizeRecipe("{capeLength}", { heightCm: 180 })).toBe("130");
    expect(sizeRecipe("{nope}", {})).toBe("?");
  });
});

describe("buildPlan and assemblyFromPlan", () => {
  it("lists one component per filled slot and skips empty ones", () => {
    const plan = buildPlan(witch, {});
    const filled = SLOTS.filter((s) => witch.parts[s] !== NONE);
    expect(plan.components.map((c) => c.slot)).toEqual(filled);
    expect(plan.hours).toBeGreaterThan(0);
    expect(plan.wasteKg).toBeGreaterThan(0);
    expect(["easy", "medium", "hard"]).toContain(plan.difficulty);
  });

  it("marks parts as in the bin when a scanned material matches a recipe keyword", () => {
    const helmet = PART_BY_ID["boxbot-helmet"]!;
    const look = withPart(knight, "head", helmet.id);
    const plan = buildPlan(look, {}, [{ name: "Big cardboard box" }]);
    const head = plan.components.find((c) => c.slot === "head")!;
    expect(head.inBin).toBe(true);
    const torso = plan.components.find((c) => c.slot === "torso")!;
    expect(torso.inBin).toBe(PART_BY_ID[knight.parts.torso]!.recipe.keywords.some((k) => "big cardboard box".includes(k)));
  });

  it("builds numbered steps: lay out, one per component, then fit and finish", () => {
    const plan = buildPlan(knight, { chestCm: 96 });
    const steps = assemblyFromPlan(plan);
    expect(steps).toHaveLength(plan.components.length + 2);
    expect(steps.map((s) => s.stepNumber)).toEqual(steps.map((_, i) => i + 1));
    expect(steps[0]!.title).toBe("Lay everything out");
    expect(steps.at(-1)!.title).toBe("Fit and finish");
    expect(steps[1]!.tips[0]).toContain(plan.components[0]!.dimensions);
  });

  it("ships safety notes that ban real flames", () => {
    expect(DEFAULT_SAFETY.some((n) => /never .*flame/i.test(n))).toBe(true);
  });
});

describe("colors", () => {
  it("maps color words and hex strings, and ignores unknown words", () => {
    expect(colorFromName("Dark Green")).toBe("#3c8a55");
    expect(colorFromName("#3a2f46")).toBe("#3a2f46");
    expect(colorFromName("iridescent")).toBeNull();
  });

  it("collects unique bin colors, at most 8", () => {
    const materials = [{ color: ["red", "crimson", "black"] }, { color: ["foil", "silver"] }];
    expect(binColors(materials)).toEqual(["#c8463a", "#1f1d26", "#c3c7cf"]);
  });

  it("describes a look in plain words without hex codes", () => {
    const text = describeLook(knight);
    expect(text).toContain(PART_BY_ID[knight.parts.head]!.name.toLowerCase());
    expect(text).not.toMatch(/#[0-9a-f]{6}/i);
  });
});
