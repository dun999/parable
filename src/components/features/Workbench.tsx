"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ALL_PRESETS, catalogFor } from "@/lib/make/catalog";
import { KIND_LABEL } from "@/lib/make/kind";
import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/Label";
import { cn } from "@/lib/utils";
import { artUrl } from "@/lib/art/url";

/**
 * Where each miniature was set down on the table: radius (0–1), angle (deg, 0 = front) and
 * scale. Costumes and knick-knacks alternate around the rim; the Boxbot starts in front.
 */
const SPOTS: Record<string, { r: number; phi: number; size: number }> = {
  boxbot: { r: 0.56, phi: 0, size: 1 },
  manor: { r: 0.68, phi: 52, size: 1 },
  knight: { r: 0.63, phi: 104, size: 1.05 },
  lantern: { r: 0.66, phi: 158, size: 1 },
  witch: { r: 0.44, phi: 214, size: 1.02 },
  pumpkin: { r: 0.7, phi: 246, size: 1 },
  scarecrow: { r: 0.6, phi: 279, size: 0.98 },
  potion: { r: 0.68, phi: 322, size: 1 },
};

/** Every piece, with its art and canvas geometry (both canvases share one scale). */
const PIECES = ALL_PRESETS.filter((p) => SPOTS[p.id]).map((p) => {
  const cat = catalogFor(p.kind);
  return {
    ...p,
    src: cat.presetArt(p.id),
    aspect: cat.canvas.w / cat.canvas.h,
    baseY: cat.canvas.baseY / cat.canvas.h,
    /** Canvas height relative to the 760-unit figure canvas. */
    height: cat.canvas.h / 760,
    spot: SPOTS[p.id]!,
  };
});
/** Table ellipse ratio (how far we look down onto it). */
const K = 0.3;
const HOLD_MS = 4800;
const TURN_MS = 1500;

interface Geometry {
  w: number;
  h: number;
  cx: number;
  cy: number;
  R: number;
  fig: number;
  thick: number;
}

const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Bark strokes around the slab's edge, fixed in table space. */
const BARK = Array.from({ length: 150 }, (_, i) => {
  const a = (i / 150) * 360 + Math.sin(i * 12.9898) * 1.2;
  const len = 0.55 + ((Math.sin(i * 78.233) + 1) / 2) * 0.45;
  const off = ((Math.sin(i * 39.17) + 1) / 2) * (1 - len);
  return { a, len, off, w: 0.8 + ((Math.sin(i * 3.7) + 1) / 2) * 1.6 };
});

export function Workbench({ captionClassName }: { captionClassName?: string } = {}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const barkRef = useRef<SVGPathElement>(null);
  const figRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const geo = useRef<Geometry>({ w: 0, h: 0, cx: 0, cy: 0, R: 0, fig: 0, thick: 0 });
  const rot = useRef(0);
  const vel = useRef(0); // deg per ms
  const drag = useRef<{ id: number; x: number; y: number; t: number; locked: boolean | null } | null>(null);
  const tween = useRef<{ from: number; to: number; start: number; dur: number } | null>(null);
  const lastInteract = useRef(0);
  const visible = useRef(true);
  const reduced = useRef(false);
  const [size, setSize] = useState<Geometry | null>(null);
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const [landed, setLanded] = useState(false);

  // ── Layout ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const narrow = w < 640;
      const R = Math.min(w * (narrow ? 0.49 : 0.47), h * 0.78, 520);
      const g: Geometry = { w, h, cx: w / 2, cy: h - R * K - R * 0.2 - 18, R, fig: R * (narrow ? 1.18 : 0.98), thick: R * 0.085 };
      geo.current = g;
      setSize(g);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible.current = !!e?.isIntersecting; }, { threshold: 0.05 });
    io.observe(el);
    const t = window.setTimeout(() => setLanded(true), reduced.current ? 0 : 1700);
    return () => { ro.disconnect(); io.disconnect(); window.clearTimeout(t); };
  }, []);

  // ── Frame: place the disc, bark and miniatures for the current rotation ─
  const paint = useCallback(() => {
    const g = geo.current;
    if (!g.R) return;
    const r = rot.current;
    if (discRef.current) discRef.current.style.transform = `translate(-50%, -50%) scaleY(${K}) rotate(${-r}deg)`;
    // bark strokes on the visible front of the slab edge
    if (barkRef.current) {
      let d = "";
      for (const b of BARK) {
        const a = ((b.a + r) * Math.PI) / 180;
        const c = Math.cos(a);
        if (c < 0.02) continue;
        const x = g.cx + g.R * Math.sin(a);
        const y = g.cy + g.R * K * c;
        const y0 = y + g.thick * b.off + 1;
        const y1 = y0 + g.thick * b.len;
        d += `M${x.toFixed(1)} ${y0.toFixed(1)}V${y1.toFixed(1)}`;
      }
      barkRef.current.setAttribute("d", d);
    }
    let best = 0;
    let bestD = Infinity;
    PIECES.forEach((p, i) => {
      const spot = p.spot;
      const a = ((spot.phi + r) * Math.PI) / 180;
      const z = Math.cos(a); // 1 = front, -1 = back
      const X = g.cx + g.R * spot.r * Math.sin(a);
      const Y = g.cy + g.R * K * spot.r * z;
      const depth = spot.r * z;
      const s = spot.size * (0.84 + 0.2 * (depth + 1) / 2);
      const fh = g.fig * p.height;
      const fw = fh * p.aspect;
      const el = figRefs.current[i];
      if (el) {
        el.style.transform = `translate3d(${(X - fw / 2).toFixed(1)}px, ${(Y - fh * p.baseY).toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
        el.style.zIndex = String(1000 + Math.round(Y));
        // further back = further from the candle; darken rather than fade so nothing looks ghostly
        el.style.filter = `brightness(${(0.62 + 0.38 * ((z + 1) / 2)).toFixed(3)})`;
      }
      const sh = shadowRefs.current[i];
      if (sh) {
        const sw = fw * 0.78 * s;
        sh.style.transform = `translate3d(${(X - sw / 2 + sw * 0.08).toFixed(1)}px, ${(Y - sw * K * 0.35).toFixed(1)}px, 0)`;
        sh.style.width = `${sw.toFixed(1)}px`;
        sh.style.height = `${(sw * K * 0.9).toFixed(1)}px`;
        sh.style.zIndex = String(999 + Math.round(Y));
      }
      const dist = Math.abs(wrap180(spot.phi + r));
      if (dist < bestD) {
        bestD = dist;
        best = i;
      }
    });
    setActive((prev) => (prev === best ? prev : best));
  }, []);

  useEffect(() => { paint(); }, [size, paint]);

  // ── Animation loop: inertia, settling, presentation autoplay ────────────
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let holdUntil = performance.now() + HOLD_MS + 1600;
    const snapTarget = (from: number) => {
      let best = from;
      let bestD = Infinity;
      for (const p of PIECES) {
        const target = from - wrap180(p.spot.phi + from);
        const d = Math.abs(target - from);
        if (d < bestD) { bestD = d; best = target; }
      }
      return best;
    };
    const step = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      const t = tween.current;
      if (drag.current) {
        // the pointer drives rotation directly
      } else if (t) {
        const k = Math.min(1, (now - t.start) / t.dur);
        rot.current = t.from + (t.to - t.from) * easeInOut(k);
        if (k >= 1) { tween.current = null; holdUntil = now + HOLD_MS; }
      } else if (Math.abs(vel.current) > 0.004) {
        rot.current += vel.current * dt;
        vel.current *= Math.pow(0.9955, dt);
        if (Math.abs(vel.current) <= 0.004) {
          vel.current = 0;
          const to = snapTarget(rot.current);
          tween.current = { from: rot.current, to, start: now, dur: reduced.current ? 1 : 700 };
        }
      } else if (!reduced.current && visible.current && !document.hidden && now > holdUntil && now - lastInteract.current > 9000) {
        // present the next piece: turn so the next one along comes to the front
        const cur = snapTarget(rot.current);
        const order = PIECES.map((p) => p.spot.phi).sort((a, b) => a - b);
        const curPhi = ((-cur % 360) + 360) % 360;
        const idx = order.findIndex((phi) => Math.abs(wrap180(phi - curPhi)) < 1);
        const nextPhi = order[(idx + 1) % order.length] ?? 0;
        const delta = ((nextPhi - curPhi + 360) % 360) || 360;
        tween.current = { from: rot.current, to: cur - delta, start: now, dur: TURN_MS };
      }
      paint();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [paint]);

  // ── Input ───────────────────────────────────────────────────────────────
  const goTo = useCallback((i: number) => {
    const p = PIECES[i];
    if (!p) return;
    lastInteract.current = performance.now();
    setTouched(true);
    vel.current = 0;
    const from = rot.current;
    const to = from - wrap180(p.spot.phi + from);
    tween.current = { from, to, start: performance.now(), dur: reduced.current ? 1 : 900 };
  }, []);

  const step = useCallback((dir: 1 | -1) => {
    // the next piece in turning order
    const order = PIECES.map((p, i) => ({ i, phi: p.spot.phi })).sort((a, b) => a.phi - b.phi);
    const pos = order.findIndex((o) => o.i === active);
    const next = order[(pos - dir + order.length) % order.length];
    if (next) goTo(next.i);
  }, [active, goTo]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), locked: e.pointerType === "mouse" ? true : null };
    tween.current = null;
    vel.current = 0;
    if (e.pointerType === "mouse") (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (d.locked === null) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      d.locked = Math.abs(dx) > Math.abs(dy);
      if (!d.locked) { drag.current = null; return; }
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    const now = performance.now();
    const deg = (dx / geo.current.R) * (180 / Math.PI);
    rot.current += deg;
    const dt = Math.max(1, now - d.t);
    vel.current = vel.current * 0.6 + (deg / dt) * 0.4;
    d.x = e.clientX;
    d.y = e.clientY;
    d.t = now;
    lastInteract.current = now;
    if (!touched) setTouched(true);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    // no coasting after a flick when the reader asked for reduced motion
    if (reduced.current || performance.now() - d.t > 80) vel.current = 0;
    vel.current = Math.max(-1.2, Math.min(1.2, vel.current));
    if (Math.abs(vel.current) <= 0.004) {
      const from = rot.current;
      let to = from;
      let bestD = Infinity;
      for (const p of PIECES) {
        const t = from - wrap180(p.spot.phi + from);
        if (Math.abs(t - from) < bestD) { bestD = Math.abs(t - from); to = t; }
      }
      tween.current = { from, to, start: performance.now(), dur: reduced.current ? 1 : 600 };
    }
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  };

  const current = PIECES[active] ?? PIECES[0]!;
  const g = size;
  const calm = useReducedMotion();

  return (
    <div className="relative flex h-full flex-col">
      <div
        ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Work table with four costumes and four knick-knacks. Use the left and right arrow keys to turn it."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative min-h-0 flex-1 cursor-grab select-none rounded-lg [touch-action:pan-y] active:cursor-grabbing"
      >
        {g && (
          <>
            {/* slab edge: dark band with moving bark strokes */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
              <defs>
                <linearGradient id="wb-edge" x1="0" x2="1">
                  <stop offset="0" stopColor="#2a2119" />
                  <stop offset="0.55" stopColor="#3b2d21" />
                  <stop offset="0.85" stopColor="#5a3a22" />
                  <stop offset="1" stopColor="#1a130e" />
                </linearGradient>
                <radialGradient id="wb-floor">
                  <stop offset="0" stopColor="#000" stopOpacity="0.7" />
                  <stop offset="1" stopColor="#000" stopOpacity="0" />
                </radialGradient>
              </defs>
              <ellipse cx={g.cx} cy={g.cy + g.thick + g.R * K * 0.5} rx={g.R * 1.25} ry={g.R * K * 1.1} fill="url(#wb-floor)" />
              <path
                d={`M${g.cx - g.R} ${g.cy} A${g.R} ${g.R * K} 0 0 0 ${g.cx + g.R} ${g.cy} L${g.cx + g.R} ${g.cy + g.thick} A${g.R} ${g.R * K} 0 0 1 ${g.cx - g.R} ${g.cy + g.thick} Z`}
                fill="url(#wb-edge)"
              />
              <path ref={barkRef} stroke="#c9a77c" strokeOpacity="0.38" strokeWidth="1.3" fill="none" />
              <path
                d={`M${g.cx - g.R} ${g.cy + g.thick} A${g.R} ${g.R * K} 0 0 0 ${g.cx + g.R} ${g.cy + g.thick}`}
                stroke="#000"
                strokeOpacity="0.6"
                strokeWidth="3"
                fill="none"
              />
            </svg>

            {/* table top: drawn from above, squashed and turned */}
            <div
              className={cn("pointer-events-none absolute", !reduced.current && "animate-table-in")}
              style={{ left: g.cx - g.R, top: g.cy - g.R, width: g.R * 2, height: g.R * 2 }}
            >
              <div ref={discRef} className="absolute left-1/2 top-1/2 h-full w-full will-change-transform" style={{ transform: `translate(-50%, -50%) scaleY(${K})` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={artUrl("/art/scene/table-top.svg")} alt="" className="h-full w-full" draggable={false} decoding="async" fetchPriority="high" />
              </div>
            </div>
            {/* fixed light over the turning top: moonlight from the back-left, candle warmth from the right */}
            <div
              className="pointer-events-none absolute rounded-[50%]"
              style={{
                left: g.cx - g.R,
                top: g.cy - g.R * K,
                width: g.R * 2,
                height: g.R * K * 2,
                background:
                  "radial-gradient(ellipse 60% 70% at 30% 20%, rgba(255,240,210,0.16), transparent 70%), radial-gradient(ellipse 50% 80% at 100% 60%, rgba(255,140,60,0.16), transparent 70%), radial-gradient(ellipse 90% 70% at 50% 110%, rgba(0,0,0,0.5), transparent 70%)",
              }}
            />

            {PIECES.map((p, i) => (
              <div key={p.id} ref={(el) => { shadowRefs.current[i] = el; }} className="pointer-events-none absolute left-0 top-0" aria-hidden="true">
                <div className={cn("h-full w-full rounded-[50%] bg-black/60 blur-[6px]", !reduced.current && "animate-shadow-in")} style={{ animationDelay: `${300 + i * 170}ms` }} />
              </div>
            ))}

            {PIECES.map((p, i) => (
              <div
                key={p.id}
                ref={(el) => { figRefs.current[i] = el; }}
                className="absolute left-0 top-0 will-change-transform"
                style={{ width: g.fig * p.height * p.aspect, height: g.fig * p.height, transformOrigin: `50% ${(p.baseY * 100).toFixed(1)}%` }}
              >
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`${p.name}${i === active ? " (in front)" : ", bring to front"}`}
                  className={cn("group relative block h-full w-full cursor-pointer outline-none", !reduced.current && "animate-drop-in")}
                  style={{ animationDelay: `${300 + i * 170}ms` }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.src}
                    alt=""
                    draggable={false}
                    decoding="async"
                    className="h-full w-full drop-shadow-[0_18px_24px_rgba(0,0,0,0.55)] transition-[filter] duration-300 group-hover:brightness-110 group-focus-visible:brightness-125"
                  />
                  {!reduced.current && (
                    <span className="pointer-events-none absolute bottom-[3%] left-1/2 h-[10%] w-[90%] -translate-x-1/2 animate-dust" style={{ animationDelay: `${300 + i * 170 + 560}ms` }} aria-hidden="true">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={artUrl("/art/scene/dust.svg")} alt="" className="h-full w-full" />
                    </span>
                  )}
                </button>
              </div>
            ))}
          </>
        )}

        {/* hint */}
        <div
          className={cn(
            "pointer-events-none absolute bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap text-caption text-ink-body transition-opacity duration-200",
            touched || !landed ? "opacity-0" : "opacity-100",
          )}
          aria-hidden="true"
        >
          <svg width="30" height="10" viewBox="0 0 34 10"><path d="M1 5c6-5 26-5 32 0M28 1l5 4-5 4M6 1 1 5l5 4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
          Drag to turn
        </div>
      </div>

      {/* caption for the piece in front: kind, name, one line, and the arrows */}
      <div className={cn("relative z-[3000] mt-3 flex items-end justify-between gap-6", captionClassName)}>
        <div className="min-h-[104px] max-w-md" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={current.id}
              initial={calm ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={calm ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0 }}
              transition={{ duration: calm ? 0 : 0.15 }}
            >
              <Label>{KIND_LABEL[current.kind].title}</Label>
              <h2 className="mt-0.5 font-display text-h3-sm text-ink lg:text-h3">{current.name}</h2>
              <p className="mt-1 text-small text-ink-body">{current.tagline}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="icon" onClick={() => step(-1)} aria-label="Turn to the previous piece">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button variant="icon" onClick={() => step(1)} aria-label="Turn to the next piece">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
