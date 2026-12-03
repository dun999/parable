import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Heading";
import { artUrl } from "@/lib/art/url";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="pb-20 pt-16 lg:pb-28">
      <Container className="grid gap-12 pt-8 lg:grid-cols-12 lg:items-end lg:gap-6 lg:pt-10">
        <div className="lg:col-span-6">
          <Heading level={1} size="h2">This page isn&apos;t here</Heading>
          <p className="mt-3 max-w-md text-body text-ink-body">
            The link may be out of date, or the design it pointed to is private to the person who made it.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button asChild variant="outline">
              <Link href="/">Back to the start</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/gallery">Browse the gallery</Link>
            </Button>
          </div>
        </div>
        <div className="flex justify-center border-b border-line lg:col-span-5 lg:col-start-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={artUrl("/art/knickknack/pumpkin.svg")} alt="" className="h-56 w-auto lg:h-72" decoding="async" />
        </div>
      </Container>
    </div>
  );
}
