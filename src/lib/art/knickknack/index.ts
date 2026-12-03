import type { PartDraw } from "../figure/anchors";
import { bats, cobweb, tag } from "./parts/decor";
import { lanternBody, lanternLid } from "./parts/lantern";
import { fairyLights, tealight } from "./parts/lights";
import { manorBody, manorRoof } from "./parts/manor";
import { potionBody, potionCork } from "./parts/potion";
import { pumpkinBody, pumpkinStem } from "./parts/pumpkin";

/** Knick-knack catalog part id → draw function. */
export const KK_PART_DRAW: Record<string, PartDraw> = {
  "kk-manor-body": manorBody,
  "kk-lantern-body": lanternBody,
  "kk-pumpkin-body": pumpkinBody,
  "kk-potion-body": potionBody,
  "kk-manor-roof": manorRoof,
  "kk-lantern-lid": lanternLid,
  "kk-pumpkin-stem": pumpkinStem,
  "kk-potion-cork": potionCork,
  "kk-bats": bats,
  "kk-cobweb": cobweb,
  "kk-tag": tag,
  "kk-tealight": tealight,
  "kk-fairy": fairyLights,
};

export { drawPlinth } from "./plinth";
export { GLOW, KA, KK_H, KK_W } from "./anchors";
