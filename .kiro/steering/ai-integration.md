# AI Integration Guidance

## Models and Routing
`src/lib/ai/client.ts` chooses the provider and model for each job (`modelFor`, `chatFor`). OpenRouter is used whenever `OPENROUTER_API_KEY` is set.

| Job | Default on OpenRouter | Override | Fallback without OpenRouter |
|-----|-----------------------|----------|-----------------------------|
| Vision (material scan) | Gemini 2.5 Flash Lite, `google/gemini-2.5-flash-lite` | `OPENROUTER_VISION_MODEL` | OpenAI GPT-4o |
| Text (design JSON) | DeepSeek V4.1 Flash, `deepseek/deepseek-v4.1-flash-1017` | `OPENROUTER_TEXT_MODEL` | Boundless (DeepSeek V4.1 Flash), else OpenAI GPT-4o |
| Image (final render) | FLUX.3 Klein, `black-forest-labs/flux-3-image-klein` | `OPENROUTER_IMAGE_MODEL` | OpenAI DALL·E 3 |

- If no provider is configured for a job, the call throws `AiUnavailableError` and the route answers 503 with a plain message (type the materials in, start from a preset, or keep the live preview).
- On OpenRouter, vision and text calls send `reasoning: { enabled: false }`. DeepSeek V4.1 Flash reasons by default and can spend the whole token budget thinking (about 45 s per design instead of 9 s).

## Material Analysis Pipeline
1. User uploads up to 10 photos (JPEG, PNG or WebP, 10 MB each) to `POST /api/upload`. Each is rotated upright, shrunk to fit 1600 px and re-encoded as JPEG without EXIF (phone photos carry GPS), then stored in Vercel Blob or returned as an inline data URL.
2. `POST /api/analyze` accepts only Blob URLs and inline image data URLs. It sends them to the vision model with `MATERIAL_ANALYSIS_SYSTEM_PROMPT` and `buildMaterialAnalysisPrompt()`, in JSON mode at temperature 0.2.
3. Response: `{ "materials": [...] }`, each item with:
   - `id`: unique string
   - `name`: material name
   - `color`: array of plain colour words
   - `texture`: texture description
   - `estimatedQuantity`: rough quantity
   - `condition`: usability rating (good/fair/limited)
   - `costumeUsefulness`: suitability for costumes and decorations (high/medium/low)
   - `suggestedUses`: short list of uses
4. Validate with `IdentifiedMaterialsSchema` (`src/lib/ai/materialAnalysis.ts`). If the list fails as a whole, `repairMaterial()` fixes items one by one and drops any it can't. At most 40 materials are kept.
5. Fallback: if the scan fails or finds nothing, the user types materials into the same tray (ids start with `manual-`). Typed materials survive a rescan.

## Costume Generation Pipeline
1. Collect: materials (scanned or typed, as the user left them) + body measurements + optional wishes
2. `buildCostumeGenerationPrompt()` lists the materials one per line, the measurements given (none at all means an average adult), the wishes sanitized and quoted, and the parts catalog (`buildCatalogSection()`) the look must come from
3. The text model responds with JSON, validated by `CostumeDesignResponseSchema` in `src/lib/ai/costumeGeneration.ts`:
   - `costumeName`
   - `concept`: narrative description
   - `components[]`: name, material, dimensions, cuttingInstructions, quantity
   - `assemblySteps[]`: stepNumber, title, description, tips
   - `safetyNotes[]`
   - `wasteDivertedKg`: estimated waste diverted
   - `estimatedTimeHours`
   - `difficultyLevel`: easy/medium/hard
   - `look`: a part id and main/trim colours for each slot (head, torso, arms, legs, back, prop)
   - `renderPrompt`: still requested, but the render doesn't use it
4. Numbers are coerced and the difficulty is lower-cased before validation. An invalid reply gets one follow-up asking for the complete JSON. If that fails too, the route returns `GENERATION_FAILED`.
5. The look keeps every valid slot the model chose and fills the rest by keyword from the components and materials (`lookFromModel`, `inferLook` in `src/lib/costume/look.ts`).
6. `/api/generate` saves the design with `renderImageUrl: null`, adds its waste to the global and user totals, and returns it. No image is made here.

## Render Pipeline
Rendering is a separate call, `POST /api/render`, made when the user presses "Paint it" in the studio. It paints the current, customised look.
1. The look is validated against its kind's catalog. The design's name is read from the database for a design the caller owns, never taken from the request body.
2. `src/lib/art/raster.ts` draws the engraved sketch of that exact look and rasterises it to a PNG 768 px tall.
3. FLUX.3 Klein receives the sketch as a reference image with `buildLookRenderPrompt()`. The prompt describes the look in catalog part names and colour words only (`describeLook()`), and asks the model to keep the sketch's parts, shapes, colours and proportions while painting them as real handmade pieces worn by a person.
4. The DALL·E 3 fallback gets the same prompt without the reference image.
5. The image is compressed to WebP and stored in Vercel Blob, or returned inline as a data URL. For a design the caller owns, the image URL and the look are saved on it.

## Knick-knack Pipeline
Same routes, schema and validation, with `kind: "knickknack"`. A request without `kind` is a costume.
1. Collect: materials + size and place instead of measurements. Size is a preset (Mini 10 cm, Shelf 20 cm, Showpiece 35 cm) or an exact height and width in cm; place is shelf, desk, windowsill, doorstep or table centrepiece. The default is a Shelf piece on a shelf.
2. Prompt: `KNICKKNACK_GENERATION_SYSTEM_PROMPT` and `buildKnickknackGenerationPrompt()`. The Everyday, Lights up, Kid can make it and Under an hour wishes each add an explicit instruction.
3. Response: the same schema, with the piece's name in `name` (stored as `costumeName`) and a `look` over the knick-knack slots: body, top, decor and light.
4. LED-only lighting rule (`LED_LIGHTING_RULE` in `src/lib/ai/prompts.ts`): anything that lights up uses a battery LED tea light or battery fairy lights. Never a candle, match, lighter or any other flame, and no heat near paper, card or fabric. The rule is in both the system prompt and the user prompt; `withLedRule()` (`src/lib/knickknack/look.ts`) puts the safety-note wording, `LED_RULE`, first whatever the model wrote; the render prompt says any glow comes from a battery LED.
5. Render: `buildKnickknackRenderPrompt()` paints the piece on a wooden shelf by a window at dusk, from the 400×400 shelf sketch.
6. Saved as a `CostumeDesign` row with `kind: "knickknack"`, `sizeJson` set and no measurements.

## Prompt Engineering Rules
- Always request JSON output with explicit schema
- Include fallback handling for malformed AI responses
- Validate AI output with Zod before using
- Never pass raw user input directly to prompts — sanitize and structure. Wishes go through `sanitizePreference()`; render prompts use catalog names and colour words only
- System prompts live in `lib/ai/prompts.ts`, versioned with `PROMPT_VERSION` and a dated note in the file header

## Cost Controls
- Per-user generation limits: anonymous sessions get 3 designs, costumes and knick-knacks counted together; signed-in users are unlimited
- Rate limits, kept in memory per server instance (`src/lib/rateLimit.ts`): generate 8 per 10 min per IP; analyze 20 per 10 min per IP; render 3 per hour per anonymous session or 12 per signed-in user, plus 12 per hour per IP
- Log usage per request to the console: provider, model and tokens for vision and text; model and USD cost for OpenRouter renders
- Future work (not built): cache material analysis results by image hash
- Future work (not built): cache generations by a materials + measurements (or size) fingerprint

## Error Handling
- If AI call fails: show graceful error with retry option
- If JSON parsing fails: generation makes one follow-up call asking for the complete JSON. Material analysis makes no follow-up call; it parses tolerantly (strips code fences, accepts a bare array) and repairs items instead
- Never surface raw AI errors to users: routes log the error and return a fixed code and message
