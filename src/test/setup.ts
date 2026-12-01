import "@testing-library/jest-dom";
import { vi } from "vitest";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSession: () => ({ data: null, status: "unauthenticated" }),
  redirect: vi.fn(),
}));

// Mock next-auth
vi.mock("next-auth/react", () => ({
  useSession: vi.fn(() => ({ data: null, status: "unauthenticated" })),
  signIn: vi.fn(),
  signOut: vi.fn(),
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Suppress console.error in tests unless it's an actual test failure
const originalError = console.error;
/* eslint-disable @typescript-eslint/no-explicit-any -- vitest globals */
(globalThis as any).beforeAll?.(() => {
  console.error = (...args: unknown[]) => {
    const msg = typeof args[0] === "string" ? args[0] : "";
    if (msg.includes("Warning:") || msg.includes("ReactDOM.render")) return;
    originalError(...args);
  };
});

(globalThis as any).afterAll?.(() => {
  console.error = originalError;
});
