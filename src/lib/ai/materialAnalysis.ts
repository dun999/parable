import OpenAI from "openai";
import { z } from "zod";
import { chatFor } from "./client";
import {
  MATERIAL_ANALYSIS_SYSTEM_PROMPT,
  buildMaterialAnalysisPrompt,
} from "./prompts";

export const IdentifiedMaterialSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.array(z.string()),
  texture: z.string(),
  estimatedQuantity: z.string(),
  condition: z.enum(["good", "fair", "limited"]),
  costumeUsefulness: z.enum(["high", "medium", "low"]),
  suggestedUses: z.array(z.string()),
});

export type IdentifiedMaterial = z.infer<typeof IdentifiedMaterialSchema>;

export const IdentifiedMaterialsSchema = z.array(IdentifiedMaterialSchema);

interface AnalysisResult {
  materials: IdentifiedMaterial[];
  tokensUsed: number;
}

export async function analyzeMaterials(
  imageUrls: string[]
): Promise<AnalysisResult> {
  const { client, model, provider } = chatFor("vision");

  const imageContents: OpenAI.Chat.ChatCompletionContentPart[] = imageUrls.map(
    (url) => ({
      type: "image_url" as const,
      image_url: { url, detail: "high" as const },
    })
  );

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: "system", content: MATERIAL_ANALYSIS_SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          ...imageContents,
          { type: "text" as const, text: buildMaterialAnalysisPrompt() },
        ],
      },
    ],
    response_format: { type: "json_object" },
    max_tokens: 3000,
    temperature: 0.2,
    // naming what's in a photo doesn't need a reasoning pass; it only adds latency
    ...(provider === "openrouter" ? { reasoning: { enabled: false } } : {}),
  } as Parameters<typeof client.chat.completions.create>[0] & { stream?: false });

  const content = response.choices[0]?.message?.content ?? "[]";
  const tokensUsed = response.usage?.total_tokens ?? 0;
  console.info(`Vision: ${provider}/${model}, ${tokensUsed} tokens`);

  // The model returns a JSON object wrapping the array due to response_format: json_object
  let parsed: unknown;
  try {
    const raw = JSON.parse(stripFences(content)) as unknown;
    // Handle both `[...]` and `{"materials": [...]}`
    if (Array.isArray(raw)) {
      parsed = raw;
    } else if (raw && typeof raw === "object" && "materials" in raw) {
      parsed = (raw as { materials: unknown }).materials;
    } else {
      // Try first array value
      const vals = Object.values(raw as object);
      parsed = Array.isArray(vals[0]) ? vals[0] : [];
    }
  } catch {
    parsed = [];
  }

  const validated = IdentifiedMaterialsSchema.safeParse(parsed);
  if (!validated.success) {
    // Keep every item that can be repaired instead of dropping the whole scan.
    const repaired = Array.isArray(parsed) ? parsed.map(repairMaterial).filter((m): m is IdentifiedMaterial => m !== null) : [];
    if (!repaired.length) console.error("Material analysis validation failed:", validated.error.flatten());
    return { materials: repaired.slice(0, 40), tokensUsed };
  }

  return { materials: validated.data.slice(0, 40), tokensUsed };
}

/** Some models wrap JSON in ```json fences even in JSON mode. */
export function stripFences(s: string): string {
  return s.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
}

const LooseMaterialSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  name: z.string().min(1).max(120),
  color: z.union([z.array(z.string()), z.string()]).optional(),
  texture: z.string().optional(),
  estimatedQuantity: z.union([z.string(), z.number()]).optional(),
  condition: z.string().optional(),
  costumeUsefulness: z.string().optional(),
  suggestedUses: z.union([z.array(z.string()), z.string()]).optional(),
});

const pick = <T extends string>(v: string | undefined, options: readonly T[], fallback: T): T => {
  const s = (v ?? "").toLowerCase().trim();
  return (options as readonly string[]).includes(s) ? (s as T) : fallback;
};

/** Normalise one loosely-shaped material from a model into the strict schema, or null. */
export function repairMaterial(raw: unknown, index = 0): IdentifiedMaterial | null {
  const r = LooseMaterialSchema.safeParse(raw);
  if (!r.success) return null;
  const m = r.data;
  const list = (v: string[] | string | undefined) => (Array.isArray(v) ? v : v ? v.split(/,|\/| and /) : []).map((s) => s.trim()).filter(Boolean).slice(0, 4);
  return {
    id: m.id !== undefined ? String(m.id) : `material-${index + 1}`,
    name: m.name.trim(),
    color: list(m.color).length ? list(m.color) : ["unknown"],
    texture: m.texture?.trim() || "unknown",
    estimatedQuantity: m.estimatedQuantity !== undefined ? String(m.estimatedQuantity) : "some",
    condition: pick(m.condition, ["good", "fair", "limited"] as const, "fair"),
    costumeUsefulness: pick(m.costumeUsefulness, ["high", "medium", "low"] as const, "medium"),
    suggestedUses: list(m.suggestedUses),
  };
}
