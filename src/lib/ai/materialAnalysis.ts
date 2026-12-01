import OpenAI from "openai";
import { z } from "zod";
import { getOpenAIClient } from "./client";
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
  const client = getOpenAIClient();

  const imageContents: OpenAI.Chat.ChatCompletionContentPart[] = imageUrls.map(
    (url) => ({
      type: "image_url" as const,
      image_url: { url, detail: "high" as const },
    })
  );

  const response = await client.chat.completions.create({
    model: "gpt-4o",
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
    max_tokens: 2000,
  });

  const content = response.choices[0]?.message?.content ?? "[]";
  const tokensUsed = response.usage?.total_tokens ?? 0;

  // The model returns a JSON object wrapping the array due to response_format: json_object
  let parsed: unknown;
  try {
    const raw = JSON.parse(content) as unknown;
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
    console.error("Material analysis validation failed:", validated.error.flatten());
    return { materials: [], tokensUsed };
  }

  return { materials: validated.data, tokensUsed };
}
