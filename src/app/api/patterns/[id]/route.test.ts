// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

// vi.mock calls are hoisted above the imports, so the route sees these mocks.
const mocks = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { costumeDesign: { findUnique: mocks.findUnique } } }));

const saved = {
  kind: "costume",
  costumeName: "The Night Tin",
  componentsJson: JSON.stringify([{ name: "Helmet", material: "Cardboard box", dimensions: "30 × 30 cm", cuttingInstructions: "Cut along the folds.", quantity: 1 }]),
  assemblyStepsJson: JSON.stringify([{ stepNumber: 1, title: "Fold", description: "Fold the box into a helmet.", tips: [] }]),
  safetyNotesJson: JSON.stringify(["Keep eye holes wide."]),
  wasteDivertedKg: 0.8,
};

function get(id: string) {
  return GET(new NextRequest(`http://localhost/api/patterns/${id}`), { params: { id } });
}

describe("GET /api/patterns/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("prints the saved design as an HTML cutting sheet", async () => {
    mocks.findUnique.mockResolvedValue(saved);
    const res = await get("d1");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("content-disposition")).toContain("the-night-tin-pattern.html");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    const html = await res.text();
    expect(html).toContain("The Night Tin");
    expect(html).toContain("Helmet");
    expect(html).toContain("Fold the box into a helmet.");
    expect(html).toContain("Keep eye holes wide.");
    expect(html).toContain("A recycled Halloween costume");
    expect(mocks.findUnique.mock.calls[0][0].where).toEqual({ id: "d1" });
  });

  it("prints a knick-knack sheet for a saved knick-knack", async () => {
    mocks.findUnique.mockResolvedValue({ ...saved, kind: "knickknack", costumeName: "Box Manor" });
    const html = await (await get("d2")).text();
    expect(html).toContain("A recycled knick-knack");
  });

  it("escapes saved text instead of injecting it", async () => {
    mocks.findUnique.mockResolvedValue({ ...saved, costumeName: "<script>alert(1)</script>" });
    const html = await (await get("d3")).text();
    expect(html).not.toContain("<script>alert(1)</script>");
  });

  it("still prints when saved lists are corrupt", async () => {
    mocks.findUnique.mockResolvedValue({ ...saved, componentsJson: "{not json", assemblyStepsJson: "{}", safetyNotesJson: "[1, \"Keep eye holes wide.\"]" });
    const res = await get("d4");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Keep eye holes wide.");
  });

  it("returns 404 for an unknown design", async () => {
    mocks.findUnique.mockResolvedValue(null);
    const res = await get("missing");
    expect(res.status).toBe(404);
    expect((await res.json()).error).toEqual({ code: "NOT_FOUND", message: "Design not found" });
  });

  it("answers an id that can't be a design with the same 404, without a lookup", async () => {
    const res = await get("x".repeat(101));
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("returns 500 when the database fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.findUnique.mockRejectedValue(new Error("db down"));
    const res = await get("d5");
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error.code).toBe("PATTERN_FAILED");
    expect(JSON.stringify(body)).not.toContain("db down");
  });
});
