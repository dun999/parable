import { z } from "zod";
import { getOpenAIClient } from "./client";
import {
  COSTUME_GENERATION_SYSTEM_PROMPT,
  buildCostumeGenerationPrompt,
  buildRenderPrompt,
} from "./prompts";
import type { IdentifiedMaterial } from "./materialAnalysis";
import type { MeasurementsInput } from "@/lib/types";

// ─── Zod schemas ─────────────────────────────────────────────────────────────

const CostumeComponentSchema = z.object({
  name: z.string(),
  material: z.string(),
  dimensions: z.string(),
  cuttingInstructions: z.string(),
  quantity: z.number().int().min(1),
});

const AssemblyStepSchema = z.object({
  stepNumber: z.number().int().min(1),
  title: z.string(),
  description: z.string(),
  tips: z.array(z.string()).optional().default([]),
});

const CostumeDesignResponseSchema = z.object({
  costumeName: z.string(),
  concept: z.string(),
  components: z.array(CostumeComponentSchema),
  assemblySteps: z.array(AssemblyStepSchema),
  safetyNotes: z.array(z.string()),
  wasteDivertedKg: z.number().positive(),
  estimatedTimeHours: z.number().positive(),
  difficultyLevel: z.enum(["easy", "medium", "hard"]),
  renderPrompt: z.string(),
});

export type CostumeDesignResponse = z.infer<typeof CostumeDesignResponseSchema>;
export type CostumeComponent = z.infer<typeof CostumeComponentSchema>;
export type AssemblyStep = z.infer<typeof AssemblyStepSchema>;

// ─── Generation ───────────────────────────────────────────────────────────────

function formatMaterials(materials: IdentifiedMaterial[]): string {
  return materials
    .map(
      (m, i) =>
        `${i + 1}. ${m.name} — color: ${m.color.join(", ")}, quantity: ${m.estimatedQuantity}, condition: ${m.condition}`
    )
    .join("\n");
}

function formatMeasurements(m: MeasurementsInput): string {
  const parts: string[] = [];
  if (m.heightCm) parts.push(`Height: ${m.heightCm}cm`);
  if (m.chestCm) parts.push(`Chest: ${m.chestCm}cm`);
  if (m.waistCm) parts.push(`Waist: ${m.waistCm}cm`);
  if (m.hipsCm) parts.push(`Hips: ${m.hipsCm}cm`);
  if (m.inseamCm) parts.push(`Inseam: ${m.inseamCm}cm`);
  if (m.armLengthCm) parts.push(`Arm length: ${m.armLengthCm}cm`);
  if (m.headCircumferenceCm) parts.push(`Head circumference: ${m.headCircumferenceCm}cm`);
  return parts.length ? parts.join(", ") : "No measurements provided — design for average adult";
}

interface GenerationResult {
  design: CostumeDesignResponse;
  renderImageUrl: string | null;
  tokensUsed: number;
}

export async function generateCostume(
  materials: IdentifiedMaterial[],
  measurements: MeasurementsInput,
  preferences?: string
): Promise<GenerationResult> {
  const client = getOpenAIClient();

  const prompt = buildCostumeGenerationPrompt(
    formatMaterials(materials),
    formatMeasurements(measurements),
    preferences
  );

  const response = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: COSTUME_GENERATION_SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
    response_format: { type: "json_object" },
    max_tokens: 4000,
  });

  const content = response.choices[0]?.message?.content ?? "{}";
  const tokensUsed = response.usage?.total_tokens ?? 0;

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("AI returned invalid JSON for costume design");
  }

  const validated = CostumeDesignResponseSchema.safeParse(parsed);
  if (!validated.success) {
    console.error("Costume generation validation failed:", validated.error.flatten());
    throw new Error("AI response did not match expected costume design schema");
  }

  const design = validated.data;

  // Generate visual render with DALL-E 3
  let renderImageUrl: string | null = null;
  try {
    const imageResponse = await client.images.generate({
      model: "dall-e-3",
      prompt: buildRenderPrompt(design.costumeName, design.renderPrompt),
      n: 1,
      size: "1024x1024",
      quality: "standard",
      style: "vivid",
    });
    renderImageUrl = imageResponse.data?.[0]?.url ?? null;
  } catch (err) {
    console.error("DALL-E render failed (non-fatal):", err);
  }

  return { design, renderImageUrl, tokensUsed };
}
