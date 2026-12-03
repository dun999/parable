# Hook: post-generate (AI response received)

**Trigger**: after an AI response is returned: material analysis, costume or knick-knack generation, or a render

**Instructions**:
After any AI generation completes:
1. Confirm the response was validated against its Zod schema before use
2. Check that usage was logged to the console: provider, model and tokens for vision and text; model and cost for renders
3. If a FLUX.3 Klein render failed, confirm the render panel shows a plain error with a retry and the engraved preview stays usable. Designs from `/api/generate` always have a null renderImageUrl until the user paints them
4. Remind the developer to check usage on OpenRouter's Activity page (https://openrouter.ai/activity) if running many test generations or renders

Report any of these conditions that are not satisfied.
