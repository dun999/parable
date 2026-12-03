import { z } from "zod";
import { chatFor } from "./client";
import { COSTUME_GENERATION_SYSTEM_PROMPT, buildCostumeGenerationPrompt } from "./prompts";
import { stripFences, type IdentifiedMaterial } from "./materialAnalysis";
import type { MeasurementsInput } from "@/lib/types";
import { type CostumeLook, SLOTS } from "@/lib/costume/catalog";
import { inferLook, lookFromModel } from "@/lib/costume/look";

// ─── Zod schemas ─────────────────────────────────────────────────────────────
// Numbers are coerced because cheaper models sometimes quote them ("2", "1.5").

const CostumeComponentSchema = z.object({
  name: z.string().min(1),
  material: z.string(),
  dimensions: z.coerce.string(),
  cuttingInstructions: z.string(),
  quantity: z.coerce.number().int().min(1).catch(1),
});

const AssemblyStepSchema = z.object({
  stepNumber: z.coerce.number().int().min(1),
  title: z.string(),
  description: z.string(),
  tips: z.array(z.string()).optional().default([]),
});

const CostumeDesignResponseSchema = z.object({
  costumeName: z.string().min(1).max(120),
  concept: z.string(),
  components: z.array(CostumeComponentSchema).min(1),
  assemblySteps: z.array(AssemblyStepSchema).min(1),
  safetyNotes: z.array(z.string()),
  wasteDivertedKg: z.coerce.number().positive(),
  estimatedTimeHours: z.coerce.number().positive(),
  difficultyLevel: z.preprocess((v) => (typeof v === "string" ? v.toLowerCase().trim() : v), z.enum(["easy", "medium", "hard"])),
  renderPrompt: z.string().optional().default(""),
});

export type CostumeDesignResponse = z.infer<typeof CostumeDesignResponseSchema> & {
  /** The parts and colors used for the live preview. Always set by generateCostume. */
  look?: CostumeLook;
};
export type CostumeComponent = z.infer<typeof CostumeComponentSchema>;
export type AssemblyStep = z.infer<typeof AssemblyStepSchema>;

// ─── Generation ───────────────────────────────────────────────────────────────

function formatMaterials(materials: IdentifiedMaterial[]): string {
  // Material fields can come from the user (typed by hand), so keep each one short and on one line.
  const clean = (s: string, n = 80) => s.replace(/[\r\n]+/g, " ").slice(0, n);
  return materials
    .map((m, i) => `${i + 1}. ${clean(m.name)} — color: ${m.color.map((c) => clean(c, 24)).join(", ")}, quantity: ${clean(m.estimatedQuantity, 40)}, condition: ${m.condition}`)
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
  design: CostumeDesignResponse & { look: CostumeLook };
  tokensUsed: number;
  model: string;
}

export async function generateCostume(
  materials: IdentifiedMaterial[],
  measurements: MeasurementsInput,
  preferences?: string
): Promise<GenerationResult> {
  // OpenRouter (DeepSeek V4.1 Flash by default), else Boundless, else OpenAI
  const { client, model, provider } = chatFor("text");

  const prompt = buildCostumeGenerationPrompt(formatMaterials(materials), formatMeasurements(measurements), preferences);
  const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: COSTUME_GENERATION_SYSTEM_PROMPT },
    { role: "user", content: prompt },
  ];

  let tokensUsed = 0;
  let parsed: unknown = null;
  let validated: ReturnType<typeof CostumeDesignResponseSchema.safeParse> | null = null;
  // One follow-up attempt if the first answer isn't valid JSON for the schema.
  for (let attempt = 0; attempt < 2 && !validated?.success; attempt++) {
    const response = await client.chat.completions.create({
      model,
      messages,
      response_format: { type: "json_object" },
      max_tokens: 6000,
      temperature: 0.8,
      // DeepSeek V4.1 Flash reasons by default and can spend the whole budget thinking;
      // the design is structured writing, so answer directly (~9 s instead of ~45 s).
      ...(provider === "openrouter" ? { reasoning: { enabled: false } } : {}),
    } as Parameters<typeof client.chat.completions.create>[0] & { stream?: false });
    const choice = response.choices[0];
    const content = choice?.message?.content ?? "";
    tokensUsed += response.usage?.total_tokens ?? 0;
    try {
      parsed = JSON.parse(stripFences(content));
      validated = CostumeDesignResponseSchema.safeParse(parsed);
    } catch {
      parsed = null;
      validated = null;
    }
    if (!validated?.success) {
      console.error(
        `Costume generation attempt ${attempt + 1} unusable (finish: ${choice?.finish_reason ?? "?"}, ${content.length} chars):`,
        validated ? validated.error.flatten().fieldErrors : "not JSON"
      );
      if (content) messages.push({ role: "assistant", content: content.slice(0, 12000) });
      messages.push({
        role: "user",
        content: "That reply wasn't a valid JSON object matching the schema. Reply again with only the complete JSON object, every field filled in.",
      });
    }
  }

  if (!validated?.success) {
    throw new Error("AI response did not match expected costume design schema");
  }

  // The preview look: the model's own picks where valid, keyword inference for the rest.
  const inferred = inferLook(validated.data.components, materials, validated.data.costumeName);
  const rawLook = parsed && typeof parsed === "object" ? (parsed as { look?: unknown }).look : undefined;
  const { look, slotsFromModel } = lookFromModel(rawLook, inferred);
  console.info(`Generation: ${provider}/${model}, ${tokensUsed} tokens, look ${slotsFromModel}/${SLOTS.length} slots from the model`);

  return { design: { ...validated.data, look }, tokensUsed, model };
}
