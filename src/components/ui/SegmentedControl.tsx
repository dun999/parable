"use client";

import Link from "next/link";
import { useRef } from "react";
import { cn } from "@/lib/utils";

export interface SegmentOption<T extends string> {
  value: T;
  label: React.ReactNode;
  /** Link mode: each segment navigates (gallery filter). */
  href?: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange?: (value: T) => void;
  /** Accessible name of the group. */
  label: string;
  className?: string;
}

const SEGMENT = "inline-flex h-10 items-center justify-center whitespace-nowrap px-2.5 text-small transition-colors duration-150 sm:px-4 [&:not(:first-child)]:border-l [&:not(:first-child)]:border-line-strong";
const ON = "bg-ink text-ground";
const OFF = "text-ink-body hover:bg-ink/[0.06] hover:text-ink";

/**
 * One choice out of a few, e.g. Costume | Knick-knack. Buttons form a radio group with
 * arrow-key support; with `href`s the segments are links (aria-current on the active one).
 */
export function SegmentedControl<T extends string>({ options, value, onChange, label, className }: SegmentedControlProps<T>) {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const box = cn("inline-flex overflow-hidden rounded-lg border border-line-strong", className);

  if (options.every((o) => o.href)) {
    return (
      <div role="group" aria-label={label} className={box}>
        {options.map((o) => (
          <Link key={o.value} href={o.href!} aria-current={o.value === value ? "page" : undefined} className={cn(SEGMENT, o.value === value ? ON : OFF)} scroll={false}>
            {o.label}
          </Link>
        ))}
      </div>
    );
  }

  const move = (from: number, dir: 1 | -1) => {
    const next = (from + dir + options.length) % options.length;
    const o = options[next];
    if (!o) return;
    onChange?.(o.value);
    refs.current[next]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={label} className={box}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange?.(o.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(i, 1); }
              if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(i, -1); }
            }}
            className={cn(SEGMENT, on ? ON : OFF)}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
