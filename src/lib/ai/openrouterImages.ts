import { z } from "zod";
import { env } from "@/lib/env";
import { OPENROUTER_BASE_URL, openRouterHeaders } from "./client";

// OpenRouter's Images API: POST /api/v1/images. Returns base64 bytes unless a signed URL
// is requested. https://openrouter.ai/docs/features/multimodal/image-generation

const ImageResponseSchema = z.object({
  data: z
    .array(z.object({ b64_json: z.string().optional(), url: z.string().optional(), media_type: z.string().optional() }))
    .min(1),
  usage: z.object({ cost: z.number().optional(), total_tokens: z.number().optional() }).partial().optional(),
});

export interface GeneratedImage {
  bytes: Buffer;
  mediaType: string;
  /** USD, when OpenRouter reports it. */
  cost: number | null;
}

export class ImageGenerationError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "ImageGenerationError";
  }
}

interface ImageRequest {
  model: string;
  prompt: string;
  /** PNG/JPEG/WebP bytes used as visual references. */
  references?: { bytes: Buffer; mediaType: string }[];
  aspectRatio?: string;
  resolution?: string;
  timeoutMs?: number;
}

/** Read the first image out of an Images API response body. Exported for tests. */
export async function imageFromResponse(body: unknown, fetchUrl: (url: string) => Promise<Buffer> = fetchBytes): Promise<GeneratedImage> {
  const parsed = ImageResponseSchema.safeParse(body);
  if (!parsed.success) throw new ImageGenerationError("Image response had no image");
  const first = parsed.data.data[0]!;
  const cost = parsed.data.usage?.cost ?? null;
  if (first.b64_json) {
    const b64 = first.b64_json.replace(/^data:[^;]+;base64,/, "");
    return { bytes: Buffer.from(b64, "base64"), mediaType: first.media_type ?? "image/png", cost };
  }
  if (first.url && /^https:\/\//.test(first.url)) {
    return { bytes: await fetchUrl(first.url), mediaType: first.media_type ?? "image/png", cost };
  }
  throw new ImageGenerationError("Image response had no image data");
}

async function fetchBytes(url: string): Promise<Buffer> {
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new ImageGenerationError(`Couldn't download the image (${res.status})`, res.status);
  return Buffer.from(await res.arrayBuffer());
}

export async function generateImageOpenRouter({ model, prompt, references = [], aspectRatio = "1:1", resolution = "1K", timeoutMs = 120_000 }: ImageRequest): Promise<GeneratedImage> {
  const res = await fetch(`${OPENROUTER_BASE_URL}/images`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, "Content-Type": "application/json", ...openRouterHeaders() },
    body: JSON.stringify({
      model,
      prompt,
      n: 1,
      aspect_ratio: aspectRatio,
      resolution,
      response_format: "b64_json",
      ...(references.length
        ? { input_references: references.map((r) => ({ type: "image_url", image_url: { url: `data:${r.mediaType};base64,${r.bytes.toString("base64")}` } })) }
        : {}),
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = (body as { error?: { message?: string } } | null)?.error?.message ?? `HTTP ${res.status}`;
    throw new ImageGenerationError(`OpenRouter image generation failed: ${msg}`, res.status);
  }
  return imageFromResponse(body);
}
