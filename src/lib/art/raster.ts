// Server only: sharp is a native module and never ships to the browser.
import sharp from "sharp";
import type { CostumeLook } from "@/lib/costume/catalog";
import type { KnickknackLook } from "@/lib/knickknack/catalog";
import { flattenSvgColors } from "./flatten";
import { renderFigureSvg, renderKnickknackSvg } from "./render";

/**
 * The customised figure as a PNG on the engraving's near-black ground, for use as a
 * reference image by the image model. `height` is in pixels.
 */
export async function figurePng(look: CostumeLook, height = 1024): Promise<Buffer> {
  const svg = flattenSvgColors(renderFigureSvg("ref", look, { base: false }), look);
  const width = Math.round((height * 400) / 760);
  return sharp(Buffer.from(svg), { density: 144 })
    .resize({ height, width, fit: "contain", background: "#0b0a10" })
    .flatten({ background: "#0b0a10" })
    .extend({ left: Math.round((height - width) / 2), right: height - width - Math.round((height - width) / 2), background: "#0b0a10" })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** The customised knick-knack (no plinth) as a square PNG reference, `size` pixels. */
export async function knickknackPng(look: KnickknackLook, size = 1024): Promise<Buffer> {
  const svg = flattenSvgColors(renderKnickknackSvg("ref", look, { base: false }), look);
  return sharp(Buffer.from(svg), { density: 144 })
    .resize({ height: size, width: size, fit: "contain", background: "#0b0a10" })
    .flatten({ background: "#0b0a10" })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** Shrink a generated image for storage. */
export async function compactImage(bytes: Buffer, size = 896): Promise<{ data: Buffer; mediaType: "image/webp" }> {
  const data = await sharp(bytes).resize({ width: size, height: size, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  return { data, mediaType: "image/webp" };
}
