/**
 * Footer scene: a moonlit pumpkin patch. A scarecrow (drawn from the real costume parts)
 * keeps watch over gravestones for things nobody misses.
 */
import { ellipseD, linear, polyD, polyline, smoothD } from "@/lib/art/core/engrave";
import { NIGHT, inkOf, slotInk } from "@/lib/art/core/ink";
import { type Pt, clamp, smoothstep } from "@/lib/art/core/math";
import { Pen } from "@/lib/art/core/pen";
import { Sheet } from "@/lib/art/core/svg";
import { PART_BY_ID } from "@/lib/costume/catalog";
import { PART_DRAW } from "@/lib/art/parts";
import { BARK, HILL, LEAF, WOOD, bat, cloud, grass, gravestone, hill, house, moon, pumpkin, tree, vine } from "./kit";

export const FOOTER_W = 1920;
export const FOOTER_H = 820;

export function renderFooterScene(): string {
  const s = new Sheet("ftr");
  const pen = new Pen(s, "footer");

  pen.dots([0, 0, FOOTER_W, 520], 2600, (x, y) => clamp(0.22 * (1 - y / 560) * smoothstep(120, 380, Math.hypot(x - 1380, y - 360))), "#e8dcc0", 1.3, 0.55);
  pen.dots([0, 0, FOOTER_W, 420], 80, () => 1, "#fff6dc", 2.1, 0.7);

  moon(pen, [1380, 360], 104);
  cloud(pen, [1290, 420], 420, 40, HILL, 0.85);
  cloud(pen, [560, 300], 380, 32, HILL, 0.35);

  // a witch on her broom, crossing the moon
  witchSilhouette(pen, [1420, 318], 0.9);
  for (const [p, sz, f] of [[[1210, 250], 18, 0.2], [[1250, 226], 12, 0.8], [[1560, 290], 16, 0.5], [[820, 210], 14, 0.4]] as [Pt, number, number][]) bat(pen, p, sz, f);

  // far ridge with the house. The ridge keeps its natural slope; the house stands at the
  // lowest ground under its walls (they span -38k..34k), so no corner ever hangs in the air
  // and the uphill side reads as the slope rising behind it.
  const far = inkOf("#58627f");
  const houseX = 1490, houseK = 1.25;
  const farRidge = (x: number) => 540 - Math.sin(x * 0.0032 + 0.6) * 50 - Math.sin(x * 0.009) * 14;
  const lot: [number, number] = [houseX - 38 * houseK, houseX + 34 * houseK];
  let footY = -Infinity;
  for (let x = lot[0]; x <= lot[1]; x += 2) footY = Math.max(footY, farRidge(x));
  footY += 3; // a little into the ground, so the base line sits below the ridge line
  hill(pen, farRidge, 0, FOOTER_W, FOOTER_H, far, (x, y) => clamp(0.3 - (y - 500) / 700 + (Math.abs(x - 1380) < 400 ? 0.12 : 0)), 3.6);
  // contact shadow under the walls, then the house, then grass over its foot
  pen.fill(ellipseD([houseX - 2 * houseK, footY + 1], 52 * houseK, 7 * houseK), NIGHT, 0.55);
  house(pen, [houseX, footY], houseK);
  grass(pen, [lot[0] - 14, footY - 3, lot[1] + 14, footY + 5], 46, inkOf("#5d6a58"), 9);
  tree(pen, [1640, farRidge(1640) + 2], 170, inkOf("#4a4a5c"), 0.25, 6);

  // middle hill with the big old tree
  const mid = inkOf("#4b5670");
  hill(pen, (x) => 640 - Math.sin(x * 0.0026 + 2.2) * 44 - Math.sin(x * 0.011 + 1) * 10, 0, FOOTER_W, FOOTER_H, mid, (x, y) => clamp(0.38 - (y - 600) / 380 - Math.abs(x - 1300) / 5200), 3.4);
  tree(pen, [250, 640], 330, BARK, -0.12, 7);

  // a crooked picket fence along the hill
  fence(pen, 700, 1340, (x) => 652 - Math.sin(x * 0.0026 + 2.2) * 44 + 10);

  // gravestones for things nobody misses
  gravestone(pen, [430, 712], 74, 104, ["HERE LIES", "single-use plastic"], -4);
  gravestone(pen, [560, 724], 64, 88, ["R.I.P.", "fast fashion"], 5);
  gravestone(pen, [670, 736], 56, 72, ["BUBBLE WRAP", "popped"], -2);

  // the scarecrow on its post, drawn from the real costume parts
  scarecrowOnPost(pen, [1110, 590], 0.5);

  // pumpkin patch
  const ground = inkOf("#3a4a3a");
  hill(pen, (x) => 720 - Math.sin(x * 0.004 + 0.4) * 22, 0, FOOTER_W, FOOTER_H, ground, (x, y) => clamp(0.3 - (y - 700) / 260 + pen.noise(x * 0.01, y * 0.02) * 0.1), 3.2);
  vine(pen, [[760, 760], [840, 742], [930, 760], [1010, 748], [1100, 770], [1190, 752], [1290, 772], [1380, 760]], { leaves: 9 });
  vine(pen, [[900, 800], [980, 786], [1060, 806], [1150, 792]], { leaves: 4 });
  pumpkin(pen, [1250, 752], 40, 30);
  pumpkin(pen, [820, 770], 34, 26);
  pumpkin(pen, [1380, 784], 30, 22);
  pumpkin(pen, [1010, 756], 66, 50, { carved: true });
  pumpkin(pen, [1130, 790], 46, 34);
  pumpkin(pen, [700, 800], 26, 20);
  grass(pen, [0, 720, FOOTER_W, FOOTER_H], 620, LEAF, 22);
  pen.fill(polyD([[0, 800], [FOOTER_W, 800], [FOOTER_W, FOOTER_H], [0, FOOTER_H]]), NIGHT, 0.5);
  return s.render([0, 0, FOOTER_W, FOOTER_H], { preserve: "xMidYMax slice", title: "A pumpkin patch at night" });
}

function fence(pen: Pen, x0: number, x1: number, ground: (x: number) => number): void {
  const rail = (x: number, k: number) => ground(x) - 26 - k * 22 + Math.sin(x * 0.01) * 3;
  for (const k of [0, 1]) {
    const pts: Pt[] = [];
    for (let x = x0; x <= x1; x += 20) pts.push([x, rail(x, k)]);
    const top = pts.map(([x, y]) => [x, y - 3] as Pt);
    const bot = pts.map(([x, y]) => [x, y + 3] as Pt).reverse();
    pen.engrave(polyD([...top, ...bot]), WOOD, [{ field: linear([x0, rail(x0, k) - 10, x1, rail(x0, k) + 10], 0), tone: () => 0.45, width: 1.1, spacing: 2 }], { fill: WOOD.deep, outline: 0.6 });
  }
  let x = x0;
  let i = 0;
  while (x < x1) {
    const lean = Math.sin(i * 1.7) * 4 + (i === 7 ? 12 : 0);
    const h = 58 + Math.sin(i * 2.3) * 6;
    const g = ground(x);
    const w = 11;
    if (i !== 11) {
      const picket: Pt[] = [[x, g], [x + lean, g - h], [x + w / 2 + lean, g - h - 9], [x + w + lean, g - h], [x + w, g]];
      pen.engrave(polyD(picket), WOOD, [
        { field: linear([x - 2, g - h - 10, x + w + lean + 2, g], 88), tone: (px) => clamp(0.62 - (px - x) / 30), width: 1.4, spacing: 2.6, breaks: 0.3 },
      ], { fill: WOOD.deep, outline: 0.7 });
      pen.fill(ellipseD([x + w / 2 + lean * 0.6, g - h * 0.5], 1.4, 1.4), NIGHT);
    }
    x += 22 + Math.sin(i) * 2;
    i++;
  }
  // a crow on the fence
  const cx = 1180, cy = ground(1180) - 74;
  pen.fill(smoothD([[cx - 14, cy + 6], [cx - 4, cy - 8], [cx + 10, cy - 10], [cx + 16, cy - 16], [cx + 22, cy - 14], [cx + 18, cy - 8], [cx + 14, cy + 4], [cx + 4, cy + 10], [cx - 22, cy + 14]], true), "#121119");
  pen.fill(polyD([[cx + 22, cy - 14], [cx + 30, cy - 12], [cx + 22, cy - 11]]), "#3a3530");
  pen.fill(ellipseD([cx + 17, cy - 13], 1.2, 1.2), "#ffc670");
  pen.line(polyline([[cx - 2, cy - 4], [cx + 10, cy - 6]]), "#7f8aa6", 0.8, 0.5);
}

function scarecrowOnPost(pen: Pen, at: Pt, k: number): void {
  // the post and cross-beam
  const post: Pt[] = [[at[0] - 5, at[1] - 120], [at[0] + 5, at[1] - 120], [at[0] + 6, at[1] + 140], [at[0] - 6, at[1] + 140]];
  pen.engrave(polyD(post), WOOD, [{ field: linear([at[0] - 6, at[1] - 120, at[0] + 6, at[1] + 140], 90), tone: (x) => clamp(0.6 - (x - at[0]) / 20), width: 1.6, spacing: 2.4 }], { fill: WOOD.deep, outline: 0.7 });
  pen.engrave(polyD([[at[0] - 90, at[1] - 52], [at[0] + 90, at[1] - 56], [at[0] + 90, at[1] - 46], [at[0] - 90, at[1] - 42]]), WOOD, [{ field: linear([at[0] - 90, at[1] - 56, at[0] + 90, at[1] - 42], 0), tone: () => 0.5, width: 1.4, spacing: 2.4 }], { fill: WOOD.deep, outline: 0.7 });
  // the costume parts, scaled into place (figure canvas: shoulders at y≈242)
  const tx = at[0] - 200 * k;
  const ty = at[1] - 50 - 242 * k;
  pen.s.begin({ transform: `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${k})` });
  for (const id of ["scarecrow-flannel", "scarecrow-sleeves", "scarecrow-sack"]) {
    const def = PART_BY_ID[id];
    const draw = PART_DRAW[id];
    if (!def || !draw) continue;
    const p = new Pen(pen.s, `footer-${id}`);
    draw({ pen: p, main: slotInk("__f", "main", def.defaults.main), trim: slotInk("__f", "trim", def.defaults.trim) });
  }
  pen.s.end();
  // straw spilling out of the empty trouser line
  const sh = inkOf("#d2b45e");
  pen.strands(sh.line, (add2) => {
    for (let i = 0; i < 22; i++) {
      const x = at[0] + (pen.rand() - 0.5) * 50;
      add2([x, at[1] + 40], [x + (pen.rand() - 0.5) * 10, at[1] + 54], [x + (pen.rand() - 0.5) * 22, at[1] + 66 + pen.rand() * 10], 1.2);
    }
  });
}

function witchSilhouette(pen: Pen, c: Pt, k: number): void {
  const P = (x: number, y: number): Pt => [c[0] + x * k, c[1] + y * k];
  const ink = "#121119";
  // broom
  pen.line(polyline([P(-80, 14), P(70, -4)]), ink, 3.2 * k);
  pen.fill(polyD([P(-80, 14), P(-118, 2), P(-124, 18), P(-118, 34), P(-80, 20)]), ink);
  // body, cape flowing back
  pen.fill(smoothD([P(-10, 6), P(-6, -26), P(6, -40), P(18, -32), P(16, 4), P(-30, 12), P(-58, 4), P(-36, -6)], true), ink);
  // hat
  pen.fill(polyD([P(-6, -40), P(30, -42), P(10, -46), P(-12, -76), P(0, -46)]), ink);
  pen.fill(ellipseD(P(8, -42), 20 * k, 3.4 * k), ink);
  // arms on the broom
  pen.line(polyline([P(10, -20), P(36, 0)]), ink, 3 * k);
}
