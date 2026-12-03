"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PRESETS, type CostumeId } from "@/lib/costume/catalog";
import { cn } from "@/lib/utils";

/** Where each miniature was set down on the table: radius (0–1) and angle (deg, 0 = front). */
const SPOTS: Record<CostumeId, { r: number; phi: number; size: number }> = {
  boxbot: { r: 0.56, phi: 0, size: 1 },
  knight: { r: 0.63, phi: 104, size: 1.05 },
  witch: { r: 0.44, phi: 214, size: 1.02 },
  scarecrow: { r: 0.6, phi: 279, size: 0.98 },
};

/** Figure SVG geometry: base center sits at (200, 706) on a 400×760 canvas. */
const FIG_ASPECT = 400 / 760;
const FIG_BASE_Y = 706 / 760;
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

export function Workbench() {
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
    PRESETS.forEach((p, i) => {
      const spot = SPOTS[p.id];
      const a = ((spot.phi + r) * Math.PI) / 180;
      const z = Math.cos(a); // 1 = front, -1 = back
      const X = g.cx + g.R * spot.r * Math.sin(a);
      const Y = g.cy + g.R * K * spot.r * z;
      const depth = spot.r * z;
      const s = spot.size * (0.84 + 0.2 * (depth + 1) / 2);
      const fh = g.fig;
      const fw = fh * FIG_ASPECT;
      const el = figRefs.current[i];
      if (el) {
        el.style.transform = `translate3d(${(X - fw / 2).toFixed(1)}px, ${(Y - fh * FIG_BASE_Y).toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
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
      for (const p of PRESETS) {
        const target = from - wrap180(SPOTS[p.id].phi + from);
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
        // present the next costume: turn so the next one along comes to the front
        const cur = snapTarget(rot.current);
        const order = PRESETS.map((p) => SPOTS[p.id].phi).sort((a, b) => a - b);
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
    const p = PRESETS[i];
    if (!p) return;
    lastInteract.current = performance.now();
    setTouched(true);
    vel.current = 0;
    const from = rot.current;
    const to = from - wrap180(SPOTS[p.id].phi + from);
    tween.current = { from, to, start: performance.now(), dur: reduced.current ? 1 : 900 };
  }, []);

  const step = useCallback((dir: 1 | -1) => {
    // the next costume in turning order
    const order = PRESETS.map((p, i) => ({ i, phi: SPOTS[p.id].phi })).sort((a, b) => a.phi - b.phi);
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
    if (performance.now() - d.t > 80) vel.current = 0;
    vel.current = Math.max(-1.2, Math.min(1.2, vel.current));
    if (Math.abs(vel.current) <= 0.004) {
      const from = rot.current;
      let to = from;
      let bestD = Infinity;
      for (const p of PRESETS) {
        const t = from - wrap180(SPOTS[p.id].phi + from);
        if (Math.abs(t - from) < bestD) { bestD = Math.abs(t - from); to = t; }
      }
      tween.current = { from, to, start: performance.now(), dur: 600 };
    }
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  };

  const current = PRESETS[active] ?? PRESETS[0]!;
  const g = size;

  return (
    <div className="relative flex h-full flex-col">
      <div
        ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Work table with four costume miniatures. Use the left and right arrow keys to turn it."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative min-h-0 flex-1 cursor-grab select-none outline-none [touch-action:pan-y] active:cursor-grabbing focus-visible:ring-1 focus-visible:ring-ember/40 rounded-[40px]"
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
                <img src="/art/scene/table-top.svg" alt="" className="h-full w-full" draggable={false} decoding="async" fetchPriority="high" />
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

            {PRESETS.map((p, i) => (
              <div key={p.id} ref={(el) => { shadowRefs.current[i] = el; }} className="pointer-events-none absolute left-0 top-0" aria-hidden="true">
                <div className={cn("h-full w-full rounded-[50%] bg-black/60 blur-[6px]", !reduced.current && "animate-shadow-in")} style={{ animationDelay: `${300 + i * 170}ms` }} />
              </div>
            ))}

            {PRESETS.map((p, i) => (
              <div
                key={p.id}
                ref={(el) => { figRefs.current[i] = el; }}
                className="absolute left-0 top-0 origin-[50%_92.9%] will-change-transform"
                style={{ width: g.fig * FIG_ASPECT, height: g.fig }}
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
                    src={`/art/figure/${p.id}.svg`}
                    alt=""
                    draggable={false}
                    decoding="async"
                    className="h-full w-full drop-shadow-[0_18px_24px_rgba(0,0,0,0.55)] transition-[filter] duration-300 group-hover:brightness-110 group-focus-visible:brightness-125"
                  />
                  {!reduced.current && (
                    <span className="pointer-events-none absolute bottom-[3%] left-1/2 h-[10%] w-[90%] -translate-x-1/2 animate-dust" style={{ animationDelay: `${300 + i * 170 + 560}ms` }} aria-hidden="true">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/art/scene/dust.svg" alt="" className="h-full w-full" />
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
            "pointer-events-none absolute bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.28em] text-bone-faint transition-opacity duration-700",
            touched || !landed ? "opacity-0" : "opacity-100",
          )}
          aria-hidden="true"
        >
          <svg width="34" height="10" viewBox="0 0 34 10" className="text-ember/70"><path d="M1 5c6-5 26-5 32 0M28 1l5 4-5 4M6 1 1 5l5 4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
          Drag to turn the table
        </div>
      </div>

      {/* caption for the costume in front */}
      <div className="relative z-[3000] mt-2 flex items-end justify-between gap-6 px-1">
        <div className="min-h-[124px] max-w-md" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-ember">
                No. {String(active + 1).padStart(2, "0")} · {current.hours} h build
              </p>
              <h2 className="mt-2 font-display text-3xl leading-none text-bone md:text-[2.4rem]">{current.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-bone-muted">{current.tagline}</p>
              <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-bone-faint">{current.materials}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-4">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => step(-1)} className="grid h-10 w-10 place-items-center rounded-full bg-bone/[0.06] text-bone-soft transition hover:bg-bone/[0.12] hover:text-bone" aria-label="Turn to the previous costume">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => step(1)} className="grid h-10 w-10 place-items-center rounded-full bg-bone/[0.06] text-bone-soft transition hover:bg-bone/[0.12] hover:text-bone" aria-label="Turn to the next costume">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <Link
            href={`/design?remix=${current.id}`}
            className="group inline-flex items-center gap-2 text-sm text-bone-soft transition-colors hover:text-ember"
          >
            <span className="relative">
              Remix this one
              <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-ember transition-transform duration-300 group-hover:scale-x-100" />
            </span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
