// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

// The real Auth.js config from lib/auth. Auth.js reads its secret from process.env when
// lib/auth is imported, so it is set before the imports run. No request here touches the
// database.
vi.hoisted(() => {
  process.env.AUTH_SECRET = "test-secret-for-the-auth-route";
});
vi.mock("@/lib/env", () => ({
  env: {
    NODE_ENV: "test",
    GITHUB_CLIENT_ID: "github-id",
    GITHUB_CLIENT_SECRET: "github-secret",
    GOOGLE_CLIENT_ID: "google-id",
    GOOGLE_CLIENT_SECRET: "google-secret",
    RESEND_API_KEY: "re_test",
    EMAIL_FROM: "noreply@useparable.xyz",
  },
}));

const get = (path: string) => GET(new NextRequest(`http://localhost:3000/api/auth/${path}`));

describe("/api/auth/[...nextauth]", () => {
  it("lists GitHub, Google and the email magic link as sign-in providers", async () => {
    const res = await get("providers");
    expect(res.status).toBe(200);
    const providers = await res.json();
    expect(Object.keys(providers).sort()).toEqual(["github", "google", "resend"]);
    expect(providers.resend.type).toBe("email");
    expect(providers.github.callbackUrl).toBe("http://localhost:3000/api/auth/callback/github");
  });

  it("hands out a CSRF token for the sign-in forms", async () => {
    const res = await get("csrf");
    expect(res.status).toBe(200);
    expect((await res.json()).csrfToken).toMatch(/^[0-9a-f]{64}$/);
    expect(res.headers.get("set-cookie")).toContain("authjs.csrf-token=");
  });
});
