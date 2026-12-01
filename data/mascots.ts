/**
 * Original 12x12 pixel mascots for the character-inspired themes. Each row is
 * 12 characters; "." is transparent and every other character is looked up in
 * the mascot's palette.
 */
export type MascotName = "heart" | "spark" | "flame" | "snow" | "spider";

export interface Mascot {
  palette: Record<string, string>;
  rows: string[];
}

export const MASCOTS: Record<MascotName, Mascot> = {
  heart: {
    palette: { d: "#b0146d", p: "#ff4fa3", l: "#ffc2e2", k: "#3a0a24" },
    rows: [
      "............",
      "..ddd..ddd..",
      ".dpppddpppd.",
      "dplppppppppd",
      "dpllpppppppd",
      "dppkppppkppd",
      "dppkppppkppd",
      ".dpppkkpppd.",
      "..dppppppd..",
      "...dppppd...",
      "....dppd....",
      ".....dd.....",
    ],
  },
  spark: {
    palette: { o: "#a66a00", y: "#ffd400", k: "#2b2118" },
    rows: [
      "....ooooooo.",
      "...oyyyyyo..",
      "..oyyyyyo...",
      ".oykyykyo...",
      "oyyyyyyyoooo",
      "ooooyyyyyyyo",
      "...oyyyyyyo.",
      "..oyyyyyo...",
      ".oyyyyoo....",
      ".oyyyo......",
      "oyyoo.......",
      "ooo.........",
    ],
  },
  flame: {
    palette: { o: "#a83200", f: "#ff7a00", y: "#ffd60a", k: "#3b1500" },
    rows: [
      "......o.....",
      ".....ofo....",
      "..o..offo...",
      ".ofo.offfo..",
      ".offoofffo..",
      "offfffffffo.",
      "offyyfyyffo.",
      "offykyykyfo.",
      "offyyyyyyfo.",
      ".offyyyyffo.",
      "..offffffo..",
      "...oooooo...",
    ],
  },
  snow: {
    palette: { b: "#3f8fd1", w: "#ffffff", k: "#17324d", n: "#ff9f1c", s: "#8a6fd1" },
    rows: [
      "....bbbb....",
      "...bwwwwb...",
      "..bwwwwwwb..",
      "..bwkwwkwb..",
      "..bwwnnwwb..",
      "...bwwwwb...",
      "..ssssssss..",
      ".bwwwwwwwsb.",
      "bwwwwwwwwwwb",
      "bwwwwwwwwwwb",
      ".bwwwwwwwwb.",
      "..bbbbbbbb..",
    ],
  },
  spider: {
    palette: { k: "#0a1230", r: "#e23636", w: "#ffffff" },
    rows: [
      "k..........k",
      ".k...kk...k.",
      "..k.krrk.k..",
      "kk.krrrrk.kk",
      "..krwrrwrk..",
      "kkkrwrrwrkkk",
      "..krrrrrrk..",
      "kk.krrrrk.kk",
      "..k.krrk.k..",
      ".k...kk...k.",
      "k..........k",
      "............",
    ],
  },
};
