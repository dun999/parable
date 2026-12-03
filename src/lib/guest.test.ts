// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimits } from "@/lib/rateLimit";
import { GUEST_NAME, sessionCookieName, startGuestSession } from "./guest";

const mocks = vi.hoisted(() => ({
  userCreate: vi.fn(),
  cookieSet: vi.fn(),
  headers: new Headers(),
  env: {} as { AUTH_URL?: string; NEXTAUTH_URL?: string },
}));

vi.mock("@/lib/env", () => ({ env: mocks.env }));
vi.mock("@/lib/db", () => ({ db: { user: { create: mocks.userCreate } } }));
vi.mock("next/headers", () => ({
  headers: () => mocks.headers,
  cookies: () => ({ set: mocks.cookieSet }),
}));

describe("sessionCookieName", () => {
  it("uses the plain name on http", () => {
    expect(sessionCookieName({ NEXTAUTH_URL: "http://localhost:3200" })).toBe("authjs.session-token");
  });

  it("uses the __Secure- name when the site URL is https", () => {
    expect(sessionCookieName({ NEXTAUTH_URL: "https://useparable.xyz" })).toBe("__Secure-authjs.session-token");
    expect(sessionCookieName({ AUTH_URL: "https://useparable.xyz", NEXTAUTH_URL: "http://localhost" })).toBe("__Secure-authjs.session-token");
  });

  it("falls back to the request protocol when no site URL is set", () => {
    expect(sessionCookieName({}, "https")).toBe("__Secure-authjs.session-token");
    expect(sessionCookieName({}, "http")).toBe("authjs.session-token");
  });
});

describe("startGuestSession", () => {
  beforeEach(() => {
    resetRateLimits();
    mocks.userCreate.mockReset().mockResolvedValue({ id: "u1" });
    mocks.cookieSet.mockReset();
    mocks.headers = new Headers({ "x-forwarded-for": "203.0.113.7" });
    mocks.env.NEXTAUTH_URL = "http://localhost:3200";
  });

  it("creates a guest with a session and sets the session cookie to the same token", async () => {
    const now = Date.UTC(2026, 11, 3);
    expect(await startGuestSession(now)).toEqual({ ok: true });

    const data = mocks.userCreate.mock.calls[0]![0].data;
    expect(data.name).toBe(GUEST_NAME);
    const { sessionToken, expires } = data.sessions.create;
    expect(sessionToken).toMatch(/^[0-9a-f]{64}$/);
    expect(expires.getTime()).toBe(now + 30 * 24 * 60 * 60 * 1000);

    expect(mocks.cookieSet).toHaveBeenCalledWith("authjs.session-token", sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: false,
      expires,
    });
  });

  it("gives every guest a fresh token", async () => {
    await startGuestSession();
    await startGuestSession();
    const [a, b] = mocks.userCreate.mock.calls.map((c) => c[0].data.sessions.create.sessionToken);
    expect(a).not.toBe(b);
  });

  it("sets a secure cookie on the https site", async () => {
    mocks.env.NEXTAUTH_URL = "https://useparable.xyz";
    await startGuestSession();
    expect(mocks.cookieSet.mock.calls[0]![0]).toBe("__Secure-authjs.session-token");
    expect(mocks.cookieSet.mock.calls[0]![2].secure).toBe(true);
  });

  it("allows five guests an hour per visitor, then refuses without touching the database", async () => {
    for (let i = 0; i < 5; i++) expect((await startGuestSession()).ok).toBe(true);
    const refused = await startGuestSession();
    expect(refused.ok).toBe(false);
    expect(refused.ok === false && refused.retryAfterSec).toBeGreaterThan(0);
    expect(mocks.userCreate).toHaveBeenCalledTimes(5);

    mocks.headers = new Headers({ "x-forwarded-for": "198.51.100.2" });
    expect((await startGuestSession()).ok).toBe(true);
  });
});
