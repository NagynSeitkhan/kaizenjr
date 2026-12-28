// Tiny pictures written as colored blocks. "P4,2,10,6" is a deep pink rectangle at
// 4,2 that's 10 wide and 6 high, "w@8,8,4" is a white circle around 8,8, and a dot
// instead of a color erases. The dark line around everything is added here, so all
// of them match.
const COLORS: Record<string, string> = {
  k: "#22124d", w: "#ffffff", e: "#cfc8e6", E: "#756b9c", l: "#ffd3e6", p: "#ff9cc8", P: "#ff4f9e", r: "#e5404f", o: "#ff9a4d", y: "#ffd45c", c: "#fff1d6",
  g: "#74cc8b", G: "#2f8f57", m: "#b8f0d8", b: "#8fd3ff", B: "#2f86dc", v: "#c3aaf5", V: "#7a52d1", t: "#ecc48e", n: "#c0834a", N: "#7f4d2a",
};
export interface Picture {
  w: number;
  h: number;
  paths: { color: string; d: string }[];
}
export function draw(w: number, h: number, art: string, { bare = false, colors = {} as Record<string, string> } = {}): Picture {
  const W = w + 2;
  const H = h + 2;
  const grid: string[] = Array(W * H).fill("");
  const dot = (x: number, y: number, c: string) => {
    if (x >= 0 && y >= 0 && x < w && y < h) grid[(y + 1) * W + x + 1] = c === "." ? "" : (colors[c] ?? COLORS[c]);
  };
  for (const part of art.trim().split(/\s+/)) {
    const c = part[0];
    if (part[1] === "@") {
      const [cx, cy, r] = part.slice(2).split(",").map(Number);
      for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + r * 0.4) dot(x, y, c);
    } else {
      const [x, y, ww, hh] = part.slice(1).split(",").map(Number);
      for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) dot(i, j, c);
    }
  }
  if (!bare) {
    const full = grid.map(Boolean);
    full.forEach((on, i) => {
      const x = i % W;
      if (!on && ((x > 0 && full[i - 1]) || (x < W - 1 && full[i + 1]) || full[i - W] || full[i + W])) grid[i] = COLORS.k;
    });
  }
  const paths = new Map<string, string>();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; ) {
      const c = grid[y * W + x];
      let n = 1;
      while (x + n < W && grid[y * W + x + n] === c) n++;
      if (c) paths.set(c, `${paths.get(c) ?? ""}M${x - 1} ${y - 1}h${n}v1h-${n}z`);
      x += n;
    }
  return { w, h, paths: [...paths].map(([color, d]) => ({ color, d })) };
}

// The squad when they're small enough for the room.
const BACK: Record<string, string> = {
  long: "12,12,16,14", bob: "12,12,16,7", tails: "10,14,4,9 116,14,4,9", pony: "115,8,5,12 114,18,4,5", buns: "1@3,9,3 1@16,9,3",
};
const GIRLS = [
  { color: "#ff5fa2", hair: "#3b2430", skin: "#ffe0cf", back: "long" },
  { color: "#3d9be6", hair: "#efc765", skin: "#fbd9c3", back: "bob" },
  { color: "#3fae5e", hair: "#33292b", skin: "#f3c9a8", back: "tails" },
  { color: "#8f61de", hair: "#7a4a32", skin: "#ffe0cf", back: "pony" },
  { color: "#f0ab1f", hair: "#a8532f", skin: "#fbd9c3", back: "buns" },
];
const HATS = {
  party: " y9,0,2,2 k8,2,4,1 39,2,2,1 k7,3,6,2 38,3,4,2 k6,5,8,2 y7,5,6,2 k5,7,10,2 36,7,8,2",
  // A saukele: a tall hat with gold, white fur at the bottom and beads at the sides.
  nauryz: " w9,0,2,2 k7,2,6,2 r8,2,4,2 k6,4,8,2 y7,4,6,1 r7,5,6,1 k5,6,10,2 r6,6,8,1 y6,7,8,1 k3,8,14,3 w4,8,12,2 y3,11,1,2 r3,13,1,1 y3,14,1,1 y16,11,1,2 r16,13,1,1 y16,14,1,1 y8,23,4,1 y9,24,2,1",
};
export function smallGirl(who: string, asleep: boolean, hat: "party" | "nauryz" | null = null): Picture {
  const girl = GIRLS[Number(who.slice(1))] ?? GIRLS[0];
  const eyes = asleep ? "k5,16,4,1 k11,16,4,1" : "k5,14,3,4 k12,14,3,4 w5,14,1,2 w12,14,1,2 36,17,2,1 313,17,2,1";
  return draw(20, 31, `w5,0,3,9 w12,0,3,9 l6,2,1,6 l13,2,1,6 ${BACK[girl.back]} 1@9.5,13,7 23,13,14,6 24,19,12,1 13,9,14,4 12,11,2,5 116,11,2,5 23,13,2,1 1${"9,12,2,2"} ${eyes} p4,18,2,1 p14,18,2,1 36,21,8,5 35,25,10,2 w8,21,4,1 24,22,2,4 214,22,2,4 27,27,2,2 211,27,2,2 w6,29,3,2 w11,29,3,2${hat ? HATS[hat] : ""}`, {
    colors: { "1": girl.hair, "2": girl.skin, "3": girl.color },
  });
}
