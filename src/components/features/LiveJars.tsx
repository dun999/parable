"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The specimen jars, brought to life. The page first shows the SVG as a plain <img>. When it
 * comes near the viewport, the same file (already in the browser cache) is inlined so the
 * groups the scene tags (`jar-liquid`, `jar-ripple`, `jar-bubble`, `jar-specimen`) can be
 * animated by globals.css. Off screen the animation pauses; with reduced motion the <img>
 * simply stays.
 */
export function LiveJars({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let requested = false;
    let alive = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(!!entry?.isIntersecting);
        if (entry?.isIntersecting && !requested) {
          requested = true;
          fetch(src)
            .then((r) => (r.ok ? r.text() : null))
            .then((text) => {
              if (alive && text?.startsWith("<svg")) setSvg(text);
            })
            .catch(() => {}); // the static image stays
        }
      },
      { rootMargin: "200px 0px" }
    );
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [src]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      {svg ? (
        <div role="img" aria-label={alt} className={cn("jars-live h-full w-full", !onScreen && "is-paused")} dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full" loading="lazy" decoding="async" />
      )}
    </div>
  );
}
