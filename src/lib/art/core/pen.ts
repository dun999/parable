import { type Field, type Tone, hatch, stipple, strand } from "./engrave";
import { type Ink, EMBER, PAPER } from "./ink";
import { type Box, type Pt, type Rand, createRand, hashSeed } from "./math";
import { type Noise2, createNoise } from "./noise";
import { PathWriter, Sheet } from "./svg";

export interface Layer {
  field: Field;
  tone: Tone;
  /** Line color; defaults to the ink's line color. */
  color?: string;
  spacing?: number;
  width?: number;
  gamma?: number;
  wobble?: number;
  min?: number;
  opacity?: number;
  breaks?: number;
  step?: number;
  jitter?: number;
}

export interface EngraveOpts {
  /** Fill under the lines; defaults to ink.base. Use "none" for open hatching. */
  fill?: string;
  /** Outline stroke width (0 = none). */
  outline?: number;
  outlineColor?: string;
  outlineOpacity?: number;
}

/**
 * A pen bound to one sheet, with its own deterministic randomness. All drawing helpers
 * take the pen so a part's look is a pure function of its seed.
 */
export class Pen {
  readonly rand: Rand;
  readonly noise: Noise2;
  /** Default line spacing; parts scale everything from this. */
  spacing = 3.7;

  constructor(readonly s: Sheet, seed: string | number) {
    const n = typeof seed === "number" ? seed : hashSeed(seed);
    this.rand = createRand(n);
    this.noise = createNoise(n ^ 0x5bd1e995);
  }

  /** Fork a pen with an independent stream (stable even if earlier drawing changes). */
  fork(tag: string): Pen {
    const p = new Pen(this.s, hashSeed(this.s.id + tag));
    p.spacing = this.spacing;
    return p;
  }

  hatchD(l: Layer): string {
    return hatch({
      field: l.field,
      tone: l.tone,
      spacing: l.spacing ?? this.spacing,
      width: l.width,
      gamma: l.gamma,
      wobble: l.wobble,
      min: l.min,
      breaks: l.breaks,
      step: l.step,
      jitter: l.jitter,
      rand: this.rand,
      noise: this.noise,
    });
  }

  /** Fill a shape and engrave hatch layers inside it. Returns the clip id for extra detail. */
  engrave(d: string, ink: Ink, layers: Layer[], o: EngraveOpts = {}): string {
    const fill = o.fill ?? ink.base;
    if (fill !== "none") this.s.path(d, { fill });
    const clip = this.s.clip(d);
    this.s.begin({ clip });
    for (const l of layers) {
      this.s.path(this.hatchD(l), { fill: l.color ?? ink.line, opacity: l.opacity });
    }
    this.s.end();
    if (o.outline) {
      this.s.path(d, {
        stroke: o.outlineColor ?? ink.line,
        width: o.outline,
        opacity: o.outlineOpacity ?? 0.55,
        join: "round",
      });
    }
    return clip;
  }

  /** Draw extra layers inside an existing clip. */
  inClip(clip: string, fn: () => void): void {
    this.s.begin({ clip });
    fn();
    this.s.end();
  }

  /** Stroke a path. */
  line(d: string, color: string, width: number, opacity = 1, extra: { dash?: string; cap?: "round" | "butt" } = {}): void {
    this.s.path(d, { stroke: color, width, opacity, cap: extra.cap ?? "round", join: "round", dash: extra.dash });
  }

  fill(d: string, color: string, opacity = 1): void {
    this.s.path(d, { fill: color, opacity });
  }

  /** Stippled dots as round-capped zero-length strokes. */
  dots(box: Box, count: number, tone: (x: number, y: number) => number, color: string, size = 1.1, opacity = 1): void {
    this.s.path(stipple(box, count, tone, this.rand), { stroke: color, width: size, cap: "round", opacity });
  }

  /** Many tapered strands into one path. */
  strands(color: string, build: (add: (from: Pt, ctrl: Pt, to: Pt, width: number) => void) => void, opacity = 1): void {
    const w = new PathWriter();
    build((from, ctrl, to, width) => strand(w, from, ctrl, to, width));
    this.s.path(w.toString(), { fill: color, opacity });
  }

  /** Warm candle light along a form edge. */
  rim(clip: string, field: Field, tone: Tone, strength = 1): void {
    this.inClip(clip, () => {
      this.s.path(
        this.hatchD({ field, tone: (x, y, u, v) => tone(x, y, u, v) * strength, spacing: this.spacing * 0.9, width: 1.5, min: 0.25 }),
        { fill: `color-mix(in oklab,${EMBER} 78%,${PAPER})`, opacity: 0.9 },
      );
    });
  }
}
