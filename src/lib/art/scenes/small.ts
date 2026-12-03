/** Small decorative pieces: the dust puff a miniature kicks up when it lands. */
import { ellipseD } from "@/lib/art/core/engrave";
import { clamp } from "@/lib/art/core/math";
import { Pen } from "@/lib/art/core/pen";
import { Sheet } from "@/lib/art/core/svg";

export function renderDust(): string {
  const s = new Sheet("dst");
  const pen = new Pen(s, "dust");
  const c: [number, number] = [200, 40];
  pen.dots([0, 0, 400, 80], 900, (x, y) => {
    const d = Math.hypot((x - c[0]) / 190, (y - c[1]) / 34);
    return clamp((1 - Math.abs(d - 0.72) * 3.2) * 0.9);
  }, "#d9cbb0", 2, 0.8);
  pen.dots([0, 0, 400, 80], 300, (x, y) => {
    const d = Math.hypot((x - c[0]) / 150, (y - c[1]) / 26);
    return clamp((1 - Math.abs(d - 0.9) * 4) * 0.7);
  }, "#efe3c8", 1.3, 0.9);
  pen.fill(ellipseD(c, 120, 16), "#d9cbb0", 0.06);
  return s.render([0, 0, 400, 80]);
}
