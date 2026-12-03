import type { PartDraw } from "@/lib/art/figure/anchors";
import { bats, cobweb, tag } from "@/lib/art/knickknack/parts/decor";
import { lanternBody, lanternLid } from "@/lib/art/knickknack/parts/lantern";
import { fairyLights, tealight } from "@/lib/art/knickknack/parts/lights";
import { manorBody, manorRoof } from "@/lib/art/knickknack/parts/manor";
import { potionBody, potionCork } from "@/lib/art/knickknack/parts/potion";
import { pumpkinBody, pumpkinStem } from "@/lib/art/knickknack/parts/pumpkin";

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
