import { createRandom } from "@/components/pixel/prng";
import { spriteRects } from "@/components/pixel/PixelSprite";
import { BAT, PUMPKIN, PUMPKIN_SMALL, TOMBSTONE } from "@/components/pixel/sprites";

/**
 * Pixel-art night meadow (1 SVG unit = 1 pixel). Three rolling hill layers,
 * grass, flowers, small pumpkins and a big glowing jack-o'-lantern.
 */
const W = 240;
const H = 64;

const LAYERS = [
  { base: 30, a: 4, f: 19, b: 3, g: 7.3, p: 1, color: "#0f2219", fleck: "#14301f" },
  { base: 40, a: 5, f: 23, b: 2, g: 9, p: 2, color: "#143521", fleck: "#1b4529" },
  { base: 50, a: 3, f: 17, b: 2, g: 5.1, p: 4, color: "#1c4b2c", fleck: "#245c36" },
];

function heightAt(layer: (typeof LAYERS)[number], x: number) {
  return Math.round(layer.base + layer.a * Math.sin(x / layer.f + layer.p) + layer.b * Math.sin(x / layer.g));
}

const FLOWER_COLORS = ["#f97316", "#c084fc", "#ece8f2", "#fda4af"];

export function PixelMeadow() {
  const rand = createRandom(1031);
  const rects: JSX.Element[] = [];
  let k = 0;
  const px = (x: number, y: number, fill: string, w = 1, h = 1) =>
    rects.push(<rect key={k++} x={x} y={y} width={w} height={h} fill={fill} />);

  // Stars
  for (let i = 0; i < 16; i++) {
    const x = Math.floor(rand() * W);
    const y = 4 + Math.floor(rand() * 18);
    rects.push(
      <rect key={k++} x={x} y={y} width={1} height={1} fill={rand() > 0.7 ? "#c084fc" : "#ece8f2"} opacity={0.25 + rand() * 0.3} />
    );
  }

  // Bats
  rects.push(...spriteRects(BAT, 92, 6, "bat1"));
  rects.push(...spriteRects(BAT, 108, 12, "bat2"));

  // Hill layers, back to front
  LAYERS.forEach((layer, li) => {
    for (let x = 0; x < W; x++) {
      const top = heightAt(layer, x);
      px(x, top, layer.color, 1, H - top);
      // Interior flecks for texture
      const flecks = 1 + Math.floor(rand() * 2);
      for (let f = 0; f < flecks; f++) {
        px(x, top + 1 + Math.floor(rand() * (H - top - 1)), layer.fleck);
      }
      // Grass tips on the top edge
      if (rand() > 0.45) px(x, top, layer.fleck);
      if (li === 2 && rand() > 0.6) px(x, top - 1, "#2f7a45");
    }
  });

  // Tombstone and small pumpkins on the middle hill
  const mid = LAYERS[1];
  rects.push(...spriteRects(TOMBSTONE, 34, heightAt(mid, 37) - 8, "tomb"));
  rects.push(...spriteRects(PUMPKIN_SMALL, 68, heightAt(mid, 71) - 5, "ps1"));
  rects.push(...spriteRects(PUMPKIN_SMALL, 150, heightAt(mid, 153) - 5, "ps2"));

  // Big jack-o'-lantern on the front hill
  const front = LAYERS[2];
  const jx = 196;
  const jy = heightAt(front, jx + 9) - 13;
  rects.push(...spriteRects(PUMPKIN, jx, jy, "jack"));
  rects.push(...spriteRects(PUMPKIN_SMALL, 218, heightAt(front, 221) - 5, "ps3"));

  // Foreground grass blades and flowers (drawn last so they overlap the pumpkin base)
  for (let x = 0; x < W; x++) {
    const top = heightAt(front, x);
    if (rand() > 0.55) px(x, top - 1 - Math.floor(rand() * 2), rand() > 0.5 ? "#2f7a45" : "#3f9a57", 1, 2);
  }
  for (let i = 0; i < 30; i++) {
    const x = 2 + Math.floor(rand() * (W - 4));
    if (x > jx - 2 && x < jx + 20) continue;
    const y = heightAt(front, x) + 3 + Math.floor(rand() * (H - heightAt(front, x) - 6));
    const c = FLOWER_COLORS[Math.floor(rand() * FLOWER_COLORS.length)];
    px(x, y - 1, c);
    px(x - 1, y, c);
    px(x + 1, y, c);
    px(x, y + 1, c);
    px(x, y, "#fde047");
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      xmlns="http://www.w3.org/2000/svg"
      className="block h-[260px] w-full sm:h-[340px] md:h-[400px]"
      preserveAspectRatio="xMaxYMax slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="jack-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#f97316" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={jx + 9} cy={jy + 8} r="22" fill="url(#jack-glow)" shapeRendering="auto" />
      {rects}
    </svg>
  );
}
