import type { PartDraw } from "@/lib/art/figure/anchors";
import { boxbotArms, boxbotHead, boxbotJetpack, boxbotLegs, boxbotTorso } from "./boxbot";
import { knightCape, knightCuirass, knightGreaves, knightHelm, knightSword, knightVambraces } from "./knight";
import { scarecrowFlannel, scarecrowJeans, scarecrowLantern, scarecrowSack, scarecrowSleeves } from "./scarecrow";
import { witchBodice, witchBroom, witchHat, witchSkirt, witchSleeves, witchWings } from "./witch";

/** Catalog part id → draw function. */
export const PART_DRAW: Record<string, PartDraw> = {
  "boxbot-helmet": boxbotHead,
  "boxbot-chest": boxbotTorso,
  "boxbot-tubes": boxbotArms,
  "boxbot-legs": boxbotLegs,
  "boxbot-jetpack": boxbotJetpack,
  "knight-helm": knightHelm,
  "knight-cuirass": knightCuirass,
  "knight-vambraces": knightVambraces,
  "knight-greaves": knightGreaves,
  "knight-cape": knightCape,
  "knight-sword": knightSword,
  "witch-hat": witchHat,
  "witch-bodice": witchBodice,
  "witch-sleeves": witchSleeves,
  "witch-skirt": witchSkirt,
  "witch-wings": witchWings,
  "witch-broom": witchBroom,
  "scarecrow-sack": scarecrowSack,
  "scarecrow-flannel": scarecrowFlannel,
  "scarecrow-sleeves": scarecrowSleeves,
  "scarecrow-jeans": scarecrowJeans,
  "scarecrow-lantern": scarecrowLantern,
};
