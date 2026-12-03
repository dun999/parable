import { beforeEach, describe, expect, it } from "vitest";
import { clientKey, rateLimit, resetRateLimits } from "./rateLimit";

describe("rateLimit", () => {
  beforeEach(() => resetRateLimits());

  it("allows up to the limit, then blocks with a retry time", () => {
    const t = 1_000_000;
    expect(rateLimit("a", 2, 60_000, t)).toEqual({ ok: true, remaining: 1, retryAfterSec: 0 });
    expect(rateLimit("a", 2, 60_000, t + 1)).toEqual({ ok: true, remaining: 0, retryAfterSec: 0 });
    expect(rateLimit("a", 2, 60_000, t + 10_000)).toEqual({ ok: false, remaining: 0, retryAfterSec: 50 });
  });

  it("opens a new window once the old one ends", () => {
    const t = 5_000;
    rateLimit("b", 1, 1_000, t);
    expect(rateLimit("b", 1, 1_000, t + 500).ok).toBe(false);
    expect(rateLimit("b", 1, 1_000, t + 1_000).ok).toBe(true);
  });

  it("counts keys separately", () => {
    rateLimit("c", 1, 1_000, 0);
    expect(rateLimit("c", 1, 1_000, 1).ok).toBe(false);
    expect(rateLimit("d", 1, 1_000, 1).ok).toBe(true);
  });
});

describe("clientKey", () => {
  it("prefers the first x-forwarded-for address", () => {
    expect(clientKey(new Headers({ "x-forwarded-for": " 203.0.113.7 , 10.0.0.1", "x-real-ip": "198.51.100.2" }))).toBe("203.0.113.7");
  });

  it("falls back to x-real-ip, then a shared local key", () => {
    expect(clientKey(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientKey(new Headers())).toBe("local");
  });
});
