// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { AiUnavailableError } from "@/lib/ai/client";
import { resetRateLimits } from "@/lib/rateLimit";
import { POST } from "./route";

// vi.mock calls are hoisted above the imports, so the route sees these mocks.
const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  createAnalysis: vi.fn(),
  analyzeMaterials: vi.fn(),
}));

vi.mock("@/lib/env", () => ({ env: {} }));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db", () => ({ db: { materialAnalysis: { create: mocks.createAnalysis } } }));
vi.mock("@/lib/ai/materialAnalysis", () => ({ analyzeMaterials: mocks.analyzeMaterials }));

const material = { id: "m1", name: "Cardboard box", color: ["brown"], texture: "corrugated", estimatedQuantity: "1 large", condition: "good", costumeUsefulness: "high", suggestedUses: ["helmet"] };
const inlineImage = "data:image/jpeg;base64,/9j/4AAQ";
const blobImage = "https://abc123.public.blob.vercel-storage.com/materials/1.jpg";
let ip = 0;

function post(body: unknown, forwardedFor = `198.18.1.${++ip}`) {
  return POST(
    new NextRequest("http://localhost/api/analyze", {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", "x-forwarded-for": forwardedFor },
    })
  );
}

describe("POST /api/analyze", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimits();
    mocks.auth.mockResolvedValue(null);
    mocks.createAnalysis.mockResolvedValue({ id: "analysis-1" });
    mocks.analyzeMaterials.mockResolvedValue({ materials: [material], tokensUsed: 42 });
  });

  it("returns the scanned materials and the saved analysis id", async () => {
    const res = await post({ imageUrls: [inlineImage, blobImage], sessionId: "s1" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { materials: [material], analysisId: "analysis-1" } });
    expect(mocks.analyzeMaterials).toHaveBeenCalledWith([inlineImage, blobImage]);
  });

  it("stores only Blob URLs, never inline images", async () => {
    await post({ imageUrls: [inlineImage, blobImage], sessionId: "s1" });
    const { data } = mocks.createAnalysis.mock.calls[0][0];
    expect(JSON.parse(data.imageUrlsJson)).toEqual([blobImage]);
    expect(data.sessionId).toBe("s1");
    expect(data.userId).toBeNull();
  });

  it("links the analysis to a signed-in user", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1" } });
    await post({ imageUrls: [inlineImage], sessionId: "s1" });
    expect(mocks.createAnalysis.mock.calls[0][0].data.userId).toBe("u1");
  });

  it("rejects images from anywhere but our own uploads", async () => {
    const res = await post({ imageUrls: ["https://example.com/bin.jpg"], sessionId: "s1" });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("VALIDATION_ERROR");
    expect(mocks.analyzeMaterials).not.toHaveBeenCalled();
  });

  it("rejects a request without images or a session", async () => {
    expect((await post({ imageUrls: [], sessionId: "s1" })).status).toBe(400);
    expect((await post({ imageUrls: [inlineImage] })).status).toBe(400);
    expect((await post({ imageUrls: Array(11).fill(inlineImage), sessionId: "s1" })).status).toBe(400);
  });

  it("says so when no vision model is configured", async () => {
    mocks.analyzeMaterials.mockRejectedValue(new AiUnavailableError("vision"));
    const res = await post({ imageUrls: [inlineImage], sessionId: "s1" });
    expect(res.status).toBe(503);
    expect((await res.json()).error.code).toBe("AI_UNAVAILABLE");
  });

  it("hides other failures behind a generic error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.analyzeMaterials.mockRejectedValue(new Error("upstream exploded"));
    const res = await post({ imageUrls: [inlineImage], sessionId: "s1" });
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error.code).toBe("ANALYSIS_FAILED");
    expect(JSON.stringify(body)).not.toContain("upstream exploded");
  });

  it("rate-limits one address after 20 scans in the window", async () => {
    for (let i = 0; i < 20; i++) {
      expect((await post({ imageUrls: [inlineImage], sessionId: "s1" }, "203.0.113.7")).status).toBe(200);
    }
    const res = await post({ imageUrls: [inlineImage], sessionId: "s1" }, "203.0.113.7");
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBeTruthy();
  });
});
