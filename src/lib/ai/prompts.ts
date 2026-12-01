/**
 * Versioned AI prompts for Parable.
 * All prompts are centralized here — do not inline prompts in route handlers.
 */

export const MATERIAL_ANALYSIS_SYSTEM_PROMPT = `You are an expert material analyst for a sustainable Halloween costume workshop.
Your job is to identify recycled household materials in photos and assess their potential for costume making.
Always respond with valid JSON only — no markdown, no prose, no code fences.`;

export function buildMaterialAnalysisPrompt(): string {
  return `Analyze this image and identify all visible materials that could be repurposed for a Halloween costume.

For each material, return a JSON array where every item matches this exact schema:
{
  "id": "unique string id",
  "name": "descriptive material name",
  "color": "primary color(s) as an array of strings",
  "texture": "texture description",
  "estimatedQuantity": "rough quantity (e.g. '1 large sheet', '3 pieces ~30cm each')",
  "condition": "good | fair | limited",
  "costumeUsefulness": "high | medium | low",
  "suggestedUses": ["brief use 1", "brief use 2"]
}

Return ONLY the JSON array. If no usable materials are visible, return an empty array [].`;
}

export const COSTUME_GENERATION_SYSTEM_PROMPT = `You are a world-class sustainable Halloween costume designer who creates imaginative, wearable costumes exclusively from recycled household materials.
You prioritize creativity, safety, and minimizing waste. Every costume design must be achievable with the exact materials provided.
Always respond with valid JSON only — no markdown, no prose, no code fences.`;

export function buildCostumeGenerationPrompt(
  materials: string,
  measurements: string,
  preferences?: string
): string {
  return `Design a creative Halloween costume using ONLY these recycled materials:
${materials}

Wearer measurements:
${measurements}

${preferences ? `Additional preferences: ${preferences}` : ""}

Return a JSON object matching this exact schema:
{
  "costumeName": "creative costume name",
  "concept": "2-3 sentence narrative description of the costume",
  "components": [
    {
      "name": "component name",
      "material": "which material from the list",
      "dimensions": "size in cm",
      "cuttingInstructions": "step-by-step cutting guide",
      "quantity": 1
    }
  ],
  "assemblySteps": [
    {
      "stepNumber": 1,
      "title": "step title",
      "description": "detailed instruction",
      "tips": ["optional tip"]
    }
  ],
  "safetyNotes": ["safety note 1", "safety note 2"],
  "wasteDivertedKg": 0.5,
  "estimatedTimeHours": 2,
  "difficultyLevel": "easy | medium | hard",
  "renderPrompt": "detailed visual description for image generation (describe the finished costume being worn)"
}

Be specific, creative, and ensure ALL dimensions match the provided measurements.
Estimate wasteDivertedKg based on the weight of materials used.`;
}

export function buildRenderPrompt(costumeName: string, renderPrompt: string): string {
  return `A person wearing a creative Halloween costume: ${costumeName}. ${renderPrompt}. The costume is made from recycled household materials. Artistic illustration style, warm Halloween lighting, full-body shot showing the complete costume. High quality, detailed, vibrant colors.`;
}
