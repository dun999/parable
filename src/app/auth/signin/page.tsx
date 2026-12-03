import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Mail } from "lucide-react";
import { z } from "zod";
import { auth, signIn } from "@/lib/auth";
import { startGuestSession } from "@/lib/guest";
import { Mark } from "@/components/layout/Mark";
import { GitHubMark, GoogleMark } from "@/components/ui/BrandIcons";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Field } from "@/components/ui/Field";
import { Heading } from "@/components/ui/Heading";
import { artUrl } from "@/lib/art/url";

export const metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  OAuthAccountNotLinked: "This email is linked to a different sign-in method.",
  OAuthSignin: "Couldn't connect to the sign-in provider. Please try again.",
  EmailSignin: "The magic link didn't send. Please try again.",
  EmailInvalid: "That email address doesn't look right.",
  Verification: "That sign-in link has expired or was already used. Ask for a new one below.",
  AccessDenied: "Sign-in was cancelled or isn't allowed for this account.",
  Configuration: "Sign-in isn't set up on this server yet.",
  GuestLimit: "Too many guest sign-ins from here. Please try again in an hour.",
  Default: "Something went wrong. Please try again.",
};

/** Only paths on this site: a sign-in link must never bounce anyone to another origin. */
const isLocalPath = (url: string) => url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/\\");

/**
 * A query param is a string, an array when its key repeats, or missing. Anything but one
 * local path sends the reader to the studio afterwards; an error that isn't one string
 * shows the default message.
 */
const SignInParamsSchema = z.object({
  callbackUrl: z.string().refine(isLocalPath).catch("/design"),
  error: z.string().optional().catch("Default"),
});

/** Own keys only, so "constructor" or "__proto__" read as an unknown code. */
const errorMessage = (code: string | undefined): string | null =>
  code ? (Object.hasOwn(ERRORS, code) ? ERRORS[code] : ERRORS.Default) : null;

const EmailSchema = z.string().trim().email().max(254);

export default async function SignInPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const { callbackUrl, error } = SignInParamsSchema.parse(searchParams);
  const message = errorMessage(error);
  const session = await auth();
  if (session) redirect(callbackUrl);

  return (
    <div className="pb-20 pt-16 lg:pb-28">
      <Container className="grid gap-14 pt-8 lg:grid-cols-12 lg:items-center lg:gap-6 lg:pt-10">
        <div className="lg:col-span-5">
          <Mark className="h-12 w-12" />
          <Heading level={1} size="h2" className="mt-6">Sign in</Heading>
          <p className="mt-3 max-w-sm text-body text-ink-body">Keep your designs in one place and see how much you&apos;ve kept from landfill.</p>

          {message && (
            <p className="mt-6 max-w-sm rounded-lg border border-danger/50 px-4 py-3 text-small text-danger" role="alert">
              {message}
            </p>
          )}

          <div className="mt-8 max-w-sm space-y-3">
            <form
              action={async () => {
                "use server";
                await signIn("github", { redirectTo: callbackUrl });
              }}
            >
              <Button type="submit" variant="outline" className="w-full">
                <GitHubMark className="h-4 w-4" /> Continue with GitHub
              </Button>
            </form>
            <form
              action={async () => {
                "use server";
                await signIn("google", { redirectTo: callbackUrl });
              }}
            >
              <Button type="submit" variant="outline" className="w-full">
                <GoogleMark className="h-4 w-4" /> Continue with Google
              </Button>
            </form>

            <div className="flex items-center gap-3 py-1" aria-hidden="true">
              <span className="h-px flex-1 bg-line" />
              <span className="text-caption text-ink-muted">or</span>
              <span className="h-px flex-1 bg-line" />
            </div>

            <form
              action={async (formData: FormData) => {
                "use server";
                const email = EmailSchema.safeParse(formData.get("email"));
                if (!email.success) redirect(`/auth/signin?error=EmailInvalid&callbackUrl=${encodeURIComponent(callbackUrl)}`);
                await signIn("resend", { email: email.data, redirectTo: callbackUrl });
              }}
              className="space-y-3"
            >
              <Field id="email" name="email" type="email" required autoComplete="email" maxLength={254} label="Email" placeholder="you@example.com" />
              <Button type="submit" variant="outline" className="w-full">
                <Mail className="h-4 w-4" aria-hidden="true" /> Send magic link
              </Button>
            </form>
            <p className="text-caption text-ink-muted">
              No password needed. We&apos;ll email you a link that signs you in. See what Parable keeps in the{" "}
              <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">privacy note</Link>.
            </p>

            <form
              action={async () => {
                "use server";
                const started = await startGuestSession();
                redirect(started.ok ? callbackUrl : `/auth/signin?error=GuestLimit&callbackUrl=${encodeURIComponent(callbackUrl)}`);
              }}
              className="border-t border-line pt-5"
            >
              <Button type="submit" variant="secondary">
                Just looking? Continue as a guest <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <p className="mt-1 text-caption text-ink-muted">No account needed. Your guest designs stay on this browser for 30 days.</p>
            </form>
          </div>
        </div>

        {/* a plate of two of ours, at the same scale: a costume and a knick-knack */}
        <figure className="lg:col-span-6 lg:col-start-7">
          <div className="flex items-end justify-center gap-[8%] border-b border-line px-[6%] pt-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={artUrl("/art/figure/witch.svg")} alt="" className="h-[300px] w-auto lg:h-[440px]" decoding="async" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={artUrl("/art/knickknack/lantern.svg")} alt="" className="h-[158px] w-auto lg:h-[232px]" decoding="async" />
          </div>
          <figcaption className="mt-3 text-caption text-ink-muted">Fig. 1. The Newsprint Witch and the Tin Lantern, two of ours.</figcaption>
        </figure>
      </Container>
    </div>
  );
}
