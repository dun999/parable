# Hook: post-generate (AI response received)

**Trigger**: after AI costume or material analysis response is returned

**Instructions**:
After any AI generation completes:
1. Confirm the response was validated against its Zod schema before use
2. Check that token usage was logged to the console
3. If DALL-E render failed, confirm the UI gracefully handles the null renderImageUrl
4. Remind the developer to check the OpenAI usage dashboard if running many test generations

Report any of these conditions that are not satisfied.
