/**
 * Pixel-art sprites. Each row is a string; each character maps to a palette color.
 * "." is transparent.
 */
export interface Sprite {
  rows: string[];
  palette: Record<string, string>;
}

export const PUMPKIN: Sprite = {
  rows: [
    "........GG........",
    "........Gg........",
    "....ooooGgoooo....",
    "..ooOOOOooOOOOoo..",
    ".ooOOhOOooOOOOOOo.",
    ".oOOhOOOooOOOOOOo.",
    "oOOOOffOOoOOffOOOo",
    "oOOOfffOoOOfffOOOo",
    "oOOOOOOOffOOOOOOOo",
    "oOOfOOOOOOOOOOfOOo",
    "oOOffffffffffffOOo",
    ".oOOfOffOOffOfOOo.",
    ".ooOOOOOooOOOOOoo.",
    "..oooooooooooooo..",
    "....oooooooooo....",
  ],
  palette: {
    G: "#4d7c0f",
    g: "#365314",
    o: "#9a3412",
    O: "#f97316",
    h: "#fdba74",
    f: "#fde047",
  },
};

export const PUMPKIN_SMALL: Sprite = {
  rows: [
    "...g...",
    ".ooGoo.",
    "oOOoOOo",
    "OhOoOOO",
    "oOOoOOo",
    ".ooooo.",
  ],
  palette: { g: "#365314", G: "#4d7c0f", o: "#9a3412", O: "#ea580c", h: "#fdba74" },
};

export const BAT: Sprite = {
  rows: [
    "x...x.x...x",
    "xx..xxx..xx",
    "xxxxxxxxxxx",
    ".xxx.x.xxx.",
    "..x.....x..",
  ],
  palette: { x: "#2b2540" },
};

export const TOMBSTONE: Sprite = {
  rows: [
    "..ssss..",
    ".sSSSSs.",
    "sSSkSSSs",
    "sSkkkSSs",
    "sSSkSSSs",
    "sSSkSSSs",
    "sSSSSSSs",
    "sSSSSSSs",
    "ssssssss",
  ],
  palette: { s: "#3f3d4a", S: "#5b5868", k: "#2a2833" },
};

/** A cardboard-box robot costume — the hero of the example design. */
export const BOXBOT: Sprite = {
  rows: [
    "......a.......",
    "......a.......",
    "...kkkkkkkk...",
    "...kCCCCCCk...",
    "...kceCCeck...",
    "...kcccccck...",
    "...kcttttck...",
    "...kkkkkkkk...",
    ".....kkkk.....",
    ".kkkkkkkkkkkk.",
    "kkcCCCCCCCCckk",
    "k.kcCecctcCk.k",
    "k.kcccccccck.k",
    "..kcttttttck..",
    "..kcccccccck..",
    "..kkkkkkkkkk..",
    "...kk....kk...",
    "...kk....kk...",
    "..kkk....kkk..",
  ],
  palette: {
    a: "#a19bb0",
    k: "#6b4a2b",
    c: "#c4935a",
    C: "#dcae76",
    t: "#ece0c4",
    e: "#f97316",
  },
};

/** 5×5 Parable mark: a stitched pumpkin. */
export const MARK: Sprite = {
  rows: [
    "..g..",
    ".oOo.",
    "OfOfO",
    "OOOOO",
    ".fff.",
  ],
  palette: { g: "#4ade80", o: "#ea580c", O: "#f97316", f: "#0a0a0f" },
};
