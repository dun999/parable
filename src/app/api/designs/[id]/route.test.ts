// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PRESET_BY_ID } from "@/lib/costume/catalog";
import { PATCH } from "./route";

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

  it("rejects an invalid look before touching the database", async () => {
    const res = await patch("d1", { look: { parts: {}, colors: {} }, sessionId: "s1" });
    expect(res.status).toBe(400);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });
});
