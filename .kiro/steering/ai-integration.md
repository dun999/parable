# AI Integration Guidance

## Material Analysis Pipeline
1. User uploads image(s) of household items
2. GPT-4o vision receives base64-encoded image with structured prompt
3. Response: JSON array of identified materials with:
   - `name`: material name
   - `color`: primary color(s)
   - `texture`: texture description
   - `estimatedQuantity`: rough quantity
   - `condition`: usability rating (good/fair/limited)
   - `costumeUsefulness`: suitability for costumes (high/medium/low)
4. Fallback: if vision fails, present manual material input form

## Costume Generation Pipeline
1. Collect: identified materials + body measurements + costume preferences
2. Build structured prompt including sustainability constraints
3. GPT-4o responds with structured JSON:
   - `costumeName`
   - `concept`: narrative description
   - `components[]`: each piece with material, dimensions, cutting instructions
   - `assemblySteps[]`: ordered steps
   - `safetyNotes[]`
   - `wasteReductionKg`: estimated waste diverted
   - `estimatedTimeHours`
   - `difficultyLevel`: easy/medium/hard
4. DALL-E 3 generates visual render from the concept description

## Prompt Engineering Rules
- Always request JSON output with explicit schema
- Include fallback handling for malformed AI responses
- Validate AI output with Zod before using
- Never pass raw user input directly to prompts — sanitize and structure
- System prompts live in `lib/ai/prompts.ts`, versioned

## Cost Controls
- Cache material analysis results by image hash
- Cache costume generations by material+measurement fingerprint
- Implement per-user generation limits (3 free, unlimited for accounts)
- Log token usage per request for monitoring

## Error Handling
- If AI call fails: show graceful error with retry option
- If JSON parsing fails: attempt structured extraction with follow-up call
- Never surface raw AI errors to users
