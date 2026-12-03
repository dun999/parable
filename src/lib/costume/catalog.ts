/**
 * The costume parts catalog. Shared by client and server; contains no drawing code.
 * Every part is drawn on the same figure canvas, so any head fits any body.
 */

export const SLOTS = ["head", "torso", "arms", "legs", "back", "prop"] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_LABEL: Record<Slot, string> = {
  head: "Head",
  torso: "Body",
  arms: "Arms",
  legs: "Legs",
  back: "Back",
  prop: "Prop",
};

/** Slots that may be left empty. */
export const OPTIONAL_SLOTS: readonly Slot[] = ["back", "prop"];

export type CostumeId = "boxbot" | "knight" | "witch" | "scarecrow";

export interface PartColors {
  main: string;
  trim: string;
}

export interface PartRecipe {
  /** Component name used in the build plan. */
  component: string;
  /** Material, phrased as something from a household recycling bin. */
  material: string;
  /** Material keywords used to match the user's scanned materials. */
  keywords: string[];
  /** How to size it, using measurement placeholders: {chest} {waist} {head} {arm} {inseam} {height}. */
  dimensions: string;
  cutting: string;
  quantity: number;
  /** Build time contribution, hours. */
  hours: number;
  /** Waste diverted, kg. */
  kg: number;
  difficulty: 1 | 2 | 3;
}

export interface PartDef {
  id: string;
  slot: Slot;
  costume: CostumeId;
  name: string;
  /** One-line description for the picker. */
  blurb: string;
  /** Labels for the two recolorable roles. */
  roles: { main: string; trim: string };
  defaults: PartColors;
  recipe: PartRecipe;
}

export const PARTS: PartDef[] = [
  // ── Boxbot ────────────────────────────────────────────────────────────────
  {
    id: "boxbot-helmet", slot: "head", costume: "boxbot", name: "Box helmet",
    blurb: "Moving-box helmet, cut-out visor, straw antenna.",
    roles: { main: "Cardboard", trim: "Caps" },
    defaults: { main: "#b3814a", trim: "#e0662f" },
    recipe: {
      component: "Box helmet", material: "Small moving box + drinking straw + 3 bottle caps",
      keywords: ["box", "cardboard", "carton", "straw", "cap"],
      dimensions: "Box ≥ {headWidth} × {headWidth} × {headHeight} cm",
      cutting: "Remove the bottom flaps. Cut a visor window 60% of the width, a third of the way down. Punch 21 grille holes with a pencil.",
      quantity: 1, hours: 0.75, kg: 0.35, difficulty: 1,
    },
  },
  {
    id: "boxbot-chest", slot: "torso", costume: "boxbot", name: "Control-panel chest",
    blurb: "Big carton with a cereal-box panel and bottle-cap dials.",
    roles: { main: "Cardboard", trim: "Panel" },
    defaults: { main: "#a87645", trim: "#c8463a" },
    recipe: {
      component: "Chest box", material: "Large moving box + cereal box + 4 bottle caps",
      keywords: ["box", "cardboard", "carton", "cereal", "cap"],
      dimensions: "Box ≈ {chestWidth} × {torsoLength} cm front",
      cutting: "Cut a neck hole in the top and arm holes in both sides at shoulder height. Glue the cereal-box panel on the front and fix caps with paper fasteners.",
      quantity: 1, hours: 1.25, kg: 0.9, difficulty: 1,
    },
  },
  {
    id: "boxbot-tubes", slot: "arms", costume: "boxbot", name: "Tube arms",
    blurb: "Paper-towel rolls joined with tape, clamp hands.",
    roles: { main: "Card tubes", trim: "Bolts" },
    defaults: { main: "#b88b55", trim: "#e0662f" },
    recipe: {
      component: "Arm tubes", material: "4 paper-towel rolls + packing tape",
      keywords: ["tube", "roll", "paper towel", "toilet", "tape"],
      dimensions: "2 tubes per arm, {armHalf} cm each",
      cutting: "Slit each roll lengthways so it opens around your arm. Tape pairs together at the elbow. Cut two claw shapes per hand from box flaps.",
      quantity: 4, hours: 0.5, kg: 0.12, difficulty: 1,
    },
  },
  {
    id: "boxbot-legs", slot: "legs", costume: "boxbot", name: "Cereal-box legs",
    blurb: "Rolled-card thighs, cereal-box shins, shoebox feet.",
    roles: { main: "Cardboard", trim: "Stripes" },
    defaults: { main: "#b07b46", trim: "#e0662f" },
    recipe: {
      component: "Leg boxes", material: "2 cereal boxes + 2 shoeboxes + card",
      keywords: ["cereal", "shoebox", "box", "cardboard"],
      dimensions: "Shins {shin} cm tall; shoebox opening ≥ shoe size",
      cutting: "Open each cereal box along the back seam and tape it around the shin. Cut a foot hole in each shoebox lid.",
      quantity: 4, hours: 0.75, kg: 0.55, difficulty: 1,
    },
  },
  {
    id: "boxbot-jetpack", slot: "back", costume: "boxbot", name: "Bottle jetpack",
    blurb: "Two soda bottles with foil-and-tissue flames.",
    roles: { main: "Bottles", trim: "Labels" },
    defaults: { main: "#8fb7c4", trim: "#e0662f" },
    recipe: {
      component: "Jetpack", material: "2 large plastic bottles + foil + card strap",
      keywords: ["bottle", "plastic", "foil", "soda"],
      dimensions: "Bottles 1.5–2 L; straps {strap} cm",
      cutting: "Tape the bottles to a card back plate. Twist foil into flame shapes and push them into the necks. Add two card straps.",
      quantity: 1, hours: 0.5, kg: 0.12, difficulty: 1,
    },
  },
  // ── Foil Knight ───────────────────────────────────────────────────────────
  {
    id: "knight-helm", slot: "head", costume: "knight", name: "Great helm",
    blurb: "Card bucket helm wrapped in foil, newspaper plume.",
    roles: { main: "Foil", trim: "Plume" },
    defaults: { main: "#c3c7cf", trim: "#9b2f3f" },
    recipe: {
      component: "Great helm", material: "Cereal-box card + kitchen foil + newspaper",
      keywords: ["foil", "cereal", "card", "newspaper"],
      dimensions: "Card band {headCirc} cm around, 26 cm tall",
      cutting: "Roll a card band to head size, add a domed top from four petals. Cut a cross-shaped eye slit. Wrap in foil, shiny side out.",
      quantity: 1, hours: 1, kg: 0.18, difficulty: 2,
    },
  },
  {
    id: "knight-cuirass", slot: "torso", costume: "knight", name: "Breastplate",
    blurb: "Foil cuirass, paper-plate pauldrons, crest tabard.",
    roles: { main: "Foil", trim: "Tabard" },
    defaults: { main: "#c9ccd3", trim: "#9b2f3f" },
    recipe: {
      component: "Breastplate", material: "Large card panel + 2 paper plates + foil + old pillowcase",
      keywords: ["foil", "cardboard", "plate", "pillowcase", "fabric", "sheet"],
      dimensions: "Front panel {chestWidth} × {torsoLength} cm",
      cutting: "Score the panel down the middle so it bends. Halve two paper plates for the shoulders. Cut the pillowcase into a tabard.",
      quantity: 1, hours: 1.5, kg: 0.45, difficulty: 2,
    },
  },
  {
    id: "knight-vambraces", slot: "arms", costume: "knight", name: "Foil vambraces",
    blurb: "Foil-wrapped tubes with lames and gauntlets.",
    roles: { main: "Foil", trim: "Straps" },
    defaults: { main: "#c3c7cf", trim: "#6b4a2e" },
    recipe: {
      component: "Vambraces", material: "4 card tubes + foil + old belt strips",
      keywords: ["foil", "tube", "roll", "belt"],
      dimensions: "Forearm sleeves {forearm} cm, upper {armHalf} cm",
      cutting: "Slit tubes to open, wrap in foil, cut belt strips for straps. Overlap foil strips at the elbow for lames.",
      quantity: 4, hours: 0.75, kg: 0.12, difficulty: 2,
    },
  },
  {
    id: "knight-greaves", slot: "legs", costume: "knight", name: "Greaves",
    blurb: "Foil shin plates, knee cops and a tunic skirt.",
    roles: { main: "Foil", trim: "Tunic" },
    defaults: { main: "#c3c7cf", trim: "#3f3a4a" },
    recipe: {
      component: "Greaves", material: "Card panels + foil + old t-shirt",
      keywords: ["foil", "cardboard", "shirt", "fabric"],
      dimensions: "Shin plates {shin} × 16 cm",
      cutting: "Cut curved shin plates and round knee cops. Wrap in foil. Cut the t-shirt hem into a tunic skirt.",
      quantity: 4, hours: 0.75, kg: 0.3, difficulty: 2,
    },
  },
  {
    id: "knight-cape", slot: "back", costume: "knight", name: "Curtain cape",
    blurb: "An old curtain, hemmed with a ragged edge.",
    roles: { main: "Cape", trim: "Lining" },
    defaults: { main: "#7a2333", trim: "#2a2433" },
    recipe: {
      component: "Cape", material: "Old curtain or bedsheet",
      keywords: ["curtain", "sheet", "fabric", "blanket", "cloth"],
      dimensions: "{capeLength} cm long, {capeWidth} cm wide",
      cutting: "Cut to length, fold the top 5 cm over a cord as a drawstring.",
      quantity: 1, hours: 0.35, kg: 0.5, difficulty: 1,
    },
  },
  {
    id: "knight-sword", slot: "prop", costume: "knight", name: "Foil sword",
    blurb: "Card blade, foil edge, bottle-cap pommel.",
    roles: { main: "Blade", trim: "Grip" },
    defaults: { main: "#d2d5db", trim: "#6b4a2e" },
    recipe: {
      component: "Sword", material: "Double-layer box card + foil + bottle cap + string",
      keywords: ["cardboard", "foil", "cap", "string"],
      dimensions: "Blade 60 × 6 cm (scale to {height})",
      cutting: "Cut two blade shapes and glue them together with grain crossed. Wrap the blade in foil and the grip in string.",
      quantity: 1, hours: 0.4, kg: 0.1, difficulty: 1,
    },
  },
  // ── Newsprint Witch ───────────────────────────────────────────────────────
  {
    id: "witch-hat", slot: "head", costume: "witch", name: "Newsprint hat",
    blurb: "A crooked cone of newspaper with a ribbon band and yarn hair.",
    roles: { main: "Newsprint", trim: "Band" },
    defaults: { main: "#d6ccb4", trim: "#6d3a8c" },
    recipe: {
      component: "Witch hat", material: "4 newspaper sheets + paste + ribbon + yarn",
      keywords: ["newspaper", "paper", "ribbon", "yarn"],
      dimensions: "Brim opening {headCirc} cm; cone 42 cm",
      cutting: "Paste three sheets into a stiff panel, roll a cone and trim the base flat. Cut a brim ring with an inner circle the size of your head.",
      quantity: 1, hours: 0.75, kg: 0.2, difficulty: 1,
    },
  },
  {
    id: "witch-bodice", slot: "torso", costume: "witch", name: "Laced bodice",
    blurb: "Old tee with a pleated newsprint collar and string lacing.",
    roles: { main: "Fabric", trim: "Collar" },
    defaults: { main: "#3a2f46", trim: "#d6ccb4" },
    recipe: {
      component: "Bodice", material: "Old dark t-shirt + newspaper + string",
      keywords: ["shirt", "t-shirt", "fabric", "newspaper", "string"],
      dimensions: "Fitted to {chest} cm chest",
      cutting: "Cut the tee to a V front and punch 8 holes either side for lacing. Fan-fold a newspaper strip for the collar.",
      quantity: 1, hours: 0.75, kg: 0.25, difficulty: 2,
    },
  },
  {
    id: "witch-sleeves", slot: "arms", costume: "witch", name: "Bell sleeves",
    blurb: "Flared sleeves with fringed newsprint cuffs.",
    roles: { main: "Fabric", trim: "Cuffs" },
    defaults: { main: "#3a2f46", trim: "#d6ccb4" },
    recipe: {
      component: "Bell sleeves", material: "Old shirt sleeves + newspaper strips",
      keywords: ["shirt", "fabric", "newspaper"],
      dimensions: "Sleeves {arm} cm, flaring to 40 cm at the cuff",
      cutting: "Slit each sleeve from wrist to elbow and add a fabric gusset. Glue fringed newspaper to the cuffs.",
      quantity: 2, hours: 0.5, kg: 0.15, difficulty: 2,
    },
  },
  {
    id: "witch-skirt", slot: "legs", costume: "witch", name: "Tattered skirt",
    blurb: "Layered strips of newsprint and fabric, jagged hem.",
    roles: { main: "Fabric", trim: "Newsprint" },
    defaults: { main: "#2e2938", trim: "#d6ccb4" },
    recipe: {
      component: "Tattered skirt", material: "Old skirt or sheet + 6 newspaper sheets",
      keywords: ["skirt", "sheet", "fabric", "newspaper"],
      dimensions: "Waist {waist} cm, length {skirtLength} cm",
      cutting: "Cut a jagged hem. Cut newspaper into 5 cm strips and staple them in two overlapping tiers to the waistband.",
      quantity: 1, hours: 0.75, kg: 0.4, difficulty: 1,
    },
  },
  {
    id: "witch-wings", slot: "back", costume: "witch", name: "Umbrella wings",
    blurb: "A broken umbrella reborn as bat wings.",
    roles: { main: "Canopy", trim: "Ribs" },
    defaults: { main: "#24202c", trim: "#9aa0aa" },
    recipe: {
      component: "Bat wings", material: "1 broken umbrella",
      keywords: ["umbrella"],
      dimensions: "Span ≈ {wingspan} cm",
      cutting: "Remove the handle and shaft. Cut the canopy into two halves along a rib, scallop the edges between ribs, and tie to your wrists.",
      quantity: 1, hours: 0.5, kg: 0.45, difficulty: 2,
    },
  },
  {
    id: "witch-broom", slot: "prop", costume: "witch", name: "Newsprint broom",
    blurb: "A stick with a newspaper-strip and twig bristle.",
    roles: { main: "Handle", trim: "Bristles" },
    defaults: { main: "#7d5634", trim: "#d6ccb4" },
    recipe: {
      component: "Broom", material: "Garden stick or mop handle + newspaper + string",
      keywords: ["stick", "handle", "newspaper", "string", "twig"],
      dimensions: "Handle ≈ {broom} cm",
      cutting: "Cut newspaper into 1 cm strips, bunch them around the stick, bind tight with string, then trim the ends ragged.",
      quantity: 1, hours: 0.35, kg: 0.15, difficulty: 1,
    },
  },
  // ── Burlap Scarecrow ──────────────────────────────────────────────────────
  {
    id: "scarecrow-sack", slot: "head", costume: "scarecrow", name: "Sack head & sun hat",
    blurb: "Stitched burlap mask, old straw hat with a patch.",
    roles: { main: "Burlap", trim: "Hat" },
    defaults: { main: "#b39a6b", trim: "#c5a24f" },
    recipe: {
      component: "Sack mask & hat", material: "Burlap or coffee sack + old sun hat + yarn",
      keywords: ["burlap", "sack", "hessian", "jute", "hat", "yarn"],
      dimensions: "Sack {headCirc} cm around, 34 cm tall",
      cutting: "Sew a tube to head size, gather the top. Cut eye holes and outline them with big yarn stitches.",
      quantity: 1, hours: 0.75, kg: 0.25, difficulty: 2,
    },
  },
  {
    id: "scarecrow-flannel", slot: "torso", costume: "scarecrow", name: "Patched flannel",
    blurb: "Old flannel shirt, sack patches, rope belt, straw.",
    roles: { main: "Flannel", trim: "Check" },
    defaults: { main: "#a83a2c", trim: "#24314a" },
    recipe: {
      component: "Flannel shirt", material: "Old flannel shirt + burlap scraps + rope",
      keywords: ["shirt", "flannel", "plaid", "burlap", "rope"],
      dimensions: "Your size ({chest} cm chest)",
      cutting: "Cut two burlap patches and sew them on with big cross stitches. Tie the rope as a belt.",
      quantity: 1, hours: 0.5, kg: 0.4, difficulty: 1,
    },
  },
  {
    id: "scarecrow-sleeves", slot: "arms", costume: "scarecrow", name: "Straw-stuffed sleeves",
    blurb: "Flannel sleeves tied with twine, straw for hands.",
    roles: { main: "Flannel", trim: "Check" },
    defaults: { main: "#a83a2c", trim: "#24314a" },
    recipe: {
      component: "Straw cuffs", material: "Shirt sleeves + raffia or dry grass + twine",
      keywords: ["raffia", "straw", "grass", "twine", "string"],
      dimensions: "Bundles 15 cm long at each cuff",
      cutting: "Tuck bundles of raffia into each cuff and tie the cuff loosely with twine.",
      quantity: 2, hours: 0.25, kg: 0.05, difficulty: 1,
    },
  },
  {
    id: "scarecrow-jeans", slot: "legs", costume: "scarecrow", name: "Patched jeans",
    blurb: "Worn denim with mismatched patches and straw at the ankles.",
    roles: { main: "Denim", trim: "Patches" },
    defaults: { main: "#4b5d7d", trim: "#a8743c" },
    recipe: {
      component: "Patched jeans", material: "Old jeans + fabric scraps + raffia",
      keywords: ["jeans", "denim", "fabric", "scrap", "raffia"],
      dimensions: "Your size ({inseam} cm inseam)",
      cutting: "Fray the hems, stitch on 3 patches with yarn, tuck raffia into the ankles.",
      quantity: 1, hours: 0.5, kg: 0.6, difficulty: 1,
    },
  },
  {
    id: "scarecrow-lantern", slot: "prop", costume: "scarecrow", name: "Milk-jug lantern",
    blurb: "A carved milk-jug jack-o'-lantern on a twine handle.",
    roles: { main: "Jug", trim: "Glow" },
    defaults: { main: "#e6dfcc", trim: "#ff8a2a" },
    recipe: {
      component: "Lantern", material: "1 plastic milk jug + battery tea light + twine",
      keywords: ["jug", "milk", "bottle", "plastic", "twine"],
      dimensions: "4 L jug",
      cutting: "Draw a face on the jug and cut it out with scissors. Put a battery tea light inside — never a real flame.",
      quantity: 1, hours: 0.25, kg: 0.06, difficulty: 1,
    },
  },
];

export const PART_BY_ID: Record<string, PartDef> = Object.fromEntries(PARTS.map((p) => [p.id, p]));

export function partsForSlot(slot: Slot): PartDef[] {
  return PARTS.filter((p) => p.slot === slot);
}

export type LookParts = Record<Slot, string>;
export type LookColors = Record<Slot, PartColors>;

export interface CostumeLook {
  parts: LookParts;
  colors: LookColors;
}

export const NONE = "none";

export interface Preset {
  id: CostumeId;
  name: string;
  tagline: string;
  materials: string;
  hours: number;
  look: CostumeLook;
}

function lookOf(parts: LookParts): CostumeLook {
  const colors = {} as LookColors;
  for (const slot of SLOTS) {
    const def = PART_BY_ID[parts[slot]];
    colors[slot] = def ? { ...def.defaults } : { main: "#888888", trim: "#444444" };
  }
  return { parts, colors };
}

export const PRESETS: Preset[] = [
  {
    id: "boxbot",
    name: "Boxbot 3000",
    tagline: "A friendly robot from one moving box and a week of breakfasts.",
    materials: "Moving box · cereal boxes · paper-towel rolls · bottle caps · soda bottles",
    hours: 3.5,
    look: lookOf({ head: "boxbot-helmet", torso: "boxbot-chest", arms: "boxbot-tubes", legs: "boxbot-legs", back: "boxbot-jetpack", prop: NONE }),
  },
  {
    id: "knight",
    name: "The Foil Knight",
    tagline: "Kitchen foil over card, a curtain cape and a crest of newspaper.",
    materials: "Kitchen foil · cereal-box card · paper plates · old curtain · pillowcase",
    hours: 5,
    look: lookOf({ head: "knight-helm", torso: "knight-cuirass", arms: "knight-vambraces", legs: "knight-greaves", back: "knight-cape", prop: "knight-sword" }),
  },
  {
    id: "witch",
    name: "The Newsprint Witch",
    tagline: "Last week's headlines, pasted into a hat that refuses to stand straight.",
    materials: "Newspaper · old black tee · a worn-out skirt · string · garden stick",
    hours: 3,
    look: lookOf({ head: "witch-hat", torso: "witch-bodice", arms: "witch-sleeves", legs: "witch-skirt", back: NONE, prop: "witch-broom" }),
  },
  {
    id: "scarecrow",
    name: "The Burlap Scarecrow",
    tagline: "A coffee sack, a retired flannel shirt and a lantern cut from a milk jug.",
    materials: "Coffee sack · flannel shirt · old jeans · raffia · milk jug",
    hours: 2.5,
    look: lookOf({ head: "scarecrow-sack", torso: "scarecrow-flannel", arms: "scarecrow-sleeves", legs: "scarecrow-jeans", back: NONE, prop: "scarecrow-lantern" }),
  },
];

export const PRESET_BY_ID: Record<CostumeId, Preset> = Object.fromEntries(PRESETS.map((p) => [p.id, p])) as Record<CostumeId, Preset>;

/** Draw order, back to front. */
export const DRAW_ORDER: readonly Slot[] = ["back", "legs", "torso", "arms", "head", "prop"];
