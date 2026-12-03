import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Heading";

export const metadata = { title: "Privacy" };

const SECTIONS: { heading: string; items: React.ReactNode[] }[] = [
  {
    heading: "What Parable keeps",
    items: [
      "If you sign in with GitHub, Google or an email link: your name, email address and profile picture from that account, so your designs are saved to you. Parable never sees your password.",
      "The photos you upload of your materials, the material list read from them, any measurements you enter, and the designs, renders and cutting sheets made from them.",
      "Without signing in, your designs are tied to a random ID kept in your browser tab, not to you.",
      "As a guest, you get an account with no name or email of yours, kept on this browser by a sign-in cookie for 30 days.",
    ],
  },
  {
    heading: "Your photos",
    items: [
      "Photos are re-encoded when you upload them, which removes their location and other camera data.",
      "Your designs are private. One only appears in the public gallery if you choose to share it, and you can unshare it again.",
    ],
  },
  {
    heading: "Who else handles it",
    items: [
      "To make a design, your photos and choices are sent to AI models through OpenRouter: Google Gemini reads the photos, DeepSeek plans the build and FLUX paints the render. If OpenRouter is unavailable, OpenAI or Boundless may be used instead.",
      "Sign-in is handled by GitHub, Google or Resend (for email links), whichever you pick.",
      "Your IP address is used, in memory only, to limit how many requests one visitor can make. It is not stored.",
    ],
  },
  {
    heading: "What Parable doesn't do",
    items: [
      "No advertising, no analytics or tracking scripts, and your data is never sold. The only cookie is the one that keeps you signed in.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="pb-20 pt-16 lg:pb-28">
      <Container className="max-w-3xl pt-8 lg:pt-10">
        <Heading level={1} size="h2">Privacy</Heading>
        <p className="mt-3 text-small text-ink-body">Last updated 3 December 2026</p>
        <p className="mt-6 text-body text-ink-body">
          Parable turns the things you were going to throw away into Halloween costumes and knick-knacks. This page says what it
          keeps about you while it does that, and who else sees it.
        </p>
        {SECTIONS.map(({ heading, items }) => (
          <section key={heading} className="mt-10">
            <Heading level={2} size="h3">{heading}</Heading>
            <ul className="mt-4 list-disc space-y-3 pl-5 text-body text-ink-body marker:text-ink-body/50">
              {items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
        <section className="mt-10">
          <Heading level={2} size="h3">Deleting your data</Heading>
          <p className="mt-4 text-body text-ink-body">
            To have your account and designs deleted, or with any question about this page, open an issue on{" "}
            <a href="https://github.com/dun999/parable/issues" target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-ink">
              Parable&apos;s GitHub
            </a>
            . You don&apos;t need to post anything personal there.
          </p>
          <p className="mt-8 text-body">
            <Link href="/" className="text-ink-body underline underline-offset-4 hover:text-ink">
              Back to Parable
            </Link>
          </p>
        </section>
      </Container>
    </div>
  );
}
