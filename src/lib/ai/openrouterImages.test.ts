import { describe, expect, it, vi } from "vitest";
import { ImageGenerationError, imageFromResponse } from "./openrouterImages";

vi.mock("@/lib/env", () => ({ env: { OPENROUTER_API_KEY: "test-key" } }));

const PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describe("imageFromResponse", () => {
  it("decodes base64 images and reports the cost", async () => {
    const img = await imageFromResponse({ data: [{ b64_json: PNG_B64 }], usage: { cost: 0.009 } });
    expect(img.bytes.subarray(1, 4).toString()).toBe("PNG");
    expect(img.mediaType).toBe("image/png");
    expect(img.cost).toBe(0.009);
  });

  it("accepts base64 wrapped in a data: URL and keeps the given media type", async () => {
    const img = await imageFromResponse({ data: [{ b64_json: `data:image/webp;base64,${PNG_B64}`, media_type: "image/webp" }] });
    expect(img.bytes.subarray(1, 4).toString()).toBe("PNG");
    expect(img.mediaType).toBe("image/webp");
    expect(img.cost).toBeNull();
  });

  it("downloads https URLs through the given fetcher", async () => {
    const fetchUrl = vi.fn(async () => Buffer.from("bytes"));
    const img = await imageFromResponse({ data: [{ url: "https://cdn.example/x.png" }] }, fetchUrl);
    expect(fetchUrl).toHaveBeenCalledWith("https://cdn.example/x.png");
    expect(img.bytes.toString()).toBe("bytes");
  });

  it("refuses non-https URLs and empty responses", async () => {
    const fetchUrl = vi.fn(async () => Buffer.from(""));
    await expect(imageFromResponse({ data: [{ url: "http://cdn.example/x.png" }] }, fetchUrl)).rejects.toBeInstanceOf(ImageGenerationError);
    expect(fetchUrl).not.toHaveBeenCalled();
    await expect(imageFromResponse({ data: [] })).rejects.toBeInstanceOf(ImageGenerationError);
    await expect(imageFromResponse(null)).rejects.toBeInstanceOf(ImageGenerationError);
  });
});
