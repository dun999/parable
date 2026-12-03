import { createRandom } from "@/components/pixel/prng";

/**
 * Cinematic dusk scene: violet sky, harvest moon rising behind wind-striated dunes,
 * and a kid in a cardboard robot costume standing on the near ridge.
 */

type Pt = [number, number];
type Seg = [Pt, Pt, Pt]; // c1, c2, end

interface Curve {
  start: Pt;
  segs: Seg[];
}

const FAR: Curve = {
  start: [0, 600],
  segs: [
    [[200, 552], [380, 576], [560, 586]],
    [[760, 598], [900, 540], [1100, 560]],
    [[1260, 575], [1360, 560], [1440, 552]],
  ],
};

const MID: Curve = {
  start: [0, 706],
  segs: [
    [[240, 612], [470, 528], [720, 522]],
    [[970, 516], [1160, 600], [1440, 656]],
  ],
};

const NEAR: Curve = {
  start: [0, 792],
  segs: [
    [[260, 732], [520, 708], [760, 740]],
    [[1000, 772], [1200, 744], [1440, 708]],
  ],
};

function curvePath(c: Curve): string {
  return `M${c.start[0]} ${c.start[1]} ` + c.segs.map(([a, b, e]) => `C${a[0]} ${a[1]} ${b[0]} ${b[1]} ${e[0]} ${e[1]}`).join(" ");
}

function filled(c: Curve): string {
  return `${curvePath(c)} L1440 900 L0 900 Z`;
}

/** Approximate y of a curve at a given x by sampling its cubic segments. */
function yAt(c: Curve, x: number): number {
  let prev = c.start;
  let best = { dx: Infinity, y: c.start[1] };
  for (const [c1, c2, end] of c.segs) {
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const mt = 1 - t;
      const px = mt ** 3 * prev[0] + 3 * mt * mt * t * c1[0] + 3 * mt * t * t * c2[0] + t ** 3 * end[0];
      const py = mt ** 3 * prev[1] + 3 * mt * mt * t * c1[1] + 3 * mt * t * t * c2[1] + t ** 3 * end[1];
      const dx = Math.abs(px - x);
      if (dx < best.dx) best = { dx, y: py };
    }
    prev = end;
  }
  return best.y;
}

const SIL = "#07060b";

function Pumpkin({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="-6" cy="-9" rx="8" ry="9" fill={SIL} />
      <ellipse cx="6" cy="-9" rx="8" ry="9" fill={SIL} />
      <ellipse cx="0" cy="-10" rx="9" ry="10.5" fill={SIL} />
      <rect x="-1.2" y="-24" width="2.4" height="6" rx="1" fill={SIL} />
      <g fill="#f97316">
        <polygon points="-6,-12 -3.5,-15.5 -1.5,-12" />
        <polygon points="1.5,-12 3.5,-15.5 6,-12" />
        <path d="M-6 -7 Q0 -3 6 -7 L4.5 -4.5 Q0 -2 -4.5 -4.5 Z" />
      </g>
    </g>
  );
}

/** Kid in a cardboard-box robot costume, holding a lantern. Origin = feet. */
function BoxbotKid({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="25" cy="-22" r="26" fill="url(#lantern-glow)" />
      <rect x="-9" y="-20" width="6" height="21" fill={SIL} />
      <rect x="3" y="-20" width="6" height="21" fill={SIL} />
      <rect x="-16" y="-47" width="32" height="29" fill={SIL} />
      <rect x="-22" y="-45" width="6" height="22" fill={SIL} />
      <rect x="16" y="-45" width="6" height="16" fill={SIL} />
      <line x1="20" y1="-29" x2="25" y2="-25" stroke={SIL} strokeWidth="1.4" />
      <rect x="22" y="-26" width="6" height="8" rx="1" fill="#fbbf24" />
      <rect x="-12" y="-68" width="24" height="19" fill={SIL} />
      <rect x="-0.9" y="-78" width="1.8" height="10" fill={SIL} />
      <circle cx="0" cy="-79.5" r="2.4" fill={SIL} />
      <rect x="-7" y="-62" width="4.5" height="3" fill="#f97316" />
      <rect x="2.5" y="-62" width="4.5" height="3" fill="#f97316" />
    </g>
  );
}

function Bat({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 0 Q-7 -7 -15 -2 Q-11 -1 -9 2 Q-5 -1 0 4 Q5 -1 9 2 Q11 -1 15 -2 Q7 -7 0 0 Z"
      fill={SIL}
    />
  );
}

export function HeroScene() {
  const rand = createRandom(31);
  const stars = Array.from({ length: 70 }, () => ({
    x: rand() * 1440,
    y: rand() * 430,
    r: 0.5 + rand() * 1.1,
    o: 0.15 + rand() * 0.55,
  }));

  const midCrest = curvePath(MID);
  const kidX = 1292;
  const kidY = yAt(NEAR, kidX) + 3;

  return (
    <svg
      viewBox="0 0 1440 900"
      xmlns="http://www.w3.org/2000/svg"
      className="absolute inset-0 h-full w-full"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#07070c" />
          <stop offset="38%" stopColor="#140f26" />
          <stop offset="58%" stopColor="#2c1738" />
          <stop offset="70%" stopColor="#4a1d32" />
        </linearGradient>
        <radialGradient id="horizon-glow" cx="1110" cy="590" r="720" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 590) scale(1 0.42) translate(0 -590)">
          <stop offset="0%" stopColor="#fb923c" stopOpacity="0.95" />
          <stop offset="28%" stopColor="#ea580c" stopOpacity="0.6" />
          <stop offset="60%" stopColor="#9d174d" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#4a1d32" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="moon-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#fed7aa" stopOpacity="0.55" />
          <stop offset="35%" stopColor="#fb923c" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="moon-disc" cx="0.42" cy="0.38" r="0.65">
          <stop offset="0%" stopColor="#fff4e0" />
          <stop offset="70%" stopColor="#fcd9a8" />
          <stop offset="100%" stopColor="#f5b878" />
        </radialGradient>
        <radialGradient id="lantern-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="far-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2a1436" />
          <stop offset="40%" stopColor="#160c1f" />
        </linearGradient>
        <linearGradient id="mid-fill" x1="0" y1="0.3" x2="1" y2="0.7">
          <stop offset="0%" stopColor="#120a14" />
          <stop offset="42%" stopColor="#3d1418" />
          <stop offset="72%" stopColor="#9a3412" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id="mid-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a0a0f" stopOpacity="0" />
          <stop offset="55%" stopColor="#0a0a0f" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#0a0a0f" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="near-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#140b12" />
          <stop offset="45%" stopColor="#0a0a0f" />
        </linearGradient>
        <linearGradient id="rim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f97316" stopOpacity="0" />
          <stop offset="60%" stopColor="#fb923c" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#fdba74" stopOpacity="0.7" />
        </linearGradient>
        <clipPath id="mid-clip">
          <path d={filled(MID)} />
        </clipPath>
      </defs>

      {/* Sky */}
      <rect width="1440" height="900" fill="url(#sky)" />
      <rect width="1440" height="900" fill="url(#horizon-glow)" />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#ece8f2" opacity={s.o} />
      ))}

      {/* Harvest moon */}
      <circle cx="1120" cy="404" r="230" fill="url(#moon-glow)" />
      <circle cx="1120" cy="404" r="66" fill="url(#moon-disc)" />
      <circle cx="1098" cy="386" r="9" fill="#e8a868" opacity="0.35" />
      <circle cx="1138" cy="420" r="6" fill="#e8a868" opacity="0.3" />
      <circle cx="1132" cy="380" r="4" fill="#e8a868" opacity="0.3" />

      {/* Bats */}
      <Bat x={990} y={318} s={1.1} />
      <Bat x={1030} y={286} s={0.75} />
      <Bat x={1212} y={300} s={0.6} />

      {/* Far ridge */}
      <path d={filled(FAR)} fill="url(#far-fill)" />

      {/* Mid dune, lit from the horizon, with wind striations */}
      <path d={filled(MID)} fill="url(#mid-fill)" />
      <g clipPath="url(#mid-clip)" fill="none">
        {Array.from({ length: 44 }, (_, i) => (
          <path
            key={i}
            d={midCrest}
            transform={`translate(${-i * 4} ${6 + i * 7.5}) scale(${1 + i * 0.006} 1)`}
            stroke="#fdba74"
            strokeWidth={0.9}
            opacity={Math.max(0, 0.26 - i * 0.0055)}
          />
        ))}
      </g>
      <path d={filled(MID)} fill="url(#mid-shade)" />
      <path d={midCrest} fill="none" stroke="url(#rim)" strokeWidth="1.5" />

      {/* Near ridge */}
      <path d={filled(NEAR)} fill="url(#near-fill)" />
      <path d={curvePath(NEAR)} fill="none" stroke="url(#rim)" strokeWidth="1" opacity="0.55" />

      {/* Silhouettes on the near ridge (desktop only: on phones they sit behind the copy) */}
      <g className="hidden md:inline">
      <Pumpkin x={1200} y={yAt(NEAR, 1200) + 2} s={1} />
      <Pumpkin x={1236} y={yAt(NEAR, 1236) + 2} s={0.7} />
      <Pumpkin x={1392} y={yAt(NEAR, 1392) + 2} s={0.85} />
      <BoxbotKid x={kidX} y={kidY} s={1.05} />
      </g>
    </svg>
  );
}
