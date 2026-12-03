import OpenAI from "openai";
import { env } from "@/lib/env";

/**
 * Which service answers each AI job. OpenRouter is preferred when its key is set: one key
 * covers the eye (vision), the hand (costume text) and the brush (image rendering).
 * Without it the app falls back to Boundless for text and OpenAI for vision and images.
 */
export type Provider = "openrouter" | "boundless" | "openai";
export type AiJob = "vision" | "text" | "image";

export interface ModelChoice {
  provider: Provider;
  model: string;
}

export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

/** Defaults picked for price/quality on OpenRouter (checked 2026-12-03). Override per env. */
export const OPENROUTER_DEFAULTS: Record<AiJob, string> = {
  // $0.10 / $0.40 per 1M tokens; solid object and colour recognition, JSON mode
  vision: "google/gemini-2.5-flash-lite",
  // $0.02 / $0.20 per 1M tokens; the same DeepSeek V4.1 Flash the project used via Boundless
  text: "deepseek/deepseek-v4.1-flash-1017",
  // ~$0.009 per 1K image; accepts reference images, so it can follow the customised figure
  image: "black-forest-labs/flux-3-image-klein",
};

const MODEL_LABELS: Record<string, string> = {
  "google/gemini-2.5-flash-lite": "Gemini 2.5 Flash Lite",
  "deepseek/deepseek-v4.1-flash-1017": "DeepSeek V4.1 Flash",
  "deepseek/deepseek-v4.1-flash-1017-boundless": "DeepSeek V4.1 Flash",
  "black-forest-labs/flux-3-image-klein": "FLUX.3 Klein",
  "google/gemini-3.1-flash-lite-image": "Nano Banana 2 Lite",
  "google/gemini-3.1-flash-image": "Nano Banana 2",
  "bytedance-seed/seedream-5-0-flash": "Seedream 5 Flash",
  "qwen/qwen-image-2.1-turbo": "Qwen-Image 2.1 Turbo",
  "gpt-4o": "GPT-4o",
  "dall-e-3": "DALL·E 3",
};

export function hasOpenRouter(): boolean {
  return !!env.OPENROUTER_API_KEY;
}

export function modelFor(job: AiJob): ModelChoice | null {
  if (hasOpenRouter()) {
    const override = { vision: env.OPENROUTER_VISION_MODEL, text: env.OPENROUTER_TEXT_MODEL, image: env.OPENROUTER_IMAGE_MODEL }[job];
    return { provider: "openrouter", model: override || OPENROUTER_DEFAULTS[job] };
  }
  if (job === "text" && env.BOUNDLESS_API_KEY) return { provider: "boundless", model: "deepseek/deepseek-v4.1-flash-1017" };
  if (env.OPENAI_API_KEY) return { provider: "openai", model: job === "image" ? "dall-e-3" : "gpt-4o" };
  return null;
}

/** A short human name for the model doing a job, for the UI. */
export function modelLabel(job: AiJob): { name: string; via: string | null } {
  const m = modelFor(job);
  const fallback = { vision: "GPT-4o Vision", text: "DeepSeek V4.1 Flash", image: "DALL·E 3" }[job];
  if (!m) return { name: fallback, via: null };
  const name = MODEL_LABELS[m.model] ?? m.model.split("/").pop() ?? m.model;
  return { name, via: m.provider === "openrouter" ? "via OpenRouter" : m.provider === "boundless" ? "via Boundless" : null };
}

export class AiUnavailableError extends Error {
  constructor(job: AiJob) {
    super(`No AI provider is configured for ${job}`);
    this.name = "AiUnavailableError";
  }
}

let _openai: OpenAI | null = null;
let _boundless: OpenAI | null = null;
let _openrouter: OpenAI | null = null;

/** OpenAI client — vision (GPT-4o) and DALL·E 3 when OpenRouter isn't configured. */
export function getOpenAIClient(): OpenAI {
  if (!_openai) _openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  return _openai;
}

/** Boundless (OpenAI-compatible) — costume text when OpenRouter isn't configured. */
export function getBoundlessClient(): OpenAI {
  if (!_boundless) {
    _boundless = new OpenAI({
      apiKey: env.BOUNDLESS_API_KEY || env.OPENAI_API_KEY,
      baseURL: env.BOUNDLESS_API_KEY ? "https://api.inference.boundless.network/v1" : undefined,
    });
  }
  return _boundless;
}

/** OpenRouter's attribution headers (optional, shown on openrouter.ai app rankings). */
export function openRouterHeaders(): Record<string, string> {
  return { "HTTP-Referer": env.NEXT_PUBLIC_APP_URL || "https://useparable.xyz", "X-Title": "Parable" };
}

export function getOpenRouterClient(): OpenAI {
  if (!_openrouter) {
    _openrouter = new OpenAI({ apiKey: env.OPENROUTER_API_KEY, baseURL: OPENROUTER_BASE_URL, defaultHeaders: openRouterHeaders() });
  }
  return _openrouter;
}

/** The chat client and model for a text-producing job. Throws when nothing is configured. */
export function chatFor(job: "vision" | "text"): { client: OpenAI; model: string; provider: Provider } {
  const m = modelFor(job);
  if (!m) throw new AiUnavailableError(job);
  const client = m.provider === "openrouter" ? getOpenRouterClient() : m.provider === "boundless" ? getBoundlessClient() : getOpenAIClient();
  return { client, model: m.model, provider: m.provider };
}

/** @deprecated use chatFor("text"). Kept for older imports. */
export function getGenerationModel(): string {
  return modelFor("text")?.model ?? "gpt-4o";
}
