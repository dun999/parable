import { describe, expect, it } from "vitest";
import * as costume from "@/lib/costume/catalog";
import { renderKnickknackSvg, renderPartSvg } from "@/lib/art/render";
import { flattenSvgColors } from "@/lib/art/flatten";
import { CATALOGS, findPreset } from "@/lib/make/catalog";
import { withPaletteIn } from "@/lib/make/look";
import { PALETTES } from "@/lib/make/colors";
import { NONE, OPTIONAL_SLOTS, PARTS, PART_BY_ID, PRESETS, PRESET_BY_ID, SIZES, SLOTS, partsForSlot } from "./catalog";
import {
  KNICKKNACK_SAFETY,
  KnickknackLookSchema,
  LED_RULE,
  assemblyFromKnickknackPlan,
  buildKnickknackPlan,
  describeKnickknack,
  inferKnickknackLook,
  knickknackLookFromModel,
  midSentence,
  resolveSize,
  sizeKnickknackRecipe,
  withLedRule,
} from "./look";

const manor = PRESET_BY_ID.manor.look;
const lantern = PRESET_BY_ID.lantern.look;

describe("knick-knack catalog", () => {
  it("has unique, prefixed part ids that never collide with costume parts", () => {
    expect(new Set(PARTS.map((p) => p.id)).size).toBe(PARTS.length);
    for (const p of PARTS) {
      expect(p.id.startsWith("kk-")).toBe(true);
      expect(costume.PART_BY_ID[p.id]).toBeUndefined();
    }
  });

  it("has parts for every slot, and preset ids distinct from the costume presets", () => {
    for (const slot of SLOTS) expect(partsForSlot(slot).length).toBeGreaterThan(0);
    for (const p of PRESETS) expect(costume.PRESET_BY_ID[p.id as costume.CostumeId]).toBeUndefined();
    expect(findPreset("lantern")?.kind).toBe("knickknack");
    expect(findPreset("boxbot")?.kind).toBe("costume");
  });

  it("only leaves optional slots empty in presets, and every preset look validates", () => {
    expect(PRESETS).toHaveLength(4);
    for (const preset of PRESETS) {
      expect(KnickknackLookSchema.safeParse(preset.look).success).toBe(true);
      expect(Object.keys(preset.look.parts).sort()).toEqual([...SLOTS].sort());
      for (const slot of SLOTS) if (preset.look.parts[slot] === NONE) expect(OPTIONAL_SLOTS).toContain(slot);
    }
  });

  it("rejects costume parts, wrong-slot parts and an empty body", () => {
    expect(KnickknackLookSchema.safeParse({ ...manor, parts: { ...manor.parts, top: "knight-helm" } }).success).toBe(false);
    expect(KnickknackLookSchema.safeParse({ ...manor, parts: { ...manor.parts, top: "kk-manor-body" } }).success).toBe(false);
    expect(KnickknackLookSchema.safeParse({ ...manor, parts: { ...manor.parts, body: NONE } }).success).toBe(false);
    expect(KnickknackLookSchema.safeParse({ ...manor, parts: { ...manor.parts, decor: NONE, light: NONE } }).success).toBe(true);
  });
});

describe("knick-knack art", () => {
  it("draws every part on the shelf canvas, tagged with its slot", () => {
    for (const p of PARTS) {
      const svg = renderPartSvg(p.id);
      expect(svg, p.id).toMatch(/^<svg [^>]*viewBox="0 0 400 400"/);
      expect(svg).toContain(`data-slot="${p.slot}"`);
      expect(svg).toContain(`var(--${p.slot}-main`);
    }
  });

  it("renders every preset, baking the look's colours into the root", () => {
    for (const p of PRESETS) {
      const svg = renderKnickknackSvg(p.id, p.look, { title: p.name });
      expect(svg).toContain(`--body-main:${p.look.colors.body.main}`);
      expect(svg).toContain(`<title>${p.name}</title>`);
    }
  });

  it("windows show the light only when a light part is chosen", () => {
    const body = renderPartSvg("kk-manor-body")!;
    expect(body).toContain("var(--light-main,");
    const lit = flattenSvgColors(renderKnickknackSvg("lit", manor), manor);
    const dark = flattenSvgColors(renderKnickknackSvg("dark", { ...manor, parts: { ...manor.parts, light: NONE } }), { ...manor, parts: { ...manor.parts, light: NONE } });
    expect(lit).toContain(manor.colors.light.main);
    expect(dark).not.toContain(manor.colors.light.main);
    expect(dark).not.toMatch(/var\(|color-mix\(/);
  });
});

describe("sizing", () => {
  it("resolves presets and exact sizes", () => {
    expect(resolveSize({ preset: "mini", place: "desk" })).toEqual({ heightCm: 10, widthCm: 7 });
    expect(resolveSize({ preset: "shelf", place: "shelf", heightCm: 26, widthCm: 12 })).toEqual({ heightCm: 26, widthCm: 12 });
    expect(SIZES.map((s) => s.heightCm)).toEqual([10, 20, 35]);
  });

  it("fills every recipe placeholder at every size, and bigger pieces get bigger numbers", () => {
    for (const size of SIZES) {
      for (const p of PARTS) expect(sizeKnickknackRecipe(p.recipe.dimensions, { preset: size.id, place: "shelf" }), p.id).not.toContain("?");
    }
    const width = (s: string) => Number(/\d+/.exec(sizeKnickknackRecipe("{width}", { preset: s as "mini", place: "shelf" }))![0]);
    expect(width("mini")).toBeLessThan(width("shelf"));
    expect(width("shelf")).toBeLessThan(width("showpiece"));
    expect(sizeKnickknackRecipe("{bottle}", { preset: "showpiece", place: "shelf" })).toBe("2 litre");
    expect(sizeKnickknackRecipe("{nope}", { preset: "shelf", place: "shelf" })).toBe("?");
  });
});

describe("build plan and steps", () => {
  it("lists one component per filled slot and marks what the bin covers", () => {
    const plan = buildKnickknackPlan(lantern, { preset: "shelf", place: "windowsill" }, [{ name: "Tomato tin can" }]);
    const filled = SLOTS.filter((s) => lantern.parts[s] !== NONE);
    expect(plan.components.map((c) => c.slot)).toEqual(filled);
    expect(plan.components.find((c) => c.slot === "body")!.inBin).toBe(true);
    expect(plan.components.find((c) => c.slot === "light")!.inBin).toBe(false);
    expect(plan.hours).toBeGreaterThan(0);
    expect(plan.wasteKg).toBeGreaterThan(0);
  });

  it("builds numbered steps ending with where it goes", () => {
    const size = { preset: "shelf" as const, place: "doorstep" as const };
    const plan = buildKnickknackPlan(manor, size);
    const steps = assemblyFromKnickknackPlan(plan, size);
    expect(steps).toHaveLength(plan.components.length + 2);
    expect(steps.map((s) => s.stepNumber)).toEqual(steps.map((_, i) => i + 1));
    expect(steps.at(-1)!.title).toBe("Finish and place it");
    expect(steps.at(-1)!.description).toContain("doorstep");
    expect(steps.find((s) => s.title === "Add the LED tea light")).toBeTruthy();
    expect(steps[0]!.description).toContain("battery LED tea light");
  });

  it("lower-cases names mid-sentence but keeps acronyms", () => {
    expect(midSentence("Battery LED tea light")).toBe("battery LED tea light");
    expect(midSentence("Tin can + Kitchen foil")).toBe("tin can + kitchen foil");
    expect(midSentence("Papier-mâché pumpkin")).toBe("papier-mâché pumpkin");
  });
});

describe("safety", () => {
  it("leads with the battery-light rule and never suggests a real flame", () => {
    expect(KNICKKNACK_SAFETY[0]).toBe(LED_RULE);
    expect(LED_RULE).toMatch(/battery LED/);
    for (const note of [...KNICKKNACK_SAFETY, ...PARTS.map((p) => p.recipe.cutting)]) {
      if (/flame|candle/i.test(note)) expect(note).toMatch(/never/i);
    }
  });

  it("puts the rule first on generated notes without duplicating it", () => {
    expect(withLedRule(["Tape the rim.", LED_RULE, " "])).toEqual([LED_RULE, "Tape the rim."]);
  });
});

describe("looks from the model", () => {
  it("keeps valid knick-knack picks and falls back per slot for anything else", () => {
    const raw = { parts: { body: "kk-potion-body", top: "witch-hat", decor: NONE, light: "kk-nope" }, colors: { body: { main: "#AABBCC", trim: "#112233" } } };
    const { look, slotsFromModel } = knickknackLookFromModel(raw, manor);
    expect(slotsFromModel).toBe(2);
    expect(look.parts).toEqual({ body: "kk-potion-body", top: manor.parts.top, decor: NONE, light: manor.parts.light });
    expect(look.colors.body).toEqual({ main: "#aabbcc", trim: "#112233" });
  });

  it("infers parts from the components and tints the body with a bin colour", () => {
    const look = inferKnickknackLook([{ name: "Punched tin", material: "tin can" }, { name: "LED tea light", material: "battery tea light" }], [{ name: "Bean tin", color: ["red"] }]);
    expect(look.parts.body).toBe("kk-lantern-body");
    expect(look.parts.light).toBe("kk-tealight");
    expect(look.colors.body.main).toBe("#c8463a");
    expect(KnickknackLookSchema.safeParse(look).success).toBe(true);
  });

  it("palettes repaint body, top and decor but leave the glow alone", () => {
    const painted = withPaletteIn(CATALOGS.knickknack, manor, PALETTES[0]!);
    expect(painted.colors.body.main).toBe(PALETTES[0]!.main[0]);
    expect(painted.colors.light).toEqual(manor.colors.light);
  });

  it("describes a look in words, with battery light and no hex codes", () => {
    const text = describeKnickknack(manor);
    expect(text).toContain(PART_BY_ID[manor.parts.body]!.name.toLowerCase());
    expect(text).toContain("battery");
    expect(text).not.toMatch(/#[0-9a-f]{6}/i);
  });
});
