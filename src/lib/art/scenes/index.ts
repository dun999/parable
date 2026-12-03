import { renderFooterScene } from "./footer";
import { renderHeroSky } from "./sky";
import { renderDust } from "./small";
import { renderBinPile, renderJars, renderPatternSheet } from "./workshop";
import { renderTableTop } from "./table";

/** Scene id → renderer. */
export const SCENES: Record<string, () => string> = {
  "hero-sky": renderHeroSky,
  "table-top": renderTableTop,
  footer: renderFooterScene,
  dust: renderDust,
  bin: renderBinPile,
  pattern: renderPatternSheet,
  jars: renderJars,
};
