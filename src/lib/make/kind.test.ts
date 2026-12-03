import { describe, expect, it } from "vitest";
import { MakeKindSchema, isMakeKind, kindFromParam } from "./kind";

describe("make kinds", () => {
  it("accepts only the two known kinds, exactly as written", () => {
    expect(isMakeKind("costume")).toBe(true);
    expect(isMakeKind("knickknack")).toBe(true);
    for (const v of ["Costume", "knick-knack", "", "__proto__", undefined, null, 1, ["costume"]]) expect(isMakeKind(v)).toBe(false);
  });

  it("reads ?make= as a costume unless it names the other kind", () => {
    expect(kindFromParam("knickknack")).toBe("knickknack");
    expect(kindFromParam("spaceship")).toBe("costume");
    expect(kindFromParam(null)).toBe("costume");
  });

  it("defaults a missing request kind to costume and rejects unknown ones", () => {
    expect(MakeKindSchema.parse(undefined)).toBe("costume");
    expect(MakeKindSchema.safeParse("spaceship").success).toBe(false);
  });
});
