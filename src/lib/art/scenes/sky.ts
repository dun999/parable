/** The hero's night sky: moon, engraved clouds, stars, distant hills. Transparent background. */
import { polyD } from "../core/engrave";
import { NIGHT, inkOf } from "../core/ink";
import { type Pt, clamp, smoothstep } from "../core/math";
import { Pen } from "../core/pen";
import { Sheet } from "../core/svg";
import { HILL, bat, cloud, hill, house, moon, tree } from "./kit";

export const SKY_W = 1600;
export const SKY_H = 900;

export function renderHeroSky(): string {
  const s = new Sheet("sky");
  const pen = new Pen(s, "hero-sky");

  // stars: fewer near the moon and the headline
  pen.dots([0, 0, SKY_W, 620], 2200, (x, y) => {
    const dm = Math.hypot(x - 1230, y - 230);
    return clamp(0.25 * smoothstep(160, 420, dm) * (1 - y / 700) + (pen.noise(x * 0.01, y * 0.01) > 0.4 ? 0.1 : 0));
  }, "#e8dcc0", 1.3, 0.55);
  pen.dots([0, 0, SKY_W, 500], 90, () => 1, "#fff6dc", 2.2, 0.75);

  moon(pen, [1230, 230], 118);
  cloud(pen, [1150, 318], 460, 52, HILL, 0.95);
  cloud(pen, [1420, 196], 240, 30, HILL, 0.7);
  cloud(pen, [860, 150], 340, 34, HILL, 0.5);
  cloud(pen, [380, 420], 420, 40, HILL, 0.32);

  for (const [p, sz, f] of [[[1080, 140], 22, 0.2], [[1120, 112], 14, 0.8], [[1350, 360], 18, 0.5], [[1012, 196], 10, 0.9]] as [Pt, number, number][]) {
    bat(pen, p, sz, f);
  }

  // far hills
  const far = inkOf("#5d6886");
  hill(pen, (x) => 690 - Math.sin(x * 0.004 + 1) * 40 - Math.sin(x * 0.011) * 16, 0, SKY_W, SKY_H, far, (x, y) => clamp(0.32 - (y - 650) / 600 + (x > 900 ? 0.12 : 0)), 3.6);
  // a crooked house on the far ridge with one lit window
  house(pen, [1372, 676], 1);
  tree(pen, [1240, 676], 150, inkOf("#4a4a5c"), 0.15, 6);
  tree(pen, [300, 704], 120, inkOf("#4a4a5c"), -0.2, 5);
  // near hills
  const near = inkOf("#47506a");
  hill(pen, (x) => 780 - Math.sin(x * 0.003 + 2.4) * 46 - Math.sin(x * 0.009 + 1) * 14, 0, SKY_W, SKY_H, near, (x, y) => clamp(0.4 - (y - 740) / 300 - Math.abs(x - 1200) / 4000), 3.4);
  pen.fill(polyD([[0, 860], [SKY_W, 860], [SKY_W, SKY_H], [0, SKY_H]]), NIGHT, 0.6);
  return s.render([0, 0, SKY_W, SKY_H], { preserve: "xMidYMax slice" });
}
