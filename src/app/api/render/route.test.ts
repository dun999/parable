// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PRESET_BY_ID } from "@/lib/costume/catalog";
import { PRESET_BY_ID as KNICKKNACKS } from "@/lib/knickknack/catalog";
import { RenderUnavailableError } from "@/lib/ai/lookRender";
import { resetRateLimits } from "@/lib/rateLimit";
import { POST } from "./route";

// vi.mock calls are hoisted above the imports, so the route sees these mocks.
const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findUnique: vi.fn(),
  update: vi.fn(),
  renderLook: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db", () => ({ db: { costumeDesign: { findUnique: mocks.findUnique, update: mocks.update } } }));
vi.mock("@/lib/ai/lookRender", () => {
  class RenderUnavailableError extends Error {}
  return { RenderUnavailableError, renderLook: mocks.renderLook };
});

const look = PRESET_BY_ID.scarecrow.look;
let ip = 0;

function post(body: unknown, addr = `203.0.113.${++ip}`) {
  return POST(
    new NextRequest("http://localhost/api/render", {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", "x-forwarded-for": addr },
    })
  );
}

describe("POST /api/render", () => {
  beforeEach(() => {
    resetRateLimits();
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue(null);
    mocks.renderLook.mockResolvedValue({ imageUrl: "data:image/webp;base64,AA==", model: "m", cost: 0.009 });
  });

  it("rejects a look with an unknown part", async () => {
    const res = await post({ look: { ...look, parts: { ...look.parts, head: "nope" } }, sessionId: "s1" });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("VALIDATION_ERROR");
    expect(mocks.renderLook).not.toHaveBeenCalled();
  });

  it("paints and saves on a design the session owns, using the stored name", async () => {
    mocks.findUnique.mockResolvedValue({ id: "d1", costumeName: "Stored Name", userId: null, sessionId: "s1" });
    const res = await post({ look, sessionId: "s1", designId: "d1" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { imageUrl: "data:image/webp;base64,AA==", remaining: 2 } });
    expect(mocks.renderLook).toHaveBeenCalledWith(look, "Stored Name", "costume");
    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "d1" },
      data: { renderImageUrl: "data:image/webp;base64,AA==", customizationJson: JSON.stringify(look) },
    });
  });

  it("paints but never writes to someone else's design", async () => {
    mocks.findUnique.mockResolvedValue({ id: "d2", costumeName: "Theirs", userId: "u9", sessionId: "other" });
    const res = await post({ look, sessionId: "s1", designId: "d2" });
    expect(res.status).toBe(200);
    expect(mocks.renderLook).toHaveBeenCalledWith(look, "a homemade Halloween costume", "costume");
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("limits anonymous sessions to 3 paintings an hour", async () => {
    for (let i = 0; i < 3; i++) expect((await post({ look, sessionId: "s-limit" })).status).toBe(200);
    const blocked = await post({ look, sessionId: "s-limit" });
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toMatch(/^\d+$/);
    expect(mocks.renderLook).toHaveBeenCalledTimes(3);
  });

  it("also limits one address across many session ids", async () => {
    for (let i = 0; i < 12; i++) expect((await post({ look, sessionId: `s-${i}` }, "198.51.100.1")).status).toBe(200);
    expect((await post({ look, sessionId: "s-new" }, "198.51.100.1")).status).toBe(429);
  });

  it("answers 503 when no image model is configured and 502 on other failures", async () => {
    mocks.renderLook.mockRejectedValueOnce(new RenderUnavailableError());
    expect((await post({ look, sessionId: "s1" })).status).toBe(503);
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    mocks.renderLook.mockRejectedValueOnce(new Error("upstream said: secret detail"));
    const res = await post({ look, sessionId: "s1" });
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain("secret detail");
  });
});

describe("POST /api/render for knick-knacks", () => {
  const kk = KNICKKNACKS.pumpkin.look;

  beforeEach(() => {
    resetRateLimits();
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue(null);
    mocks.renderLook.mockResolvedValue({ imageUrl: "data:image/webp;base64,AA==", model: "m", cost: 0.009 });
  });

  it("paints a knick-knack look with the knick-knack prompt", async () => {
    const res = await post({ kind: "knickknack", look: kk, sessionId: "s1" });
    expect(res.status).toBe(200);
    expect(mocks.renderLook).toHaveBeenCalledWith(kk, "a homemade Halloween decoration", "knickknack");
  });

  it("validates the look against its kind", async () => {
    expect((await post({ look: kk, sessionId: "s1" })).status).toBe(400);
    expect((await post({ kind: "knickknack", look, sessionId: "s1" })).status).toBe(400);
    expect(mocks.renderLook).not.toHaveBeenCalled();
  });

  it("saves on an owned knick-knack design but never on a design of the other kind", async () => {
    mocks.findUnique.mockResolvedValueOnce({ id: "k1", costumeName: "Grinning Gourd", userId: null, sessionId: "s1", kind: "knickknack" });
    await post({ kind: "knickknack", look: kk, sessionId: "s1", designId: "k1" });
    expect(mocks.renderLook).toHaveBeenLastCalledWith(kk, "Grinning Gourd", "knickknack");
    expect(mocks.update).toHaveBeenCalledTimes(1);
    mocks.findUnique.mockResolvedValueOnce({ id: "d1", costumeName: "A Costume", userId: null, sessionId: "s1", kind: "costume" });
    await post({ kind: "knickknack", look: kk, sessionId: "s1", designId: "d1" });
    expect(mocks.update).toHaveBeenCalledTimes(1);
  });
});
