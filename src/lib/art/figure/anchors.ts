import type { Pt } from "@/lib/art/core/math";
import type { Ink } from "@/lib/art/core/ink";
import type { Pen } from "@/lib/art/core/pen";

/** Every costume part is drawn on this canvas against these anchors. */
export const FIG_W = 400;
export const FIG_H = 760;

export const A = {
  headC: [200, 150] as Pt,
  neckY: 214,
  shoulderY: 240,
  shL: [138, 242] as Pt,
  shR: [262, 242] as Pt,
  chestY: 292,
  waistY: 392,
  hipY: 412,
  handL: [112, 448] as Pt,
  handR: [288, 448] as Pt,
  kneeY: 548,
  ankleY: 652,
  footY: 678,
  baseC: [200, 706] as Pt,
  baseRx: 122,
  baseRy: 33,
} as const;

export interface PartCtx {
  pen: Pen;
  main: Ink;
  trim: Ink;
}

export type PartDraw = (c: PartCtx) => void;

/** Affine transform that maps local text space onto a skewed face. */
export function faceMatrix(o: Pt, uEnd: Pt, vEnd: Pt): string {
  const ux = uEnd[0] - o[0];
  const uy = uEnd[1] - o[1];
  const vx = vEnd[0] - o[0];
  const vy = vEnd[1] - o[1];
  const ul = Math.hypot(ux, uy) || 1;
  const vl = Math.hypot(vx, vy) || 1;
  const f = (n: number) => Math.round(n * 1000) / 1000;
  return `matrix(${f(ux / ul)} ${f(uy / ul)} ${f(vx / vl)} ${f(vy / vl)} ${f(o[0])} ${f(o[1])})`;
}
