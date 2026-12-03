// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PRESET_BY_ID as COSTUMES } from "@/lib/costume/catalog";
import { PRESET_BY_ID as KNICKKNACKS } from "@/lib/knickknack/catalog";
import { resetRateLimits } from "@/lib/rateLimit";
import { POST } from "./route";

// vi.mock calls are hoisted above the imports, so the route sees these mocks.
const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  count: vi.fn(),
  createDesign: vi.fn(),
  createAnalysis: vi.fn(),
  createMeasurements: vi.fn(),
  upsertStats: vi.fn(),
  updateUser: vi.fn(),
  generateCostume: vi.fn(),
  generateKnickknack: vi.fn(),
}));

vi.mock("@/lib/env", () => ({ env: {} }));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db", () => ({
  db: {
    costumeDesign: { count: mocks.count, create: mocks.createDesign },
    materialAnalysis: { create: mocks.createAnalysis },
    bodyMeasurements: { create: mocks.createMeasurements },
    globalStats: { upsert: mocks.upsertStats },
    user: { update: mocks.updateUser },
  },
}));
vi.mock("@/lib/ai/costumeGeneration", () => ({ generateCostume: mocks.generateCostume, generateKnickknack: mocks.generateKnickknack }));

const material = { id: "m1", name: "Tin can", color: ["silver"], texture: "ridged", estimatedQuantity: "1", condition: "good", costumeUsefulness: "high", suggestedUses: [] };
const design = (look: unknown) => ({
  costumeName: "The Night Tin",
  concept: "A punched tin lantern.",
  components: [{ name: "Tin", material: "Tin can", dimensions: "10 cm", cuttingInstructions: "Punch it.", quantity: 1 }],
  assemblySteps: [{ stepNumber: 1, title: "Punch", description: "Punch the pattern.", tips: [] }],
  safetyNotes: ["Light it with battery LED tea lights or fairy lights only."],
  wasteDivertedKg: 0.2,
  estimatedTimeHours: 1,
  difficultyLevel: "easy",
  renderPrompt: "",
  look,
});
let ip = 0;

function post(body: unknown) {
  return POST(
    new NextRequest("http://localhost/api/generate", {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", "x-forwarded-for": `198.18.0.${++ip}` },
    })
  );
}

describe("POST /api/generate", () => {
  beforeEach(() => {
    resetRateLimits();
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue(null);
    mocks.count.mockResolvedValue(0);
    mocks.createAnalysis.mockResolvedValue({ id: "a1" });
    mocks.createMeasurements.mockResolvedValue({ id: "meas1" });
    mocks.createDesign.mockResolvedValue({ id: "d1" });
    mocks.generateCostume.mockResolvedValue({ design: design(COSTUMES.knight.look), tokensUsed: 10, model: "m" });
    mocks.generateKnickknack.mockResolvedValue({ design: design(KNICKKNACKS.lantern.look), tokensUsed: 10, model: "m" });
  });

  it("designs a knick-knack from size and place, with no body measurements", async () => {
    const size = { preset: "mini", heightCm: 12, place: "windowsill" };
    const res = await post({ kind: "knickknack", materials: [material], size, sessionId: "s1", preferences: "Lights up" });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data).toMatchObject({ kind: "knickknack", designId: "d1", design: { costumeName: "The Night Tin" } });
    expect(mocks.generateKnickknack).toHaveBeenCalledWith([material], size, "Lights up");
    expect(mocks.generateCostume).not.toHaveBeenCalled();
    expect(mocks.createMeasurements).not.toHaveBeenCalled();
    expect(mocks.createDesign).toHaveBeenCalledWith({
      data: expect.objectContaining({ kind: "knickknack", measurementsId: null, sizeJson: JSON.stringify(size), customizationJson: JSON.stringify(KNICKKNACKS.lantern.look) }),
    });
  });

  it("fills in a shelf-sized default when the size is left out", async () => {
    await post({ kind: "knickknack", materials: [material], sessionId: "s1" });
    expect(mocks.generateKnickknack).toHaveBeenCalledWith([material], { preset: "shelf", place: "shelf" }, undefined);
  });

  it("treats a request without a kind as a costume, exactly as before", async () => {
    const res = await post({ materials: [material], measurements: { heightCm: 160 }, sessionId: "s1" });
    expect(res.status).toBe(200);
    expect((await res.json()).data.kind).toBe("costume");
    expect(mocks.generateCostume).toHaveBeenCalledWith([material], { heightCm: 160 }, undefined);
    expect(mocks.createDesign).toHaveBeenCalledWith({ data: expect.objectContaining({ kind: "costume", measurementsId: "meas1", sizeJson: null }) });
  });

  it("still requires measurements for a costume and a valid size for a knick-knack", async () => {
    expect((await post({ kind: "costume", materials: [material], sessionId: "s1" })).status).toBe(400);
    expect((await post({ kind: "knickknack", materials: [material], size: { preset: "huge" }, sessionId: "s1" })).status).toBe(400);
    expect((await post({ kind: "lamp", materials: [material], sessionId: "s1" })).status).toBe(400);
    expect(mocks.createDesign).not.toHaveBeenCalled();
  });

  it("counts both kinds together toward the three free designs", async () => {
    mocks.count.mockResolvedValue(3);
    const res = await post({ kind: "knickknack", materials: [material], sessionId: "s1" });
    expect(res.status).toBe(429);
    expect((await res.json()).error.code).toBe("LIMIT_REACHED");
    expect(mocks.count).toHaveBeenCalledWith({ where: { sessionId: "s1" } });
    expect(mocks.generateKnickknack).not.toHaveBeenCalled();
  });

  it("names the kind in a failure without leaking the cause", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    mocks.generateKnickknack.mockRejectedValueOnce(new Error("upstream secret"));
    const res = await post({ kind: "knickknack", materials: [material], sessionId: "s1" });
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error.message).toBe("Knick-knack generation failed. Please try again.");
    expect(JSON.stringify(json)).not.toContain("upstream secret");
  });
});
