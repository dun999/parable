import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

  // Database
  DATABASE_URL: z.string().min(1),

  // NextAuth
  NEXTAUTH_URL: z.string().url().optional(),
  NEXTAUTH_SECRET: z.string().min(1),

  // OAuth
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),

  // Email
  EMAIL_SERVER_HOST: z.string().optional(),
  EMAIL_SERVER_PORT: z.string().optional(),
  EMAIL_SERVER_USER: z.string().optional(),
  EMAIL_SERVER_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.string().email().optional(),

  // OpenAI
  OPENAI_API_KEY: z.string().optional().default(""),

  // Boundless (open-weight inference, OpenAI-compatible)
  // Used for costume generation (DeepSeek V4.1 Flash). Falls back to OpenAI if not set.
  BOUNDLESS_API_KEY: z.string().optional().default(""),

  // OpenRouter: when set, it handles vision, costume text and image rendering.
  OPENROUTER_API_KEY: z.string().optional().default(""),
  // Optional model overrides (OpenRouter model ids); defaults live in lib/ai/client.ts
  OPENROUTER_VISION_MODEL: z.string().optional().default(""),
  OPENROUTER_TEXT_MODEL: z.string().optional().default(""),
  OPENROUTER_IMAGE_MODEL: z.string().optional().default(""),

  // Storage
  BLOB_READ_WRITE_TOKEN: z.string().optional(),

  // Public
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
});

export type Env = z.infer<typeof envSchema>;

function validateEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error(
      "❌ Invalid environment variables:",
      parsed.error.flatten().fieldErrors
    );
    // In production, throw; in dev/test, warn and continue with defaults where possible
    if (process.env.NODE_ENV === "production") {
      throw new Error("Invalid environment variables");
    }
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- validated above
  return (parsed.success ? parsed.data : (process.env as any)) as Env;
}

export const env = validateEnv();
