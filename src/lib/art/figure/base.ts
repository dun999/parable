import { ellipseD, polyD, polyline, rings } from "@/lib/art/core/engrave";
import { NIGHT, PAPER, inkOf } from "@/lib/art/core/ink";
import { type Pt, clamp } from "@/lib/art/core/math";
import type { Pen } from "@/lib/art/core/pen";
import { A } from "./anchors";

const LID = inkOf("#9a8f7c");

/** Miniature base: an old jam-jar lid, ridged rim, a little rust. */
export function drawBase(pen: Pen): void {
  const c = A.baseC;
  const rx = A.baseRx;
  const ry = A.baseRy;
  const h = 15;
  // contact shadow on the table
  pen.fill(ellipseD([c[0] + 10, c[1] + h + 6], rx * 1.12, ry * 1.1), NIGHT, 0.75);
  // side band with vertical knurling
  const side: Pt[] = [];
  const N = 60;
  for (let i = 0; i <= N; i++) {
    const a = Math.PI * (i / N);
    side.push([c[0] + Math.cos(a) * rx, c[1] + Math.sin(a) * ry]);
  }
  for (let i = N; i >= 0; i--) {
    const a = Math.PI * (i / N);
    side.push([c[0] + Math.cos(a) * rx, c[1] + h + Math.sin(a) * ry]);
  }
  pen.fill(polyD(side), LID.deep);
  const kn = [] as string[];
  for (let i = 1; i < 72; i++) {
    const a = Math.PI * (i / 72);
    const x = c[0] + Math.cos(a) * rx;
    const y = c[1] + Math.sin(a) * ry;
    const lit = clamp(0.25 + Math.cos(a) * -0.5 + 0.3);
    if (i % 2 === 0) kn.push(polyline([[x, y + 1], [x, y + h - 1]]));
    void lit;
  }
  pen.line(kn.join(""), LID.line, 0.9, 0.55);
  // warm rim light on the right
  pen.line(polyline(Array.from({ length: 20 }, (_, i) => {
    const a = (i / 19) * 0.9;
    return [c[0] + Math.cos(a) * rx, c[1] + h * 0.5 + Math.sin(a) * ry] as Pt;
  })), "#ff9a4a", 1.4, 0.55);
  // top face with concentric pressed rings
  const top = ellipseD(c, rx, ry);
  pen.engrave(top, LID, [
    {
      field: rings(c, 6, rx, 6 * (ry / rx), ry),
      tone: (x, y) => {
        const dx = (x - c[0]) / rx;
        const dy = (y - c[1]) / ry;
        const r = Math.hypot(dx, dy);
        const ridge = r > 0.86 && r < 0.93 ? 0.95 : r > 0.62 && r < 0.66 ? 0.75 : 0;
        return clamp(Math.max(ridge * 0.8, 0.3 - dx * 0.26 - dy * 0.2 + pen.noise(x * 0.04, y * 0.12) * 0.15));
      },
      spacing: 3.2,
      width: 1.3,
    },
  ], { outline: 1.1, outlineColor: LID.hi, outlineOpacity: 0.7 });
  // rust freckles
  pen.dots([c[0] - rx, c[1] - ry, c[0] + rx, c[1] + ry], 260, (x, y) => {
    const dx = (x - c[0]) / rx;
    const dy = (y - c[1]) / ry;
    if (dx * dx + dy * dy > 0.95) return 0;
    return clamp(pen.noise(x * 0.05 + 9, y * 0.09) * 1.8 - 0.35);
  }, "#8a4a26", 1.3, 0.7);
  // a single glint on the pressed rim
  pen.line(polyline([[c[0] - rx * 0.62, c[1] - ry * 0.74], [c[0] - rx * 0.3, c[1] - ry * 0.95]]), PAPER, 1.4, 0.6);
}
