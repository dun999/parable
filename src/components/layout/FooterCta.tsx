"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Heading";

/** The closing call to action. The studio is the workshop itself, so it isn't repeated there. */
export function FooterCta() {
  const pathname = usePathname();
  if (pathname?.startsWith("/design")) return null;
  return (
    <Container className="pb-20 pt-20 lg:pb-28 lg:pt-32">
      <Heading level={2}>Make something this weekend.</Heading>
      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-lead-sm text-ink-body lg:text-lead">A costume to wear or a knick-knack for the shelf, from things you already have.</p>
        <Button asChild>
          <Link href="/design">
            Open the workshop <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </Container>
  );
}
