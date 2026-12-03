// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PUT } from "./route";

// vi.mock calls are hoisted above the imports, so the route sees these mocks.
const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findUnique: vi.fn(),
  update: vi.fn(),
  userUpdate: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db", () => ({
  db: {
    costumeDesign: { findUnique: mocks.findUnique, update: mocks.update },
    user: { update: mocks.userUpdate },
    $transaction: mocks.transaction,
  },
}));

function put(id: string, body: unknown) {
  return PUT(
    new NextRequest(`http://localhost/api/designs/${id}/share`, {
      method: "PUT",
      body: JSON.stringify(body),
      headers: { "content-type": "application/json" },
    }),
    { params: { id } }
  );
}

describe("PUT /api/designs/[id]/share", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue({ user: { id: "u1" } });
    mocks.update.mockImplementation(async ({ where, data }) => ({ id: where.id, isPublic: data.isPublic }));
    mocks.userUpdate.mockResolvedValue({ id: "u1" });
    mocks.transaction.mockImplementation(async (ops: Promise<unknown>[]) => Promise.all(ops));
  });

  it("asks for sign-in before touching the database", async () => {
    mocks.auth.mockResolvedValue(null);
    const res = await put("d1", { isPublic: true, sessionId: "s1" });
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("SIGN_IN_REQUIRED");
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("rejects anything but a true or false", async () => {
    expect((await put("d1", { isPublic: "yes", sessionId: "s1" })).status).toBe(400);
    expect((await put("d1", { sessionId: "s1" })).status).toBe(400);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("shares the signed-in owner's design from any browser", async () => {
    mocks.findUnique.mockResolvedValue({ id: "d1", userId: "u1", sessionId: "old-session", wasteDivertedKg: 0.8 });
    const res = await put("d1", { isPublic: true, sessionId: "new-session" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { id: "d1", isPublic: true } });
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "d1" }, data: { isPublic: true } }));
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });

  it("attaches a design made before signing in to the account that shares it", async () => {
    mocks.findUnique.mockResolvedValue({ id: "d1", userId: null, sessionId: "s1", wasteDivertedKg: 0.8 });
    const res = await put("d1", { isPublic: true, sessionId: "s1" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { id: "d1", isPublic: true } });
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ data: { isPublic: true, userId: "u1" } }));
    expect(mocks.userUpdate).toHaveBeenCalledWith({ where: { id: "u1" }, data: { totalWasteDivertedKg: { increment: 0.8 } } });
  });

  it("takes a design out of the gallery", async () => {
    mocks.findUnique.mockResolvedValue({ id: "d1", userId: "u1", sessionId: "s1", wasteDivertedKg: 0.8 });
    const res = await put("d1", { isPublic: false, sessionId: "s1" });
    expect(await res.json()).toEqual({ data: { id: "d1", isPublic: false } });
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ data: { isPublic: false } }));
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });

  it("gives the same 404 for a missing design and for anyone else's", async () => {
    mocks.findUnique.mockResolvedValueOnce(null);
    const missing = await put("nope", { isPublic: true, sessionId: "s1" });
    // made on this browser, but it belongs to another account
    mocks.findUnique.mockResolvedValueOnce({ id: "d2", userId: "u9", sessionId: "s1", wasteDivertedKg: 0.5 });
    const theirs = await put("d2", { isPublic: true, sessionId: "s1" });
    // made before signing in, on another browser
    mocks.findUnique.mockResolvedValueOnce({ id: "d3", userId: null, sessionId: "other", wasteDivertedKg: 0.5 });
    const elsewhere = await put("d3", { isPublic: true, sessionId: "s1" });
    for (const res of [missing, theirs, elsewhere]) expect(res.status).toBe(404);
    expect(await theirs.json()).toEqual(await missing.json());
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("answers an id that can't be a design with the same 404, without a lookup", async () => {
    const res = await put("x".repeat(101), { isPublic: true, sessionId: "s1" });
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("answers with a plain error when the database fails", async () => {
    mocks.findUnique.mockRejectedValue(new Error("disk full"));
    const res = await put("d1", { isPublic: true, sessionId: "s1" });
    expect(res.status).toBe(500);
    expect((await res.json()).error).toEqual({ code: "SHARE_FAILED", message: "Couldn't update the gallery. Please try again." });
  });
});
