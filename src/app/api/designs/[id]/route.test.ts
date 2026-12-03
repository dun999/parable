// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PRESET_BY_ID } from "@/lib/costume/catalog";
import { PRESET_BY_ID as KNICKKNACKS } from "@/lib/knickknack/catalog";
import { GET, PATCH } from "./route";

// vi.mock calls are hoisted above the imports, so the route sees these mocks.
const mocks = vi.hoisted(() => ({ auth: vi.fn(), findUnique: vi.fn(), update: vi.fn() }));

vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db", () => ({ db: { costumeDesign: { findUnique: mocks.findUnique, update: mocks.update } } }));

const look = PRESET_BY_ID.boxbot.look;

function patch(id: string, body: unknown) {
  return PATCH(
    new NextRequest(`http://localhost/api/designs/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
      headers: { "content-type": "application/json" },
    }),
    { params: { id } }
  );
}

describe("PATCH /api/designs/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue(null);
    mocks.update.mockResolvedValue({ id: "d1", updatedAt: new Date("2026-12-03T09:00:00Z") });
  });

  it("saves the look for the owning browser session", async () => {
    mocks.findUnique.mockResolvedValue({ id: "d1", userId: null, sessionId: "s1" });
    const res = await patch("d1", { look, sessionId: "s1" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { id: "d1", updatedAt: "2026-12-03T09:00:00.000Z" } });
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ data: { customizationJson: JSON.stringify(look) } }));
  });

  it("saves the look for the signed-in owner from another browser", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1" } });
    mocks.findUnique.mockResolvedValue({ id: "d1", userId: "u1", sessionId: "old-session" });
    expect((await patch("d1", { look, sessionId: "new-session" })).status).toBe(200);
  });

  it("gives the same 404 for a missing design and someone else's", async () => {
    mocks.findUnique.mockResolvedValueOnce(null);
    const missing = await patch("nope", { look, sessionId: "s1" });
    mocks.findUnique.mockResolvedValueOnce({ id: "d2", userId: "u9", sessionId: "other" });
    const theirs = await patch("d2", { look, sessionId: "s1" });
    expect(missing.status).toBe(404);
    expect(theirs.status).toBe(404);
    expect(await theirs.json()).toEqual(await missing.json());
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("answers an id that can't be a design with the same 404, without a lookup", async () => {
    const res = await patch("x".repeat(101), { look, sessionId: "s1" });
    expect(res.status).toBe(404);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("rejects an invalid look before touching the database", async () => {
    const res = await patch("d1", { look: { parts: {}, colors: {} }, sessionId: "s1" });
    expect(res.status).toBe(400);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/designs/[id] for knick-knacks", () => {
  const kk = KNICKKNACKS.potion.look;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue(null);
    mocks.update.mockResolvedValue({ id: "k1", updatedAt: new Date("2026-12-03T09:00:00Z") });
  });

  it("saves a knick-knack look on a knick-knack design", async () => {
    mocks.findUnique.mockResolvedValue({ id: "k1", userId: null, sessionId: "s1", kind: "knickknack" });
    const res = await patch("k1", { kind: "knickknack", look: kk, sessionId: "s1" });
    expect(res.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ data: { customizationJson: JSON.stringify(kk) } }));
  });

  it("validates the look against the kind it claims", async () => {
    expect((await patch("k1", { kind: "knickknack", look, sessionId: "s1" })).status).toBe(400);
    expect((await patch("k1", { look: kk, sessionId: "s1" })).status).toBe(400);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("won't put a knick-knack look on a costume design", async () => {
    mocks.findUnique.mockResolvedValue({ id: "d1", userId: null, sessionId: "s1", kind: "costume" });
    expect((await patch("d1", { kind: "knickknack", look: kk, sessionId: "s1" })).status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});

describe("GET /api/designs/[id]", () => {
  const row = (over: Record<string, unknown> = {}) => ({
    id: "d1",
    kind: "costume",
    userId: null,
    sessionId: "s1",
    isPublic: false,
    costumeName: "The Wandering Alchemist",
    concept: "A witch in a robot's chest.",
    componentsJson: JSON.stringify([{ name: "Witch hat", material: "Newspaper", dimensions: "61 cm", cuttingInstructions: "Roll it.", quantity: 1 }]),
    assemblyStepsJson: "[]",
    safetyNotesJson: JSON.stringify(["Tape the edges."]),
    wasteDivertedKg: 0.8,
    estimatedTimeHours: 2,
    difficultyLevel: "easy",
    renderImageUrl: null,
    customizationJson: JSON.stringify(look),
    sizeJson: null,
    measurements: { heightCm: 160, chestCm: null, waistCm: null, hipsCm: null, inseamCm: null, armLengthCm: null, headCircumferenceCm: null },
    materialAnalysis: { identifiedMaterialsJson: "[]" },
    ...over,
  });
  const get = (id: string, sessionId?: string) =>
    GET(new NextRequest(`http://localhost/api/designs/${id}${sessionId ? `?sessionId=${sessionId}` : ""}`), { params: { id } });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue(null);
  });

  it("opens an existing costume design for its browser session", async () => {
    mocks.findUnique.mockResolvedValue(row());
    const res = await get("d1", "s1");
    expect(res.status).toBe(200);
    const { data } = await res.json();
    expect(data).toMatchObject({ id: "d1", kind: "costume", name: "The Wandering Alchemist", owned: true, isPublic: false, look, measurements: { heightCm: 160 } });
  });

  it("rebuilds a look for old designs that never saved one", async () => {
    mocks.findUnique.mockResolvedValue(row({ customizationJson: null }));
    const { data } = await (await get("d1", "s1")).json();
    expect(data.look.parts.head).toBe("witch-hat");
  });

  it("opens a knick-knack with its size", async () => {
    const size = { preset: "showpiece", place: "doorstep" };
    mocks.findUnique.mockResolvedValue(row({ kind: "knickknack", customizationJson: JSON.stringify(KNICKKNACKS.manor.look), sizeJson: JSON.stringify(size), measurements: null }));
    const { data } = await (await get("d1", "s1")).json();
    expect(data).toMatchObject({ kind: "knickknack", look: KNICKKNACKS.manor.look, size, measurements: {} });
  });

  it("shows public designs read-only and hides private ones from everyone else", async () => {
    mocks.findUnique.mockResolvedValueOnce(row({ isPublic: true }));
    const pub = await get("d1", "someone-else");
    expect(pub.status).toBe(200);
    const { data } = await pub.json();
    expect(data).toMatchObject({ owned: false, isPublic: true });
    // the cutting list is shared, the wearer's measurements are not
    expect(data.measurements).toEqual({});
    mocks.findUnique.mockResolvedValueOnce(row());
    expect((await get("d1", "someone-else")).status).toBe(404);
    mocks.findUnique.mockResolvedValueOnce(null);
    expect((await get("nope")).status).toBe(404);
  });

  it("answers an id that can't be a design with the same 404, without a lookup", async () => {
    const res = await get("x".repeat(101), "s1");
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });
});
