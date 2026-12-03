import type { Sprite } from "./sprites";

/** Converts a sprite to <rect> elements, offset by (x, y), for use inside a parent <svg>. */
export function spriteRects(sprite: Sprite, x: number, y: number, keyPrefix: string) {
  const rects: JSX.Element[] = [];
  sprite.rows.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      const color = sprite.palette[row[rx]];
      if (!color) continue;
      rects.push(
        <rect key={`${keyPrefix}-${rx}-${ry}`} x={x + rx} y={y + ry} width={1} height={1} fill={color} />
      );
    }
  });
  return rects;
}

interface PixelSpriteProps {
  sprite: Sprite;
  /** Rendered size of one sprite pixel, in CSS px. */
  scale?: number;
  className?: string;
  title?: string;
}

/** Standalone pixel-art sprite as a crisp inline SVG. */
export function PixelSprite({ sprite, scale = 4, className, title }: PixelSpriteProps) {
  const w = Math.max(...sprite.rows.map((r) => r.length));
  const h = sprite.rows.length;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w * scale}
      height={h * scale}
      shapeRendering="crispEdges"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {spriteRects(sprite, 0, 0, "s")}
    </svg>
  );
}
