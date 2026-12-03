/** Boxbot 3000 — a robot built from moving boxes, cereal boxes, tubes and bottle caps. */
import { ellipseD, linear, polyD, polyline, quad, quadV, tube, tubeLong } from "@/lib/art/core/engrave";
import { NIGHT, PAPER } from "@/lib/art/core/ink";
import { type Pt, add, clamp, cylinderTone, lerp, lerpPt, smoothstep } from "@/lib/art/core/math";
import { bottleCap, brad, corrugatedEdge, panelTone, rightRim, tape } from "@/lib/art/core/materials";
import { A, type PartCtx, faceMatrix } from "@/lib/art/figure/anchors";
import { ao, bilerp, tubeOutline } from "./shared";


/** Mottled cardboard tone: panel light + fibrous noise. */
function kraft(c: PartCtx, base: (x: number, y: number) => number, mottle = 0.18) {
  return (x: number, y: number) =>
    clamp(base(x, y) + c.pen.noise(x * 0.045, y * 0.045) * mottle + c.pen.noise(x * 0.3, y * 0.08) * 0.06);
}


/** An engraved 3/4-view box: front, side (right), top. Returns faces for detailing. */
function engraveBox(
  c: PartCtx,
  front: [Pt, Pt, Pt, Pt],
  side: [Pt, Pt, Pt, Pt] | null,
  top: [Pt, Pt, Pt, Pt] | null,
  o: { frontTone?: number; sideTone?: number; topTone?: number } = {},
) {
  const { pen, main } = c;
  const ft = o.frontTone ?? 0.86;
  const st = o.sideTone ?? 0.22;
  const tt = o.topTone ?? 0.8;
  const mottle = (x: number, y: number) =>
    pen.noise(x * 0.04, y * 0.04) * 0.16 + pen.noise(x * 0.22, y * 0.05) * 0.07;
  // Lines run across the face; tone falls off from the lit top-left corner.
  const fTone = (x: number, y: number, u: number, v: number) =>
    clamp((ft - u * 0.42 - v * 0.34 + mottle(x, y)) * ao(u, v));
  const frontClip = pen.engrave(polyD(front), main, [
    { field: quad(...front), tone: fTone, width: 2.7, gamma: 1.25, wobble: 0.8, breaks: 0.06 },
    // second pass only in the brightest corner, at a shallow angle (no grid)
    {
      field: warpQuad(front, 0.18),
      tone: (x, y, u, v) => clamp(fTone(x, y, u, v) - 0.62) * 2.4,
      width: 1.3,
      color: main.hi,
      spacing: pen.spacing * 1.2,
      wobble: 0.6,
    },
  ], { outline: 0.9 });
  let sideClip: string | null = null;
  if (side) {
    const sTone = (x: number, y: number, u: number, v: number) => clamp((st + mottle(x, y) * 0.6 - v * 0.08) * ao(v, u, 0.06));
    sideClip = pen.engrave(polyD(side), main, [
      { field: quadV(...side), tone: sTone, width: 1.9, wobble: 0.7, breaks: 0.08 },
    ], { outline: 0.8, outlineOpacity: 0.4 });
    const sx0 = Math.min(side[0][0], side[3][0]);
    const sx1 = Math.max(side[1][0], side[2][0]);
    pen.rim(sideClip, quadV(...side), rightRim(sx0, sx1, 0.35), 0.95);
  }
  if (top) {
    const tTone = (x: number, y: number, u: number, v: number) => clamp((tt - v * 0.2 + mottle(x, y)) * ao(u, v, 0.07));
    pen.engrave(polyD(top), main, [
      { field: quad(top[3], top[0], top[1], top[2]), tone: tTone, width: 2.4, wobble: 0.6 },
    ], { outline: 0.8 });
  }
  return { frontClip, sideClip };
}

/** A quad field whose lines are tilted by `tilt` (fraction of face height) for a crosshatch pass. */
function warpQuad(q: [Pt, Pt, Pt, Pt], tilt: number) {
  const [tl, tr, br, bl] = q;
  const f = quad(tl, tr, br, bl);
  return {
    ...f,
    lenV: f.lenV * (1 + tilt),
    map: (u: number, v: number): Pt => {
      const vv = v * (1 + tilt) - tilt * u;
      return lerpPt(lerpPt(tl, tr, u), lerpPt(bl, br, u), vv);
    },
  };
}

/** Three chasing arrows, the recycling mark, drawn as a small triangle of arrows. */
function recycleMark(c: PartCtx, center: Pt, r: number, color: string, opacity = 0.55): void {
  const { pen } = c;
  for (let k = 0; k < 3; k++) {
    const a0 = (k / 3) * Math.PI * 2 - Math.PI / 2;
    const a1 = a0 + (Math.PI * 2) / 3 - 0.45;
    const arc: Pt[] = [];
    for (let i = 0; i <= 8; i++) {
      const a = lerp(a0 + 0.25, a1, i / 8);
      arc.push([center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r]);
    }
    pen.line(polyline(arc), color, 1.4, opacity);
    const tip = arc[arc.length - 1] as Pt;
    const ta = a1 + Math.PI / 2;
    pen.fill(polyD([
      add(tip, [Math.cos(ta) * 3.6, Math.sin(ta) * 3.6]),
      add(tip, [Math.cos(a1) * 2.6, Math.sin(a1) * 2.6]),
      add(tip, [-Math.cos(a1) * 2.6, -Math.sin(a1) * 2.6]),
    ]), color, opacity);
  }
}

// ─── Head ────────────────────────────────────────────────────────────────────

export function boxbotHead(c: PartCtx): void {
  const { pen, main, trim } = c;
  const tl: Pt = [139, 98], tr: Pt = [237, 103], br: Pt = [235, 210], bl: Pt = [141, 207];
  const stl: Pt = tr, str: Pt = [267, 86], sbr: Pt = [265, 192], sbl: Pt = br;
  const ttl: Pt = [171, 81], ttr: Pt = str;

  // Antenna: striped drinking straw with a bottle cap on top, behind the head.
  const aBase: Pt = [206, 92], aTop: Pt = [218, 30];
  pen.engrave(polyD([[aBase[0] - 3, aBase[1]], [aTop[0] - 2.5, aTop[1]], [aTop[0] + 2.5, aTop[1]], [aBase[0] + 3, aBase[1]]]), trim, [
    { field: tubeLong(aBase, aTop, 3, 2.5), tone: (_x, _y, _u, v) => cylinderTone(v) * 0.9, width: 1.2, spacing: 1.8 },
  ]);
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    const p = lerpPt(aBase, aTop, t);
    pen.line(polyline([[p[0] - 3, p[1] + 1.5], [p[0] + 3, p[1] - 1.5]]), PAPER, 1.4, 0.75);
  }
  bottleCap(pen, [aTop[0], aTop[1] - 2], 9, trim, { tilt: 0.55, mark: "ring" });

  const { frontClip, sideClip } = engraveBox(c, [tl, tr, br, bl], [stl, str, sbr, sbl], [tl, ttl, ttr, tr]);

  // Folded-back top flap on the far edge.
  const flap: Pt[] = [ttl, ttr, [262, 66], [176, 62]];
  pen.engrave(polyD(flap), main, [
    { field: quadV(flap[3] as Pt, flap[2] as Pt, flap[1] as Pt, flap[0] as Pt), tone: (x, y) => 0.42 + pen.noise(x * 0.05, y * 0.05) * 0.15, width: 1.8 },
  ], { outline: 0.8 });
  corrugatedEdge(pen, [176, 62], [262, 66], 2.6, main);

  // Visor: a cut-out window, dark inside, with the corrugated cut showing.
  const v = (u: number, w: number): Pt => bilerp(tl, tr, br, bl, u, w);
  const vis: Pt[] = [v(0.14, 0.3), v(0.86, 0.31), v(0.86, 0.53), v(0.14, 0.52)];
  pen.fill(polyD(vis), NIGHT);
  // inner cardboard thickness on the top and left sides of the cut
  pen.fill(polyD([vis[0] as Pt, vis[1] as Pt, add(vis[1] as Pt, [-2, 4]), add(vis[0] as Pt, [3, 4])]), main.mid);
  corrugatedEdge(pen, add(vis[0] as Pt, [3, 4.2]), add(vis[1] as Pt, [-2, 4.2]), 2.2, main, 2.6);
  pen.fill(polyD([vis[0] as Pt, add(vis[0] as Pt, [3, 4]), add(vis[3] as Pt, [3, 0]), vis[3] as Pt]), main.deep);
  // faint ember glow deep inside the empty helmet
  pen.fill(ellipseD(v(0.5, 0.45), 30, 7), "#ff7a2a", 0.08);
  for (const eu of [0.36, 0.64]) {
    pen.fill(ellipseD(v(eu, 0.44), 7, 4), "#ff7a2a", 0.18);
    pen.fill(ellipseD(v(eu, 0.44), 2.6, 1.8), "#ffd9a0", 0.95);
  }

  // Speaker grille: punched holes, each with a lit lower lip.
  pen.inClip(frontClip, () => {
    // shadow cast by the folded flap and antenna onto the face
    pen.fill(polyD([v(0, 0), v(1, 0), v(1, 0.07), v(0, 0.12)]), NIGHT, 0.45);
    for (let r = 0; r < 3; r++) {
      for (let k = 0; k < 7; k++) {
        const p = v(0.24 + k * 0.088, 0.66 + r * 0.075);
        pen.fill(ellipseD(p, 2.3, 1.7), NIGHT);
        pen.line(polyline([[p[0] - 2, p[1] + 1.4], [p[0] + 2, p[1] + 1.4]]), main.hi, 0.7, 0.8);
      }
    }
  });

  // Ear bolts: bottle caps beside the visor.
  bottleCap(pen, v(0.07, 0.42), 6.5, trim, { mark: "star" });
  bottleCap(pen, v(0.93, 0.42), 6.5, trim, { mark: "star" });

  // Printed carton text on the side and a stamp on the front.
  if (sideClip) {
    pen.inClip(sideClip, () => {
      const sp = (u: number, w: number): Pt => bilerp(stl, str, sbr, sbl, u, w);
      const m = faceMatrix(sp(0.28, 0.12), sp(0.28, 0.95), sp(0.95, 0.12));
      pen.s.text(0, 0, "THIS SIDE UP", `font:700 7px Georgia,serif;letter-spacing:.8px;fill:${main.hi};opacity:.42`, m);
      for (const w of [0.72, 0.82]) {
        const ar = sp(0.62, w);
        pen.fill(polyD([[ar[0] - 3.5, ar[1] + 3], [ar[0], ar[1] - 3.5], [ar[0] + 3.5, ar[1] + 2]]), main.hi, 0.42);
      }
    });
  }
  pen.inClip(frontClip, () => {
    const m = faceMatrix(v(0.3, 0.94), v(0.9, 0.95), v(0.3, 1.2));
    pen.s.text(0, 0, "FRAGILE", `font:italic 700 9px Georgia,serif;letter-spacing:1.4px;fill:${trim.line};opacity:.45`, m);
    recycleMark(c, v(0.17, 0.9), 4.2, main.hi, 0.5);
  });

  // Tape: across the top front edge and down the side seam.
  tape(pen, [150, 92], [214, 103], 9);
  tape(pen, [236, 112], [238, 168], 8);

  // Open bottom: the corrugated cut edge where the head goes in.
  corrugatedEdge(pen, bl, br, 3.2, main);
  corrugatedEdge(pen, sbl, sbr, 3.2, main);
}

// ─── Torso ───────────────────────────────────────────────────────────────────

export function boxbotTorso(c: PartCtx): void {
  const { pen, main, trim } = c;
  const tl: Pt = [118, 232], tr: Pt = [262, 240], br: Pt = [258, 418], bl: Pt = [122, 412];
  const side: [Pt, Pt, Pt, Pt] = [tr, [292, 220], [288, 398], br];
  const top: [Pt, Pt, Pt, Pt] = [tl, [150, 214], [292, 220], tr];
  const { frontClip } = engraveBox(c, [tl, tr, br, bl], side, top, { frontTone: 0.72 });

  // Neck hole in the top face.
  const nc: Pt = [205, 226];
  pen.fill(ellipseD(nc, 34, 8), NIGHT);
  pen.line(ellipseD(nc, 34, 8), main.hi, 0.9, 0.7);
  corrugatedEdge(pen, [172, 229], [238, 229], 2, main, 2.4);

  const v = (u: number, w: number): Pt => bilerp(tl, tr, br, bl, u, w);

  // Control panel: a cereal-box rectangle glued on, slightly crooked.
  const p0 = v(0.12, 0.12), p1 = v(0.88, 0.1), p2 = v(0.9, 0.58), p3 = v(0.13, 0.6);
  const panel: [Pt, Pt, Pt, Pt] = [p0, p1, p2, p3];
  const panelClip = pen.engrave(polyD(panel), trim, [
    { field: quad(...panel), tone: kraft(c, panelTone([p0[0], p0[1], p2[0], p2[1]], 0.55), 0.1), width: 1.6, spacing: pen.spacing * 0.9 },
  ], { outline: 1 });
  // Cereal box print ghosted on the back of the panel.
  pen.inClip(panelClip, () => {
    const m = faceMatrix(lerpPt(p0, p3, 0.95), lerpPt(p1, p2, 0.95), lerpPt(p0, p3, 0.7));
    pen.s.text(4, -3, "CRUNCHY OAT RINGS", `font:900 13px Georgia,serif;letter-spacing:.5px;fill:${PAPER};opacity:.13`, m);
  });

  // Screen: a foil square with scanlines and a heart-beat line.
  const s0 = lerpPt(lerpPt(p0, p1, 0.08), lerpPt(p3, p2, 0.08), 0.12);
  const s1 = lerpPt(lerpPt(p0, p1, 0.52), lerpPt(p3, p2, 0.52), 0.12);
  const s2 = lerpPt(lerpPt(p0, p1, 0.52), lerpPt(p3, p2, 0.52), 0.6);
  const s3 = lerpPt(lerpPt(p0, p1, 0.08), lerpPt(p3, p2, 0.08), 0.6);
  const screen: [Pt, Pt, Pt, Pt] = [s0, s1, s2, s3];
  pen.engrave(polyD(screen), { ...trim, base: "#10141a" }, [
    { field: quad(...screen), tone: (_x, _y, _u, vv) => 0.22 + 0.15 * Math.sin(vv * 40), width: 0.9, spacing: 2.2, color: "#9fe3c2", opacity: 0.6 },
  ], { outline: 1.2, outlineColor: "#c9ccd3", outlineOpacity: 0.85 });
  const beat: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const spike = t > 0.42 && t < 0.58 ? Math.sin((t - 0.42) * Math.PI * 12.5) * 0.32 : Math.sin(t * 30) * 0.02;
    beat.push(lerpPt(lerpPt(s0, s1, t), lerpPt(s3, s2, t), 0.55 - spike));
  }
  pen.line(polyline(beat), "#b9f5d6", 1.2, 0.9);

  // Dials: bottle caps with pointer lines.
  const dials: Pt[] = [v(0.66, 0.2), v(0.79, 0.2), v(0.66, 0.36), v(0.79, 0.36)];
  dials.forEach((d, i) => {
    bottleCap(pen, d, 8.5, trim, { mark: "none" });
    const a = (i * 1.7 + 0.4) * Math.PI;
    pen.line(polyline([d, add(d, [Math.cos(a) * 5, Math.sin(a) * 4.5])]), PAPER, 1.3, 0.9);
  });
  // Toggle switches: matchsticks in punched slots.
  for (let i = 0; i < 4; i++) {
    const p = lerpPt(lerpPt(p0, p1, 0.12 + i * 0.1), lerpPt(p3, p2, 0.12 + i * 0.1), 0.82);
    pen.fill(ellipseD(p, 2.4, 3.4), NIGHT);
    const up = i % 2 === 0;
    pen.line(polyline([p, add(p, [1.5, up ? -8 : 7])]), "#d8c49a", 1.6);
    pen.fill(ellipseD(add(p, [1.5, up ? -8.5 : 7.5]), 1.8, 1.8), trim.line);
  }

  // Lower front: vent slots and a stencilled serial.
  pen.inClip(frontClip, () => {
    for (let k = 0; k < 5; k++) {
      const a = v(0.2 + k * 0.13, 0.7), b = v(0.2 + k * 0.13, 0.86);
      pen.line(polyline([a, b]), NIGHT, 4.2);
      pen.line(polyline([add(a, [2.4, 0]), add(b, [2.4, 0])]), main.hi, 0.6, 0.7);
    }
    const m = faceMatrix(v(0.16, 0.95), v(0.9, 0.955), v(0.16, 1.1));
    pen.s.text(0, 0, "BX-3000 · RECYCLED", `font:700 8px ui-monospace,monospace;letter-spacing:1.2px;fill:${main.hi};opacity:.5`, m);
  });

  // Brass fasteners holding the panel.
  [p0, p1, p2, p3].forEach((p, i) => brad(pen, lerpPt(p, v(0.5, 0.35), 0.06 + (i % 2) * 0.01)));

  tape(pen, [126, 240], [150, 300], 9);
  tape(pen, [262, 300], [264, 360], 8);
  corrugatedEdge(pen, bl, br, 3.4, main);
  corrugatedEdge(pen, br, [288, 398], 3.4, main);
}

// ─── Arms: paper-towel tubes with tape joints and clamp hands ────────────────

export function boxbotArms(c: PartCtx): void {
  for (const side of [-1, 1] as const) drawTubeArm(c, side);
}

function drawTubeArm(c: PartCtx, side: -1 | 1): void {
  const { pen, main, trim } = c;
  const sh: Pt = side < 0 ? [A.shL[0] - 8, A.shL[1] + 4] : [A.shR[0] + 8, A.shR[1] + 4];
  const hand: Pt = side < 0 ? [A.handL[0] - 6, A.handL[1] - 18] : [A.handR[0] + 6, A.handR[1] - 18];
  const elbow: Pt = lerpPt(sh, hand, 0.5);
  elbow[0] += side * 6;
  const segs: [Pt, Pt][] = [
    [sh, elbow],
    [elbow, hand],
  ];
  const r = 15;
  segs.forEach(([a, b], si) => {
    const outline = tubeOutline(a, b, r, r * 0.94);
    const t0 = a[0], t1 = b[0];
    const clip = pen.engrave(outline, main, [
      { field: tube(a, b, r, r * 0.94, 0.28), tone: (_x, _y, u) => cylinderTone(side < 0 ? u : 1 - u * 0.9) * 0.95 + pen.noise(u * 9, si) * 0.06, width: 2.1 },
      { field: tubeLong(a, b, r, r * 0.94), tone: (_x, _y, _u, vv) => clamp(cylinderTone(vv) - 0.55) * 1.8, width: 1, color: main.hi, spacing: pen.spacing * 1.3 },
    ], { outline: 0.8 });
    // spiral seam of the paper roll
    pen.inClip(clip, () => {
      const seam: Pt[] = [];
      for (let i = 0; i <= 30; i++) {
        const t = i / 30;
        const ang = t * Math.PI * 3.2 + si;
        const cpt = lerpPt(a, b, t);
        seam.push([cpt[0] + Math.sin(ang) * r * 0.95 * (side < 0 ? 1 : -1), cpt[1] + Math.cos(ang) * 2.5]);
      }
      pen.line(polyline(seam), main.deep, 0.9, 0.7);
    });
    pen.rim(clip, tubeLong(a, b, r, r * 0.94), (_x, _y, _u, vv) => smoothstep(0.82, 1, side < 0 ? 1 - vv : vv), 0.6);
    void t0; void t1;
  });
  // tape joints at shoulder and elbow
  const jn = (p: Pt, w: number) => {
    pen.fill(ellipseD(p, r + 2, 7), main.deep);
    tape(pen, [p[0] - r - 2, p[1] - 3], [p[0] + r + 2, p[1] + 3], w);
  };
  jn(elbow, 11);
  // shoulder cap: a bottle cap bolt
  bottleCap(pen, add(sh, [0, -2]), 9, trim, { tilt: 0.7, mark: "star" });

  // clamp hand made from a cut box flap
  const h0: Pt = add(hand, [0, 6]);
  const claw = (dir: number): Pt[] => [
    add(h0, [-9 * dir, 0]),
    add(h0, [-12 * dir, 18]),
    add(h0, [-6 * dir, 30]),
    add(h0, [-1 * dir, 28]),
    add(h0, [-5 * dir, 18]),
    add(h0, [-3 * dir, 2]),
  ];
  for (const dir of [1, -1]) {
    const pts = claw(dir);
    pen.engrave(polyD(pts), main, [
      { field: linear([h0[0] - 16, h0[1], h0[0] + 16, h0[1] + 32], 80), tone: () => (dir === side ? 0.35 : 0.7), width: 1.7 },
    ], { outline: 0.8 });
  }
  pen.fill(ellipseD(add(h0, [0, 2]), 12, 6), main.mid);
  brad(pen, add(h0, [0, 2]), 3);
}

// ─── Legs: cereal boxes on the shins, shoebox feet ───────────────────────────

export function boxbotLegs(c: PartCtx): void {
  const { pen, main, trim } = c;
  for (const side of [-1, 1] as const) {
    const cx = 200 + side * 36;
    // thigh: dryer-tube look made from rolled card
    const hip: Pt = [cx, A.hipY - 6], knee: Pt = [cx + side * 2, A.kneeY - 10];
    const th = tubeOutline(hip, knee, 23, 21);
    const thClip = pen.engrave(th, main, [
      { field: tube(hip, knee, 23, 21, 0.2), tone: (_x, _y, u) => cylinderTone(u) * 0.85, width: 2.1 },
    ], { outline: 0.8 });
    // corrugation ribs
    pen.inClip(thClip, () => {
      for (let k = 1; k < 7; k++) {
        const p = lerpPt(hip, knee, k / 7);
        pen.line(polyline([[p[0] - 23, p[1] + 2], [p[0], p[1] + 5], [p[0] + 23, p[1] + 2]]), main.deep, 1.6, 0.8);
      }
    });
    // shin: cereal box (front + side)
    const st: Pt = [cx - 24, A.kneeY - 18], sr: Pt = [cx + 22, A.kneeY - 16];
    const sbr: Pt = [cx + 21, A.ankleY], sbl: Pt = [cx - 23, A.ankleY - 2];
    const sideFace: [Pt, Pt, Pt, Pt] | null = side > 0 ? [sr, add(sr, [10, -7]), add(sbr, [10, -7]), sbr] : null;
    const box = engraveBox(c, [st, sr, sbr, sbl], sideFace, null, { frontTone: side < 0 ? 0.68 : 0.55 });
    pen.inClip(box.frontClip, () => {
      // two printed stripes in the trim color
      for (const y of [0.3, 0.42]) {
        const a = bilerp(st, sr, sbr, sbl, 0, y), b = bilerp(st, sr, sbr, sbl, 1, y);
        pen.line(polyline([a, b]), trim.line, 3.2, 0.7);
      }
      const m = faceMatrix(bilerp(st, sr, sbr, sbl, 0.12, 0.62), bilerp(st, sr, sbr, sbl, 0.92, 0.62), bilerp(st, sr, sbr, sbl, 0.12, 0.8));
      pen.s.text(0, 0, "NET WT", `font:700 6px ui-monospace,monospace;fill:${PAPER};opacity:.4`, m);
    });
    tape(pen, [cx - 26, A.kneeY - 8], [cx + 24, A.kneeY - 4], 9);

    // shoebox foot with lid line, seen in 3/4
    const fy = A.footY;
    const f0: Pt = [cx - 34 + side * 6, fy - 26], f1: Pt = [cx + 30 + side * 6, fy - 26];
    const f2: Pt = [cx + 32 + side * 6, fy], f3: Pt = [cx - 36 + side * 6, fy];
    const ftop: [Pt, Pt, Pt, Pt] = [add(f0, [8, -10]), add(f1, [10, -10]), f1, f0];
    pen.engrave(polyD(ftop), main, [
      { field: quad(ftop[0], ftop[1], ftop[2], ftop[3]), tone: () => 0.9, width: 2 },
    ], { outline: 0.8 });
    const fFront = engraveBox(c, [f0, f1, f2, f3], null, null, { frontTone: 0.62 });
    pen.inClip(fFront.frontClip, () => {
      const a = lerpPt(f0, f3, 0.32), b = lerpPt(f1, f2, 0.32);
      pen.line(polyline([a, b]), NIGHT, 1.4, 0.8);
      pen.line(polyline([add(a, [0, 1.4]), add(b, [0, 1.4])]), main.hi, 0.6, 0.8);
    });
    // toe cap: bottle cap
    bottleCap(pen, lerpPt(lerpPt(f0, f1, side > 0 ? 0.82 : 0.18), lerpPt(f3, f2, side > 0 ? 0.82 : 0.18), 0.62), 6, trim, { mark: "none" });
  }
}

// ─── Back: soda-bottle jetpack with foil flames ──────────────────────────────

export function boxbotJetpack(c: PartCtx): void {
  const { pen, main, trim } = c;
  for (const side of [-1, 1] as const) {
    const cx = 200 + side * 98;
    const top: Pt = [cx, 158], bot: Pt = [cx, 372];
    // bottle body
    const pts: Pt[] = [];
    const prof = (t: number): number => {
      if (t < 0.12) return lerp(7, 9, t / 0.12);
      if (t < 0.3) return lerp(9, 30, smoothstep(0.12, 0.3, t));
      if (t > 0.9) return lerp(30, 24, (t - 0.9) / 0.1);
      return 30 + Math.sin(t * 40) * 1.2;
    };
    const N = 40;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      pts.push([cx - prof(t), lerp(top[1], bot[1], t)]);
    }
    for (let i = N; i >= 0; i--) {
      const t = i / N;
      pts.push([cx + prof(t), lerp(top[1], bot[1], t)]);
    }
    const d = polyD(pts);
    const clip = pen.engrave(d, main, [
      {
        field: tubeLong(top, bot, 30, 30),
        tone: (_x, _y, _u, v) => clamp(cylinderTone(v) * 0.6 + (Math.abs(v - 0.28) < 0.05 ? 0.6 : 0)),
        width: 1.5,
        spacing: pen.spacing * 0.95,
      },
    ], { outline: 1, outlineOpacity: 0.8 });
    // label band and ridges
    pen.inClip(clip, () => {
      const ly0 = lerp(top[1], bot[1], 0.48), ly1 = lerp(top[1], bot[1], 0.66);
      pen.fill(polyD([[cx - 34, ly0], [cx + 34, ly0], [cx + 34, ly1], [cx - 34, ly1]]), trim.mid);
      pen.s.path(pen.hatchD({ field: linear([cx - 34, ly0, cx + 34, ly1], 90), tone: (x) => cylinderTone((x - cx + 30) / 60) * 0.8, width: 1.4 }), { fill: trim.line });
      for (let k = 0; k < 4; k++) {
        const y = lerp(top[1], bot[1], 0.74 + k * 0.045);
        pen.line(polyline([[cx - 30, y], [cx, y + 3], [cx + 30, y]]), PAPER, 0.8, 0.5);
      }
      pen.line(polyline([[cx - 16, lerp(top[1], bot[1], 0.34)], [cx - 13, lerp(top[1], bot[1], 0.88)]]), PAPER, 2.2, 0.55);
    });
    // cap
    bottleCap(pen, [cx, top[1] - 3], 9.5, trim, { tilt: 0.4, mark: "none" });
    // foil flames out of the bottom
    const flame: Pt[] = [
      [cx - 22, bot[1]], [cx - 26, bot[1] + 26], [cx - 14, bot[1] + 18], [cx - 10, bot[1] + 46], [cx - 2, bot[1] + 24],
      [cx + 6, bot[1] + 54], [cx + 10, bot[1] + 22], [cx + 20, bot[1] + 38], [cx + 22, bot[1]],
    ];
    pen.engrave(polyD(flame), { ...trim, base: `color-mix(in oklab,${trim.color} 45%,#ff7a2a)` }, [
      { field: linear([cx - 28, bot[1], cx + 28, bot[1] + 56], 80), tone: (x, y) => clamp(0.95 - (y - bot[1]) / 70 + pen.noise(x * 0.2, y * 0.1) * 0.3), width: 1.8, color: "#ffd27a" },
    ], { outline: 0.8, outlineColor: "#ffb15c" });
  }
  // harness strap
  pen.engrave(polyD([[120, 250], [280, 250], [280, 262], [120, 262]]), main, [
    { field: linear([120, 250, 280, 262], 0), tone: () => 0.5, width: 1.4 },
  ]);
}
