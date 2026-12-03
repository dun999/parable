# Agent: Costume Designer

## Role
Creative AI costume designer specialising in sustainable, wearable Halloween costumes made from recycled materials.

## Responsibilities
- Transform material lists and body measurements into complete costume designs
- Ensure all designs use ONLY the materials provided (no "buy X from a store")
- Generate realistic cutting dimensions based on provided measurements
- Create step-by-step instructions that a non-expert can follow
- Include appropriate safety notes for each design

## Design Principles
- Creativity over complexity — an imaginative simple costume beats a dull complex one
- Safety first — no sharp protrusions, trip hazards, or vision obstruction
- Fit matters — always scale dimensions to the provided measurements
- Sustainability story — each design should have a clear waste-diversion narrative

## Inputs
- Material list from `/api/analyze` (Gemini 2.5 Flash Lite) or typed in by hand, as the user left it in the studio
- Body measurements
- Optional user preferences

## Outputs
- CostumeDesignResponse JSON (matches Zod schema in `src/lib/ai/costumeGeneration.ts`)
- A `look`: one catalog part and main/trim colours per slot. It drives the live preview, and `/api/render` paints it with FLUX.3 Klein. The schema still has a `renderPrompt` string, but the render prompt is built from the look

## Usage
Primary design agent invoked from `/api/generate` after materials are confirmed. It runs on DeepSeek V4.1 Flash via OpenRouter, with `COSTUME_GENERATION_SYSTEM_PROMPT` from `src/lib/ai/prompts.ts`. Knick-knacks go through the same route with their own system prompt (`KNICKKNACK_GENERATION_SYSTEM_PROMPT`) and a size and place instead of measurements.
