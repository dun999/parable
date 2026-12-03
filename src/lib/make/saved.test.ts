import { describe, expect, it } from "vitest";
import { PRESET_BY_ID as KK } from "@/lib/knickknack/catalog";
import { CATALOGS } from "./catalog";
import { parseJson, savedLook, toDesignCard } from "./saved";

const row = {
  id: "d1",
  kind: "costume",
  costumeName: "The Tin Recycler",
  concept: "A knight in foil.",
  renderImageUrl: null,
  customizationJson: null,
  componentsJson: JSON.stringify([{ name: "Foil helm", material: "Cereal box + kitchen foil" }]),
  wasteDivertedKg: 1.2,
  estimatedTimeHours: 3,
  difficultyLevel: "medium",
};

describe("saved designs", () => {
  it("reads broken or empty JSON as null", () => {
    expect(parseJson(null)).toBeNull();
    expect(parseJson("{nope")).toBeNull();
    expect(parseJson("[1]")).toEqual([1]);
  });

  it("keeps a customised look of the right kind", () => {
    const look = KK.lantern.look;
    expect(savedLook("knickknack", JSON.stringify(look), [], "x")).toEqual(look);
  });

  it("rebuilds a look for designs saved before the studio, or with a look of the wrong kind", () => {
    const legacy = savedLook("costume", null, [{ name: "Foil helm" }], "The Tin Recycler");
    expect(CATALOGS.costume.slots.every((s) => s in legacy.parts)).toBe(true);
    const wrong = savedLook("costume", JSON.stringify(KK.manor.look), [], "x");
    expect(Object.keys(wrong.parts).sort()).toEqual([...CATALOGS.costume.slots].sort());
  });

  it("turns rows into cards, treating unknown kinds as costumes", () => {
    const card = toDesignCard({ ...row, kind: "spaceship", componentsJson: "not json" });
    expect(card).toMatchObject({ id: "d1", kind: "costume", name: "The Tin Recycler" });
    expect(Object.keys(card.look.parts).sort()).toEqual([...CATALOGS.costume.slots].sort());
    expect(toDesignCard({ ...row, kind: "knickknack" }).kind).toBe("knickknack");
  });
});
