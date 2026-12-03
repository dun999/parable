import { randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { clientKey, rateLimit } from "@/lib/rateLimit";

/**
 * Guest sign-in: a real account with no email, so judges and the curious can try everything a
 * signed-in user can (saved designs, the profile, sharing to the gallery) without handing over
 * a GitHub or Google account. NextAuth's Credentials provider only works with JWT sessions, so
 * this writes a database session the Prisma adapter already reads and sets the cookie NextAuth
 * would. The account lasts as long as that cookie; signing out ends it.
 */
export const GUEST_NAME = "Guest";
const SESSION_MS = 30 * 24 * 60 * 60 * 1000; // NextAuth's default session length
const GUESTS_PER_HOUR = 5; // per visitor, so nobody can mint accounts in bulk

/**
 * The cookie NextAuth reads the session from. Like @auth/core's defaultCookies, it is prefixed
 * `__Secure-` when the site runs on https: judged by AUTH_URL / NEXTAUTH_URL when set (they
 * override the request URL), otherwise by the protocol the request arrived on.
 */
export function sessionCookieName(site: { AUTH_URL?: string; NEXTAUTH_URL?: string } = env, protocol = "http"): string {
  const base = site.AUTH_URL ?? site.NEXTAUTH_URL;
  const secure = base ? base.startsWith("https://") : protocol === "https";
  return `${secure ? "__Secure-" : ""}authjs.session-token`;
}

export type GuestResult = { ok: true } | { ok: false; retryAfterSec: number };

/** Creates a guest account and signs this browser in to it. Call from a server action. */
export async function startGuestSession(now = Date.now()): Promise<GuestResult> {
  const h = headers();
  const limit = rateLimit(`guest:${clientKey(h)}`, GUESTS_PER_HOUR, 60 * 60 * 1000, now);
  if (!limit.ok) return { ok: false, retryAfterSec: limit.retryAfterSec };

  const sessionToken = randomBytes(32).toString("hex");
  const expires = new Date(now + SESSION_MS);
  await db.user.create({ data: { name: GUEST_NAME, sessions: { create: { sessionToken, expires } } } });

  const protocol = h.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? "http";
  const name = sessionCookieName(env, protocol);
  cookies().set(name, sessionToken, { httpOnly: true, sameSite: "lax", path: "/", secure: name.startsWith("__Secure-"), expires });
  return { ok: true };
}
