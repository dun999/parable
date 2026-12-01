import { signIn, auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { GitFork, Mail, Leaf } from "lucide-react";
import { Button } from "@/components/ui/Button";

export const metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: { callbackUrl?: string; error?: string };
}) {
  const session = await auth();
  if (session) redirect(searchParams.callbackUrl ?? "/design");

  const errors: Record<string, string> = {
    OAuthAccountNotLinked: "This email is linked to a different sign-in method.",
    OAuthSignin: "Could not connect to the sign-in provider.",
    EmailSignin: "Failed to send magic link. Try again.",
    Default: "Something went wrong. Please try again.",
  };

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-purple-600 shadow-lg shadow-orange-500/20">
            <Leaf className="h-6 w-6 text-white" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-zinc-100">Welcome to Parable</h1>
            <p className="text-sm text-zinc-500 mt-1">Sign in to save your designs and track your impact</p>
          </div>
        </div>

        {/* Error */}
        {searchParams.error && (
          <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400 text-center" role="alert">
            {errors[searchParams.error] ?? errors.Default}
          </div>
        )}

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-3">
          {/* GitHub */}
          <form action={async () => {
            "use server";
            await signIn("github", { redirectTo: searchParams.callbackUrl ?? "/design" });
          }}>
            <Button type="submit" variant="secondary" size="lg" className="w-full">
              <GitFork className="h-5 w-5" aria-hidden="true" />
              Continue with GitHub
            </Button>
          </form>

          {/* Google */}
          <form action={async () => {
            "use server";
            await signIn("google", { redirectTo: searchParams.callbackUrl ?? "/design" });
          }}>
            <Button type="submit" variant="secondary" size="lg" className="w-full">
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </Button>
          </form>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-zinc-800" />
            <span className="text-xs text-zinc-600">or</span>
            <div className="flex-1 h-px bg-zinc-800" />
          </div>

          {/* Email magic link */}
          <form action={async (formData: FormData) => {
            "use server";
            const email = formData.get("email") as string;
            await signIn("resend", { email, redirectTo: searchParams.callbackUrl ?? "/design" });
          }} className="space-y-3">
            <input
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-orange-500/50 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              aria-label="Email address"
            />
            <Button type="submit" variant="outline" size="lg" className="w-full">
              <Mail className="h-4 w-4" />
              Send magic link
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-zinc-600">
          By signing in you agree to our terms. No password required.
        </p>
      </div>
    </div>
  );
}
