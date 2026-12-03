import type { Pt } from "@/lib/art/core/math";

/**
 * The shelf canvas every knick-knack part is drawn on. It uses the same units as the
 * 400×760 figure canvas, so a knick-knack on the work table comes out smaller than a
 * costume with exactly the same line density.
 */
export const KK_W = 400;
export const KK_H = 400;

export const KA = {
  /** Top face of the jar-lid plinth: bodies stand on this ellipse's centre line. */
  plinthC: [200, 350] as Pt,
  plinthRx: 124,
  plinthRy: 28,
  plinthH: 14,
  /** Bodies stay within x = 200 ± bodyHalfW and stand on y = floorY. */
  floorY: 350,
  bodyHalfW: 106,
  bodyC: [200, 258] as Pt,
  /** Tops attach here: the centre of every body's top rim. */
  topC: [200, 146] as Pt,
  /** Front face centre, for decor that hangs on the front. */
  faceC: [200, 262] as Pt,
  /** Highest point flying decor may reach. */
  skyY: 24,
} as const;

/**
 * Fill for openings that show the light inside (windows, punched holes, a carved face).
 * Dark until a light part sets --light-main, then it glows in the light's colour.
 */
export const GLOW = "var(--light-main,#0e0c0a)";
