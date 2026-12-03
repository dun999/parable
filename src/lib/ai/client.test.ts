import { beforeEach, describe, expect, it, vi } from "vitest";
import { OPENROUTER_DEFAULTS, modelFor, modelLabel } from "./client";

const env = vi.hoisted(() => ({
  OPENROUTER_API_KEY: "",
  OPENROUTER_VISION_MODEL: "",
  OPENROUTER_TEXT_MODEL: "",
  OPENROUTER_IMAGE_MODEL: "",
  BOUNDLESS_API_KEY: "",
  OPENAI_API_KEY: "",
}));
vi.mock("@/lib/env", () => ({ env }));

describe("modelFor", () => {
  beforeEach(() => {
    for (const k of Object.keys(env) as (keyof typeof env)[]) env[k] = "";
  });

  it("returns null when nothing is configured", () => {
    expect(modelFor("vision")).toBeNull();
    expect(modelFor("text")).toBeNull();
    expect(modelFor("image")).toBeNull();
  });

  it("sends every job to OpenRouter when its key is set, with per-job overrides", () => {
    env.OPENROUTER_API_KEY = "or";
    env.OPENAI_API_KEY = "oa";
    env.OPENROUTER_IMAGE_MODEL = "google/gemini-3.1-flash-lite-image";
    expect(modelFor("vision")).toEqual({ provider: "openrouter", model: OPENROUTER_DEFAULTS.vision });
    expect(modelFor("text")).toEqual({ provider: "openrouter", model: OPENROUTER_DEFAULTS.text });
    expect(modelFor("image")).toEqual({ provider: "openrouter", model: "google/gemini-3.1-flash-lite-image" });
  });

  it("falls back to Boundless for text and OpenAI for vision and images", () => {
    env.BOUNDLESS_API_KEY = "b";
    env.OPENAI_API_KEY = "oa";
    expect(modelFor("text")?.provider).toBe("boundless");
    expect(modelFor("vision")).toEqual({ provider: "openai", model: "gpt-4o" });
    expect(modelFor("image")).toEqual({ provider: "openai", model: "dall-e-3" });
  });
});

describe("modelLabel", () => {
  beforeEach(() => {
    for (const k of Object.keys(env) as (keyof typeof env)[]) env[k] = "";
  });

  it("names the configured model and its route", () => {
    env.OPENROUTER_API_KEY = "or";
    expect(modelLabel("image")).toEqual({ name: "FLUX.3 Klein", via: "via OpenRouter" });
  });

  it("uses the model id's last segment for models without a label", () => {
    env.OPENROUTER_API_KEY = "or";
    env.OPENROUTER_TEXT_MODEL = "acme/some-new-model";
    expect(modelLabel("text").name).toBe("some-new-model");
  });

  it("shows a neutral name when no provider is configured", () => {
    expect(modelLabel("vision")).toEqual({ name: "GPT-4o Vision", via: null });
  });
});
