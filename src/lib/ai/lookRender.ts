import { AiUnavailableError, getOpenAIClient, modelFor } from "./client";
import { buildLookRenderPrompt } from "./prompts";
import { generateImageOpenRouter } from "./openrouterImages";
import { env } from "@/lib/env";
import type { CostumeLook } from "@/lib/costume/catalog";
import { describeLook } from "@/lib/costume/look";
import { compactImage, figurePng } from "@/lib/art/raster";

export class RenderUnavailableError extends AiUnavailableError {
  constructor() {
    super("image");
    this.name = "RenderUnavailableError";
  }
}

export interface LookRender {
  /** https URL (Blob or provider) or a compact data: URL when no storage is configured. */
  imageUrl: string;
  model: string;
  cost: number | null;
}

/** Keep the painting: Vercel Blob when configured, else an inline WebP (~100 KB). */
async function store(bytes: Buffer): Promise<string> {
  const { data, mediaType } = await compactImage(bytes);
  if (env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const blob = await put(`renders/${Date.now()}-${crypto.randomUUID()}.webp`, data, {
      access: "public",
      contentType: mediaType,
      token: env.BLOB_READ_WRITE_TOKEN,
    });
    return blob.url;
  }
  return `data:${mediaType};base64,${data.toString("base64")}`;
}

/** Paint a customised look on a person. */
export async function renderLook(look: CostumeLook, costumeName: string): Promise<LookRender> {
  const choice = modelFor("image");
  if (!choice) throw new RenderUnavailableError();
  const description = describeLook(look);

  if (choice.provider === "openrouter") {
    // The engraved figure goes along as a reference, so the painting follows the user's mix.
    let reference: Buffer | null = null;
    try {
      reference = await figurePng(look, 768);
    } catch (err) {
      console.error("Reference figure rasterize failed (continuing without it):", err);
    }
    const img = await generateImageOpenRouter({
      model: choice.model,
      prompt: buildLookRenderPrompt(costumeName, description, !!reference),
      references: reference ? [{ bytes: reference, mediaType: "image/png" }] : [],
    });
    console.info(`Render: ${choice.model}${img.cost !== null ? `, $${img.cost.toFixed(4)}` : ""}`);
    return { imageUrl: await store(img.bytes), model: choice.model, cost: img.cost };
  }

  const res = await getOpenAIClient().images.generate({
    model: "dall-e-3",
    prompt: buildLookRenderPrompt(costumeName, description),
    n: 1,
    size: "1024x1024",
    quality: "standard",
    style: "natural",
    response_format: "b64_json",
  });
  const b64 = res.data?.[0]?.b64_json;
  if (!b64) throw new Error("DALL·E returned no image");
  return { imageUrl: await store(Buffer.from(b64, "base64")), model: "dall-e-3", cost: null };
}
