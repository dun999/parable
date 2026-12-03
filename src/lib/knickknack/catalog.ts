/**
 * The knick-knack parts catalog: small shelf pieces made from the same recycling as the
 * costumes. Same shape as the costume catalog, and shared by client and server (no
 * drawing code). Every part is drawn on one shelf canvas, so any top fits any body.
 */
import { NONE, type PartColors, type PartRecipe } from "@/lib/costume/catalog";

export { NONE };

export const SLOTS = ["body", "top", "decor", "light"] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_LABEL: Record<Slot, string> = {
  body: "Body",
  top: "Top",
  decor: "Decor",
  light: "Light",
};

/** Slots that may be left empty. */
export const OPTIONAL_SLOTS: readonly Slot[] = ["decor", "light"];

/** Slots a whole-piece palette repaints. The light keeps its own glow colour. */
export const PALETTE_SLOTS: readonly Slot[] = ["body", "top", "decor"];

export type KnickknackId = "manor" | "lantern" | "pumpkin" | "potion";

/**
 * Recipe dimensions use size placeholders instead of body measurements:
 * {height} {width} {depth} {wallHeight} {roofW} {roofD} {chimney} {lid} {handle} {stem}
 * {cork} {bottle} {band} {bat} {web} {tag} {lights}.
 */
export type KnickknackRecipe = PartRecipe;

export interface PartDef {
  id: string;
  slot: Slot;
  /** The preset this part comes from (decor and lights name the preset that uses them). */
  piece: KnickknackId;
  name: string;
  /** One-line description for the picker. */
  blurb: string;
  /** Labels for the two recolorable roles. */
  roles: { main: string; trim: string };
  defaults: PartColors;
  recipe: KnickknackRecipe;
}

export const PARTS: PartDef[] = [
  // ── Bodies ────────────────────────────────────────────────────────────────
  {
    id: "kk-manor-body", slot: "body", piece: "manor", name: "Box house",
    blurb: "A moving box with cut-out windows and a hinged door.",
    roles: { main: "Cardboard", trim: "Frames" },
    defaults: { main: "#a87645", trim: "#2e2938" },
    recipe: {
      component: "Box house", material: "Small moving box or shoebox + cereal-box card",
      keywords: ["box", "cardboard", "carton", "shoebox", "cereal"],
      dimensions: "Box ≈ {width} × {depth} × {wallHeight} cm",
      cutting: "Cut three windows and a door with a craft knife, leaving the door hinged on one side. Glue thin cereal-box strips round each window as frames.",
      quantity: 1, hours: 0.75, kg: 0.4, difficulty: 1,
    },
  },
  {
    id: "kk-lantern-body", slot: "body", piece: "lantern", name: "Punched tin",
    blurb: "A tin can punched with stars and a crescent moon.",
    roles: { main: "Tin", trim: "Band" },
    defaults: { main: "#b9bec8", trim: "#9b2f3f" },
    recipe: {
      component: "Punched tin lantern", material: "Clean tin can or glass jar + kitchen foil",
      keywords: ["tin", "can", "jar", "glass", "foil", "metal"],
      dimensions: "Can ≈ {width} cm across, {height} cm tall",
      cutting: "Fill the can with water and freeze it so it keeps its shape. Tape a paper pattern on and punch along it with a nail and hammer (an adult's job). Thaw, dry and tape the rim. No can? Wrap a jar in foil and prick the pattern with a pencil.",
      quantity: 1, hours: 1, kg: 0.15, difficulty: 2,
    },
  },
  {
    id: "kk-pumpkin-body", slot: "body", piece: "pumpkin", name: "Papier-mâché pumpkin",
    blurb: "Newspaper pasted over a balloon, with a carved grin.",
    roles: { main: "Paint", trim: "Newsprint" },
    defaults: { main: "#d9742b", trim: "#d6ccb4" },
    recipe: {
      component: "Papier-mâché pumpkin", material: "Newspaper + flour-and-water paste + a balloon",
      keywords: ["newspaper", "paper", "flour", "balloon", "magazine"],
      dimensions: "Balloon blown to {width} cm across",
      cutting: "Paste four layers of newspaper strips over the balloon, letting each one dry. Pop the balloon, cut the face with scissors, then paint it, leaving a little newsprint showing through.",
      quantity: 1, hours: 1.5, kg: 0.3, difficulty: 1,
    },
  },
  {
    id: "kk-potion-body", slot: "body", piece: "potion", name: "Potion bottle",
    blurb: "A soda bottle of coloured water in a burlap jacket.",
    roles: { main: "Potion", trim: "Burlap" },
    defaults: { main: "#6d3a8c", trim: "#a88d5e" },
    recipe: {
      component: "Potion bottle", material: "Plastic soda bottle + coffee-sack strip + string",
      keywords: ["bottle", "plastic", "soda", "burlap", "sack", "jute", "string", "twine"],
      dimensions: "{bottle} bottle; burlap band {band} cm long",
      cutting: "Peel off the label. Fill with water and a drop of food colouring, or paint the inside. Wrap a burlap strip round the middle, tie it with string and glue on a hand-lettered paper label.",
      quantity: 1, hours: 0.5, kg: 0.12, difficulty: 1,
    },
  },
  // ── Tops ──────────────────────────────────────────────────────────────────
  {
    id: "kk-manor-roof", slot: "top", piece: "manor", name: "Shingled roof",
    blurb: "Cereal-box shingles on a folded ridge, toilet-roll chimney.",
    roles: { main: "Shingles", trim: "Chimney" },
    defaults: { main: "#3a2f46", trim: "#b3814a" },
    recipe: {
      component: "Roof", material: "Cereal-box card + 1 toilet roll",
      keywords: ["cereal", "card", "toilet", "roll", "tube"],
      dimensions: "Two panels {roofW} × {roofD} cm; chimney {chimney} cm",
      cutting: "Score a sheet of card down the middle and fold it into a ridge. Cut strips with a scalloped edge and glue them on in rows from the eaves up. Notch a short toilet roll so it sits on the slope as a chimney.",
      quantity: 1, hours: 0.75, kg: 0.08, difficulty: 2,
    },
  },
  {
    id: "kk-lantern-lid", slot: "top", piece: "lantern", name: "Lid and wire handle",
    blurb: "A shallow tin cone with a coat-hanger handle.",
    roles: { main: "Tin", trim: "Wire" },
    defaults: { main: "#b9bec8", trim: "#3a3644" },
    recipe: {
      component: "Lid and handle", material: "Foil-covered card circle + coat-hanger or garden wire",
      keywords: ["lid", "wire", "hanger", "foil", "tin"],
      dimensions: "Cone {lid} cm across; handle {handle} cm",
      cutting: "Cut a card circle with one slit, overlap it into a shallow cone and cover it in foil. Bend the wire into a loop and hook its ends through two holes under the rim.",
      quantity: 1, hours: 0.4, kg: 0.05, difficulty: 1,
    },
  },
  {
    id: "kk-pumpkin-stem", slot: "top", piece: "pumpkin", name: "Curly stem",
    blurb: "A twisted card-tube stem with a paper leaf and vine.",
    roles: { main: "Stem", trim: "Leaf" },
    defaults: { main: "#7d5634", trim: "#6f8a4a" },
    recipe: {
      component: "Stem and leaf", material: "Paper-towel roll + brown and green paper",
      keywords: ["tube", "roll", "paper", "card"],
      dimensions: "Stem {stem} cm tall",
      cutting: "Twist a short piece of card tube, wrap it in brown paper and glue it in the top. Cut a leaf from green paper and curl a paper strip round a pencil for the vine.",
      quantity: 1, hours: 0.25, kg: 0.02, difficulty: 1,
    },
  },
  {
    id: "kk-potion-cork", slot: "top", piece: "potion", name: "Cork and wax",
    blurb: "A cork stopper under a drip of red sealing wax.",
    roles: { main: "Cork", trim: "Wax" },
    defaults: { main: "#b88b55", trim: "#9b2f3f" },
    recipe: {
      component: "Stopper", material: "Wine cork or rolled card + red paint",
      keywords: ["cork", "card", "paint", "cap"],
      dimensions: "Cork ≈ {cork} cm across",
      cutting: "Push a cork into the neck, or roll a strip of card tight until it fits. Paint a red drip over the top for sealing wax.",
      quantity: 1, hours: 0.15, kg: 0.01, difficulty: 1,
    },
  },
  // ── Decor ─────────────────────────────────────────────────────────────────
  {
    id: "kk-bats", slot: "decor", piece: "manor", name: "Paper bats",
    blurb: "Three black-paper bats on twist-tie wires.",
    roles: { main: "Bats", trim: "Wire" },
    defaults: { main: "#1f1d26", trim: "#9aa0aa" },
    recipe: {
      component: "Paper bats", material: "Black paper or cereal-box card + 3 twist ties",
      keywords: ["paper", "card", "twist", "wire"],
      dimensions: "Bats {bat} cm across",
      cutting: "Fold paper in half and cut half a bat along the fold. Tape each bat to a twist tie and push the ties into the top.",
      quantity: 3, hours: 0.25, kg: 0.01, difficulty: 1,
    },
  },
  {
    id: "kk-cobweb", slot: "decor", piece: "pumpkin", name: "String cobweb",
    blurb: "Wool spun into a web, with a bottle-cap spider.",
    roles: { main: "Web", trim: "Spider" },
    defaults: { main: "#e8e0cc", trim: "#1f1d26" },
    recipe: {
      component: "Cobweb", material: "String or wool + a bottle cap + bread-bag twist ties",
      keywords: ["string", "wool", "yarn", "cap", "twist"],
      dimensions: "About {web} cm across",
      cutting: "Knot six strings at a centre point, then wind a spiral outwards, looping once round each spoke. Make the spider from a bottle cap with twist-tie legs.",
      quantity: 1, hours: 0.35, kg: 0.01, difficulty: 1,
    },
  },
  {
    id: "kk-tag", slot: "decor", piece: "potion", name: "Paper tag",
    blurb: "A hand-lettered card tag on a thread.",
    roles: { main: "Tag", trim: "Thread" },
    defaults: { main: "#d6ccb4", trim: "#b9473c" },
    recipe: {
      component: "Tag", material: "Scrap card + string",
      keywords: ["card", "paper", "string", "twine"],
      dimensions: "{tag} cm tag",
      cutting: "Cut a tag shape from card, punch a hole, letter it by hand and tie it on.",
      quantity: 1, hours: 0.15, kg: 0.005, difficulty: 1,
    },
  },
  // ── Lights (battery only) ─────────────────────────────────────────────────
  {
    id: "kk-tealight", slot: "light", piece: "lantern", name: "LED tea light",
    blurb: "A battery tea light. The windows glow and nothing can burn.",
    roles: { main: "Glow", trim: "Case" },
    defaults: { main: "#ffc46b", trim: "#e8e0cc" },
    recipe: {
      component: "LED tea light", material: "Battery LED tea light",
      keywords: ["led", "tea light", "tealight", "battery", "glow"],
      dimensions: "1 tea light, 3.8 cm across",
      cutting: "Switch it on and set it inside. Never use a real candle.",
      quantity: 1, hours: 0, kg: 0, difficulty: 1,
    },
  },
  {
    id: "kk-fairy", slot: "light", piece: "potion", name: "Fairy lights",
    blurb: "A battery string of tiny bulbs draped across the front.",
    roles: { main: "Glow", trim: "Wire" },
    defaults: { main: "#ffd98a", trim: "#3f4a33" },
    recipe: {
      component: "Fairy lights", material: "Battery fairy-light string",
      keywords: ["fairy", "string lights", "battery", "led"],
      dimensions: "{lights} m string",
      cutting: "Tuck the battery box behind the piece and drape the string across the front.",
      quantity: 1, hours: 0.1, kg: 0, difficulty: 1,
    },
  },
];

export const PART_BY_ID: Record<string, PartDef> = Object.fromEntries(PARTS.map((p) => [p.id, p]));

export function partsForSlot(slot: Slot): PartDef[] {
  return PARTS.filter((p) => p.slot === slot);
}

export type LookParts = Record<Slot, string>;
export type LookColors = Record<Slot, PartColors>;

export interface KnickknackLook {
  parts: LookParts;
  colors: LookColors;
}

export interface Preset {
  id: KnickknackId;
  name: string;
  tagline: string;
  materials: string;
  hours: number;
  look: KnickknackLook;
}

function lookOf(parts: LookParts): KnickknackLook {
  const colors = {} as LookColors;
  for (const slot of SLOTS) {
    const def = PART_BY_ID[parts[slot]];
    colors[slot] = def ? { ...def.defaults } : { main: "#888888", trim: "#444444" };
  }
  return { parts, colors };
}

export const PRESETS: Preset[] = [
  {
    id: "manor",
    name: "Box Manor",
    tagline: "A haunted house from a moving box, with windows that really glow.",
    materials: "Moving box · cereal boxes · toilet roll · LED tea light",
    hours: 2,
    look: lookOf({ body: "kk-manor-body", top: "kk-manor-roof", decor: "kk-bats", light: "kk-tealight" }),
  },
  {
    id: "lantern",
    name: "Tin Lantern",
    tagline: "A soup can punched with stars, lit by a tea light that can't burn anything.",
    materials: "Tin can · kitchen foil · coat hanger · LED tea light",
    hours: 1.5,
    look: lookOf({ body: "kk-lantern-body", top: "kk-lantern-lid", decor: NONE, light: "kk-tealight" }),
  },
  {
    id: "pumpkin",
    name: "Newsprint Pumpkin",
    tagline: "Last week's news, pasted round a balloon and given a grin.",
    materials: "Newspaper · flour paste · paper-towel roll · LED tea light",
    hours: 2,
    look: lookOf({ body: "kk-pumpkin-body", top: "kk-pumpkin-stem", decor: "kk-cobweb", light: "kk-tealight" }),
  },
  {
    id: "potion",
    name: "Potion Bottle",
    tagline: "A soda bottle of something purple, in a coffee-sack jacket.",
    materials: "Soda bottle · coffee sack · string · wine cork",
    hours: 1,
    look: lookOf({ body: "kk-potion-body", top: "kk-potion-cork", decor: "kk-tag", light: "kk-fairy" }),
  },
];

export const PRESET_BY_ID: Record<KnickknackId, Preset> = Object.fromEntries(PRESETS.map((p) => [p.id, p])) as Record<KnickknackId, Preset>;

/** Draw order, back to front. Lights go last so a string of bulbs can drape over the front. */
export const DRAW_ORDER: readonly Slot[] = ["body", "top", "decor", "light"];

// ─── Size and place (instead of body measurements) ─────────────────────────────

export const SIZES = [
  { id: "mini", label: "Mini", heightCm: 10 },
  { id: "shelf", label: "Shelf", heightCm: 20 },
  { id: "showpiece", label: "Showpiece", heightCm: 35 },
] as const;
export type SizeId = (typeof SIZES)[number]["id"];

export const PLACES = [
  { id: "shelf", label: "Shelf" },
  { id: "desk", label: "Desk" },
  { id: "windowsill", label: "Windowsill" },
  { id: "doorstep", label: "Doorstep" },
  { id: "centrepiece", label: "Table centrepiece" },
] as const;
export type PlaceId = (typeof PLACES)[number]["id"];

/** Where a knick-knack is going and how big it should be. Exact cm override the preset. */
export interface KnickknackSize {
  preset: SizeId;
  heightCm?: number;
  widthCm?: number;
  place: PlaceId;
}

export const DEFAULT_SIZE: KnickknackSize = { preset: "shelf", place: "shelf" };
