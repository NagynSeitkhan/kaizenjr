import { draw, type Picture } from "@/lib/pixels";

// The pixel room. Every full day is one pick from ITEMS, and some letters bring a
// gift. Positions are in room pixels. New things can go anywhere in the list.
export const ROOM = "room"; // its row in FunSave
export const WIDTH = 240;
export const HEIGHT = 150;
export const WALL = 88; // where the floor starts
export const GLASS = { x: 103, y: 22, w: 34, h: 30 }; // the window
export const POSTER = { w: 28, h: 20 }; // the photo inside its frame

export type Kind = "floor" | "small" | "wall" | "rug" | "paper" | "ground";
export interface Item {
  id: string;
  name: string;
  kind: Kind;
  w: number;
  h: number;
  art: string; // for paper and ground: the CSS background, in --u
  at: [number, number];
  glow?: [color: string, x: number, y: number, wide: number, high?: number];
  bare?: boolean;
  gift?: string; // only from a letter: how to get it
  free?: boolean; // comes with the room
  prize?: boolean; // only from the claw machine
  guest?: boolean; // only there on a party day (lib/parties.ts), never saved
}
const it = (kind: Kind, id: string, name: string, w: number, h: number, at: [number, number], art: string, more: Partial<Item> = {}): Item => ({ kind, id, name, w, h, at, art, ...more });

export const ITEMS: Item[] = [
  // On the floor
  it("floor", "bed", "Bed", 48, 27, [18, 78], "n0,0,5,27 t1,1,3,3 n44,11,4,16 w5,14,39,8 P18,11,26,11 l18,11,4,11 p24,14,3,3 p32,16,3,3 p39,13,3,3 w6,9,12,7 e6,15,12,1 N5,22,39,3"),
  it("floor", "sofa", "Pink sofa", 42, 22, [101, 80], "p3,0,36,12 P20,1,2,14 p0,7,6,12 p36,7,6,12 l6,10,14,5 l22,10,14,5 P6,15,30,4 P0,17,6,2 P36,17,6,2 N3,19,3,3 N36,19,3,3"),
  it("floor", "desk", "Study desk", 38, 25, [184, 76], "t0,11,38,3 n2,14,3,11 n33,14,3,11 n22,14,11,8 y26,17,3,1 E9,1,15,9 b10,2,13,7 w11,3,5,1 w11,5,8,1 e7,10,19,1 r29,6,4,5 y30,1,1,5 G32,2,1,4"),
  it("floor", "shelf", "Bookshelf", 25, 42, [204, 60], "n0,0,25,42 N2,2,21,8 N2,12,21,8 N2,22,21,8 N2,32,21,8 r3,3,3,7 y6,4,2,6 B8,3,3,7 g12,5,2,5 P15,3,3,7 v18,4,3,6 b3,13,3,7 o6,12,3,8 l10,17,6,3 w17,13,2,7 V19,14,3,6 g3,24,4,6 y8,23,2,7 r10,24,3,6 e15,26,6,4 P4,33,2,7 b6,34,3,6 c9,33,3,7 V13,37,8,3"),
  it("floor", "chair", "Armchair", 22, 23, [156, 84], "V4,0,14,13 v6,2,10,8 V0,8,5,12 V17,8,5,12 v5,12,12,4 V5,16,12,4 N2,20,3,3 N17,20,3,3"),
  it("floor", "beanbag", "Beanbag", 20, 15, [104, 100], "m@9.5,8,7 m0,8,20,6 g1,13,18,2 m2,6,16,4 w6,3,3,2"),
  it("floor", "table", "Tea table", 26, 13, [106, 102], "c0,4,26,3 t0,6,26,1 n3,7,2,6 n21,7,2,6 w5,1,4,3 P6,1,2,1 w15,0,6,4 e21,1,1,2 B16,1,4,1"),
  it("floor", "tv", "TV and console", 36, 29, [96, 70], "k1,0,34,18 b3,2,30,14 g3,12,30,4 y25,4,4,4 w7,5,8,2 r14,10,3,3 E16,18,4,2 n0,20,36,6 N2,22,14,3 N20,22,14,3 w5,23,4,1 k24,23,6,1 N2,26,3,3 N31,26,3,3"),
  it("floor", "piano", "Keyboard", 38, 21, [22, 84], "k0,3,38,6 w2,6,34,4 k5,6,1,2 k8,6,1,2 k13,6,1,2 k16,6,1,2 k19,6,1,2 k24,6,1,2 k27,6,1,2 k32,6,1,2 P3,4,3,1 y8,4,2,1 b12,4,2,1 E6,10,2,11 E30,10,2,11 E6,15,26,1 w14,0,10,3"),
  it("floor", "vending", "Vending machine", 24, 42, [165, 60], "r0,0,24,40 w2,2,20,4 r4,3,3,2 r9,3,3,2 r14,3,3,2 b2,8,14,23 P4,10,2,5 y8,10,2,5 g12,10,2,5 o4,17,2,5 V8,17,2,5 r12,17,2,5 w2,15,14,1 w2,22,14,1 B4,24,2,5 l8,24,2,5 m12,24,2,5 w18,9,4,6 k18,18,4,2 k3,34,12,4 N2,40,4,2 N18,40,4,2", { glow: ["#ff9fae", 12, 18, 34] }),
  it("floor", "plant", "Big plant", 19, 32, [14, 70], "G9,8,2,14 g@5,8,4 g@14,6,4 g@9,3,3 G@4,14,3 G@15,13,3 g8,10,4,4 w4,21,11,3 P5,24,9,8 l6,24,2,8"),
  it("floor", "vanity", "Mirror table", 28, 37, [49, 66], "c4,0,20,18 b6,2,16,14 w8,4,2,6 w10,3,1,4 y4,2,1,2 y4,8,1,2 y23,2,1,2 y23,8,1,2 l0,18,28,4 P0,21,28,1 l1,22,4,15 l23,22,4,15 l5,22,18,5 y13,24,2,1 r8,15,2,3 V19,15,3,3", { glow: ["#ffe7b0", 14, 9, 26] }),
  it("floor", "fridge", "Mini fridge", 18, 28, [212, 74], "m0,0,18,26 w1,1,3,8 g0,10,18,1 E14,4,1,4 E14,13,1,5 r5,14,3,3 y9,18,2,2 P4,20,2,2 N1,26,4,2 N13,26,4,2"),
  it("floor", "drums", "Drum kit", 36, 27, [102, 74], "r@18,18,8 w@18,18,5.6 P@18,18,1.6 y1,4,11,2 E6,6,1,21 y25,2,11,2 E30,4,1,23 b8,5,9,5 w8,5,9,1 b20,5,9,5 w20,5,9,1"),
  it("floor", "tree", "Snowy tree", 26, 42, [199, 62], "N11,34,4,8 G2,26,22,9 G4,17,18,9 G6,9,14,8 G9,4,8,5 w2,26,6,2 w14,26,6,2 w5,17,5,2 w15,17,5,2 w8,9,4,2 r7,30,2,2 y17,31,2,2 b11,28,2,2 P9,20,2,2 y15,22,2,2 r12,12,2,2 y12,0,2,5 y10,2,6,1", { glow: ["#ffe08a", 13, 20, 30] }),
  // Small things. They can also stand on top of the furniture
  it("small", "bunny", "Plush bunny", 12, 17, [33, 74], "w2,0,3,7 w7,0,3,7 l3,1,1,5 l8,1,1,5 w1,6,10,6 k3,8,1,2 k8,8,1,2 p5,10,2,1 w2,12,8,5 l4,13,4,3"),
  it("small", "boba", "Boba tea", 8, 15, [113, 92], "P5,0,1,5 w0,4,8,2 t1,6,6,8 n1,8,6,6 k2,11,1,1 k4,12,1,1 k5,10,1,1 k2,13,1,1 k5,13,1,1"),
  it("small", "radio", "Boombox", 18, 12, [12, 115], "E4,0,10,1 E4,1,1,2 E13,1,1,2 P0,3,18,9 k@4,8,2.4 e@4,8,1 k@13,8,2.4 e@13,8,1 y7,5,4,2 w7,9,1,1 w9,9,1,1", { free: true }),
  it("small", "cactus", "Cactus", 11, 15, [63, 72], "g4,1,4,9 g0,4,2,3 g1,6,4,2 g9,2,2,3 g7,4,3,2 P5,0,2,1 w5,3,1,1 w6,6,1,1 o2,10,8,5 y2,10,8,1"),
  it("small", "cake", "Strawberry cake", 14, 13, [109, 90], "r6,0,3,3 G7,0,1,1 w1,3,12,3 l1,6,12,2 w1,8,12,2 e0,11,14,1 E5,12,4,1 r2,4,1,1 r11,4,1,1"),
  it("small", "books", "Pile of books", 15, 11, [70, 114], "B1,0,11,3 w10,1,2,1 r0,4,14,3 w12,5,2,1 y2,8,13,3 w13,9,2,1"),
  it("small", "globe", "Globe", 12, 16, [183, 66], "b@5.5,5.5,5 g2,3,4,3 g6,6,3,3 g3,8,2,1 y5,11,2,2 y11,2,1,7 n2,13,8,3"),
  it("small", "cat", "Sleepy cat", 18, 10, [140, 112], "o2,3,15,7 o0,1,7,7 o0,0,2,2 o5,0,2,2 k1,4,2,1 k4,4,2,1 p3,5,1,1 y8,3,1,3 y11,3,1,3 y14,3,1,3 o15,1,2,4 w2,8,3,2"),
  // Lights
  it("floor", "lamp", "Floor lamp", 15, 42, [74, 61], "y3,0,9,3 y1,3,13,8 c4,2,3,8 E7,11,1,28 E3,39,9,3", { glow: ["#ffdf8a", 7, 7, 40] }),
  it("wall", "neon", "Neon heart", 21, 18, [29, 20], "P2,0,6,2 P13,0,6,2 P0,2,2,6 P19,2,2,6 P8,2,2,2 P11,2,2,2 P9,3,3,2 P2,8,2,2 P17,8,2,2 P4,10,2,2 P15,10,2,2 P6,12,2,2 P13,12,2,2 P8,14,5,2 l3,1,4,1 l14,1,4,1", { glow: ["#ff6fb3", 10, 8, 38], bare: true }),
  it("wall", "strings", "String lights", 66, 12, [29, 2], "k0,0,3,1 k3,1,5,1 k8,2,6,1 k14,3,8,1 k22,2,6,1 k28,1,5,1 k33,0,3,1 k36,1,5,1 k41,2,6,1 k47,3,8,1 k55,2,5,1 k60,1,6,1 y4,2,3,4 P12,3,3,4 b20,3,3,4 y27,2,3,4 g37,2,3,4 P45,3,3,4 y53,3,3,4 b61,2,3,4", { glow: ["#ffe39a", 33, 5, 46, 20], bare: true }),
  it("wall", "disco", "Disco ball", 17, 27, [112, 0], "E8,0,1,11 e@8,18,8 w4,12,3,3 w9,14,3,3 b5,18,3,3 P11,18,3,3 w6,22,3,2 v2,17,2,3 y10,22,3,2", { glow: ["#c9b2ff", 8, 18, 60] }),
  it("small", "lava", "Lava lamp", 9, 19, [185, 64], "E3,0,3,2 v2,2,5,3 v1,5,7,8 P3,4,3,3 P2,8,4,4 P5,12,2,1 E2,13,5,2 E1,15,7,4", { glow: ["#ff7fd0", 4, 8, 26] }),
  it("wall", "lantern", "Paper lantern", 17, 23, [181, 0], "E8,0,1,6 r5,5,7,1 c1,7,15,10 c3,6,11,12 o1,9,15,1 o1,12,15,1 o1,15,15,1 r5,18,7,1 r8,19,1,4", { glow: ["#ffc27a", 8, 12, 40] }),
  // On the wall
  it("wall", "poster-bunny", "Bunny poster", 18, 24, [26, 28], "l0,0,18,24 w5,3,3,8 w10,3,3,8 w4,10,10,8 k6,13,1,2 k11,13,1,2 P8,16,2,1 P3,20,12,2"),
  it("wall", "poster-stage", "Concert poster", 18, 24, [59, 28], "V0,0,18,24 y4,0,2,8 y12,0,2,8 k0,14,18,10 w4,10,2,5 P8,8,2,7 b12,10,2,5 P2,17,1,3 y6,18,1,3 b10,17,1,3 P14,18,1,3 w4,22,10,1"),
  it("wall", "poster-star", "Star poster", 18, 24, [182, 26], "B0,0,18,24 y8,3,2,14 y3,8,12,3 y5,6,8,7 y4,13,3,3 y11,13,3,3 w3,20,12,1 b2,3,1,1 b15,5,1,1"),
  it("wall", "poster-space", "Space poster", POSTER.w + 2, POSTER.h + 2, [146, 14], "w0,0,30,22 k1,1,28,20 c@20,9,5 w4,5,1,1 w9,12,1,1 w13,4,1,1 w25,17,1,1 w6,17,1,1 V1,16,10,5 P1,19,28,2", { free: true }),
  it("wall", "clock", "Round clock", 15, 15, [163, 22], "P@7,7,7 w@7,7,5 k7,3,1,5 k7,7,4,1"),
  it("wall", "flags", "Party flags", 60, 11, [150, 4], "k0,0,60,1 P2,1,8,3 P3,4,6,2 P5,6,2,2 y14,1,8,3 y15,4,6,2 y17,6,2,2 b26,1,8,3 b27,4,6,2 b29,6,2,2 g38,1,8,3 g39,4,6,2 g41,6,2,2 v50,1,8,3 v51,4,6,2 v53,6,2,2", { bare: true }),
  it("wall", "records", "Records on the wall", 36, 11, [165, 30], "k@5,5,5 P@5,5,1.5 k@17,5,5 y@17,5,1.5 k@29,5,5 b@29,5,1.5"),
  it("wall", "guitar", "Guitar on the wall", 13, 36, [219, 20], "N5,0,3,4 n6,4,1,14 t2,17,9,6 t1,23,11,11 t3,21,7,4 k@6,25,2 N3,30,7,1 r1,31,2,2"),
  it("wall", "wallshelf", "Little shelf", 28, 12, [40, 38], "g3,0,4,4 o3,4,4,4 r11,2,2,6 y13,1,3,7 B16,3,2,5 w21,3,5,5 P22,4,3,2 n0,8,28,2 N3,10,2,2 N23,10,2,2"),
  // Rugs
  it("rug", "rug-heart", "Heart rug", 42, 22, [98, 106], "P@11,8,8 P@30,8,8 P11,3,20,12 P5,11,32,4 P9,14,24,3 P14,16,14,3 P18,18,6,3 p@11,7,3 p10,4,6,2"),
  it("rug", "rug-round", "Rainbow rug", 58, 20, [90, 108], "r6,0,46,20 r2,3,54,14 r0,6,58,8 y8,3,42,14 y5,6,48,8 g11,5,36,10 b14,7,30,6"),
  it("rug", "rug-check", "Checkered rug", 48, 20, [96, 108], "w0,0,48,20 k0,0,8,5 k16,0,8,5 k32,0,8,5 k8,5,8,5 k24,5,8,5 k40,5,8,5 k0,10,8,5 k16,10,8,5 k32,10,8,5 k8,15,8,5 k24,15,8,5 k40,15,8,5"),
  // Wallpapers and floors
  it("paper", "paper-stripes", "Candy stripes", 0, 0, [0, 0], "repeating-linear-gradient(90deg, #ffc9e0 0 calc(var(--u) * 6), #ffe3ef 0 calc(var(--u) * 12))"),
  it("paper", "paper-stars", "Night sky", 0, 0, [0, 0], "radial-gradient(calc(var(--u) * 1) at 25% 30%, #ffe08a 98%, transparent) 0 0 / calc(var(--u) * 20) calc(var(--u) * 20), radial-gradient(calc(var(--u) * .7) at 75% 70%, #fff 98%, transparent) 0 0 / calc(var(--u) * 20) calc(var(--u) * 20), #3a2f86"),
  it("paper", "paper-mint", "Mint squares", 0, 0, [0, 0], "repeating-linear-gradient(90deg, rgba(255, 255, 255, .55) 0 calc(var(--u) * 5), transparent 0 calc(var(--u) * 10)), repeating-linear-gradient(rgba(255, 255, 255, .55) 0 calc(var(--u) * 5), transparent 0 calc(var(--u) * 10)), #9fe3c6"),
  it("ground", "ground-check", "Pink tiles", 0, 0, [0, 0], "conic-gradient(#ff9cc8 25%, #fff 0 50%, #ff9cc8 0 75%, #fff 0) 0 0 / calc(var(--u) * 16) calc(var(--u) * 12)"),
  it("ground", "ground-dark", "Dark wood", 0, 0, [0, 0], "repeating-linear-gradient(#4d2b2f 0 calc(var(--u) * 6), #3a1f26 0 calc(var(--u) * 7))"),
  it("ground", "ground-grass", "Grass", 0, 0, [0, 0], "radial-gradient(calc(var(--u) * 1) at 20% 30%, #fff 98%, transparent) 0 0 / calc(var(--u) * 26) calc(var(--u) * 14), radial-gradient(calc(var(--u) * 1) at 70% 80%, #ffd45c 98%, transparent) 0 0 / calc(var(--u) * 26) calc(var(--u) * 14), #7fcf7f"),
  // From letters
  it("small", "mic", "Gold microphone", 9, 21, [170, 92], "y@4,4,4 c2,2,2,2 o1,6,7,1 E3,9,3,8 k1,17,7,4", { gift: "Do Part 3 of speaking" }),
  it("small", "trophy", "Week trophy", 15, 19, [208, 46], "y3,0,9,9 y0,1,3,5 .1,2,2,3 y12,1,3,5 .12,2,2,3 c5,1,2,6 y5,9,5,2 o6,11,3,3 N3,14,9,5 y5,16,5,1", { gift: "Come back 7 days in a row" }),
  it("small", "typewriter", "Typewriter", 20, 14, [191, 72], "w5,0,10,6 e7,2,6,1 e7,4,4,1 k1,5,18,2 b2,7,16,3 b0,10,20,4 w3,8,2,1 w6,8,2,1 w9,8,2,1 w12,8,2,1 w15,8,2,1 w4,11,2,1 w7,11,2,1 w10,11,2,1 w13,11,2,1", { gift: "Finish an essay" }),
  it("small", "moon", "Moon lamp", 15, 18, [82, 68], "c@7,7,7 y3,4,3,3 y9,3,2,2 y8,9,4,3 y4,11,2,1 n3,14,9,4", { glow: ["#fff0b8", 7, 7, 36], gift: "Go to bed on time" }),
  it("small", "dictionary", "Giant dictionary", 21, 16, [38, 110], "B0,0,21,16 w17,1,3,14 e18,1,1,14 b1,1,2,14 y6,4,8,2 y6,8,8,1 y6,10,5,1", { gift: "Learn 10 words" }),
  // From the claw machine
  it("small", "plush-blue", "Night plush", 16, 20, [25, 106], "k@7.5,7,7 c2,6,12,7 c4,13,8,1 k2,4,12,2 k2,6,2,2 k12,6,2,2 w3,8,4,4 w9,8,4,4 B4,8,3,4 B9,8,3,4 k5,9,1,2 k10,9,1,2 P7,12,2,1 B5,14,6,5 w5,16,6,1 c3,15,2,2 c11,15,2,2 k5,19,2,1 k9,19,2,1 k0,7,2,10 k14,7,2,10", { prize: true }),
  it("small", "plush-sunny", "Sunny plush", 16, 20, [52, 106], "k@7.5,7,7 c2,6,12,7 c4,13,8,1 k2,4,12,2 k2,6,2,2 k12,6,2,2 w3,8,4,4 w9,8,4,4 y4,8,3,4 y9,8,3,4 k5,9,1,2 k10,9,1,2 P7,12,2,1 y5,14,6,5 w5,16,6,1 c3,15,2,2 c11,15,2,2 k5,19,2,1 k9,19,2,1 k@2,2,2 k@13,2,2", { prize: true }),
  it("small", "plush-violet", "Drama plush", 16, 20, [79, 106], "r@7.5,7,7 c2,6,12,7 c4,13,8,1 r2,4,12,2 r2,6,2,2 r12,6,2,2 w3,8,4,4 w9,8,4,4 V4,8,3,4 V9,8,3,4 k5,9,1,2 k10,9,1,2 P7,12,2,1 V5,14,6,5 w5,16,6,1 c3,15,2,2 c11,15,2,2 k5,19,2,1 k9,19,2,1 r13,1,3,3 r14,4,2,9 w13,3,2,1", { prize: true }),
  it("small", "plush-pink", "Sweet plush", 16, 20, [106, 106], "P@7.5,7,7 c2,6,12,7 c4,13,8,1 P2,4,12,2 P2,6,2,2 P12,6,2,2 w3,8,4,4 w9,8,4,4 P4,8,3,4 P9,8,3,4 k5,9,1,2 k10,9,1,2 P7,12,2,1 w5,14,6,5 w5,16,6,1 c3,15,2,2 c11,15,2,2 k5,19,2,1 k9,19,2,1 P0,6,2,8 P14,6,2,8 o0,5,2,2 o14,5,2,2", { prize: true }),
  it("small", "plush-orange", "Champion plush", 16, 20, [133, 106], "o@7.5,7,7 c2,6,12,7 c4,13,8,1 o2,4,12,2 o2,6,2,2 o12,6,2,2 w3,8,4,4 w9,8,4,4 g4,8,3,4 g9,8,3,4 k5,9,1,2 k10,9,1,2 P7,12,2,1 G5,14,6,5 w5,16,6,1 c3,15,2,2 c11,15,2,2 k5,19,2,1 k9,19,2,1 o0,7,2,10 o14,7,2,10 o1,0,3,3 o12,0,3,3", { prize: true }),
  it("small", "plush-bun", "Bun plush", 16, 21, [160, 106], "b3,0,3,8 b10,0,3,8 l4,1,1,6 l11,1,1,6 b@7.5,11,6 w4,9,3,4 w9,9,3,4 B5,9,2,4 B9,9,2,4 k5,10,1,2 k10,10,1,2 P7,13,2,1 b4,16,8,5 l6,17,4,3", { prize: true }),
  it("small", "plush-berry", "Strawberry plush", 15, 16, [34, 112], "r1,4,13,6 r2,10,11,2 r4,12,7,2 r6,14,3,2 G2,2,11,2 G4,4,2,2 G9,4,2,2 G7,0,1,2 y3,7,1,1 y11,7,1,1 y6,12,1,1 y9,11,1,1 k4,8,1,2 k10,8,1,2 P7,9,1,1", { prize: true }),
  it("small", "plush-star", "Star plush", 17, 16, [61, 112], "y7,0,3,3 y6,3,5,2 y0,5,17,3 y2,8,13,2 y3,10,11,3 y2,13,4,3 y11,13,4,3 k6,7,1,2 k10,7,1,2 P8,9,1,1 p4,9,1,1 p12,9,1,1", { prize: true }),
  it("small", "plush-penguin", "Penguin plush", 14, 17, [88, 112], "B@6.5,6.5,6 B1,7,12,8 w3,5,8,9 w3,4,3,2 w8,4,3,2 k4,6,1,2 k9,6,1,2 o6,8,2,1 b0,8,1,5 b13,8,1,5 o3,15,3,2 o8,15,3,2", { prize: true }),
  it("small", "plush-mushroom", "Mushroom plush", 17, 16, [115, 112], "r2,1,13,7 r0,4,17,4 r5,0,7,1 w3,2,3,3 w11,3,3,3 w7,5,3,2 c4,8,9,7 k6,10,1,2 k10,10,1,2 P8,12,1,1 c5,15,7,1", { prize: true }),
  it("small", "plush-ghost", "Ghost plush", 14, 17, [142, 112], "w@6.5,6.5,6 w1,7,12,8 w1,15,3,2 w6,15,2,2 w10,15,3,2 k4,6,1,3 k9,6,1,3 p2,9,2,1 p10,9,2,1 k6,9,2,2", { prize: true }),
  it("small", "plush-gold", "Golden bunny", 16, 21, [199, 104], "y3,0,3,8 y10,0,3,8 c4,1,1,6 c11,1,1,6 y@7.5,11,6 w4,9,3,4 w9,9,3,4 o5,9,2,4 o9,9,2,4 k5,10,1,2 k10,10,1,2 P7,13,2,1 y4,16,8,5 c6,17,4,3 w1,3,1,1 w14,6,1,1", { prize: true, glow: ["#ffe08a", 8, 11, 26] }),
  it("floor", "arcade", "Arcade machine", 24, 43, [168, 62], "V2,0,20,41 y4,1,16,5 P6,2,3,3 P11,2,3,3 k4,8,16,13 g6,17,3,2 r12,11,2,2 y15,14,2,2 b6,10,3,2 v0,22,24,6 k5,20,1,3 r4,19,3,2 y13,24,2,2 P17,24,2,2 V2,28,20,13 y10,33,4,5 k3,41,4,2 k17,41,4,2", { glow: ["#b89aff", 12, 14, 36], gift: "Finish the exam" }),
];
// What comes for a party and leaves after it.
const GUESTS: Item[] = [
  it("floor", "party-cake", "Birthday cake", 32, 34, [104, 114], "y8,0,1,2 y15,0,1,2 y22,0,1,2 P8,2,1,5 b15,2,1,5 g22,2,1,5 w6,7,20,3 l6,10,20,4 w8,10,2,2 w13,10,2,1 w19,10,2,2 r10,6,2,2 r19,6,2,2 w3,14,26,3 p3,17,26,5 w6,17,2,2 w12,17,2,3 w18,17,2,1 w24,17,2,2 r5,13,2,2 r25,13,2,2 e1,22,30,1 c0,23,32,4 P0,26,32,1 n3,27,3,7 n26,27,3,7", { guest: true, glow: ["#ffdf8a", 15, 3, 34] }),
  it("floor", "party-balloons", "Balloons", 21, 46, [146, 58], "E5,12,1,30 E15,11,1,31 E10,20,1,22 P@5,6,5.4 l3,3,2,3 y@15,5,5.2 w13,2,2,3 b@10,15,5.4 w8,12,2,3 V7,41,7,5", { guest: true }),
  it("wall", "party-flags", "Party flags", 60, 11, [90, 4], "k0,0,60,1 P2,1,8,3 P3,4,6,2 P5,6,2,2 y14,1,8,3 y15,4,6,2 y17,6,2,2 b26,1,8,3 b27,4,6,2 b29,6,2,2 g38,1,8,3 g39,4,6,2 g41,6,2,2 v50,1,8,3 v51,4,6,2 v53,6,2,2", { guest: true }),
  it("floor", "nauryz-table", "Table with baursak", 50, 21, [94, 126], "o4,2,3,3 o8,1,3,3 o12,2,3,3 t6,0,3,2 t10,0,3,2 o6,4,4,2 o11,4,3,2 B3,5,14,2 w5,7,10,3 b8,8,4,1 r21,3,9,5 y21,5,9,1 r19,4,2,2 r30,4,2,1 r24,2,3,1 y25,1,1,1 w35,6,11,4 b35,8,11,1 c36,5,9,1 w23,8,5,2 r0,10,50,3 y2,11,2,1 y8,11,2,1 y14,11,2,1 y20,11,2,1 y26,11,2,1 y32,11,2,1 y38,11,2,1 y44,11,2,1 n1,13,48,2 n5,15,4,6 n41,15,4,6", { guest: true }),
  it("wall", "nauryz-dombra", "Dombra", 12, 44, [82, 20], "N4,0,4,3 E3,1,1,1 E8,1,1,1 n5,3,2,22 t@5.5,33,5.4 t3,25,6,6 t2,28,8,4 N5,33,2,2 N4,39,4,1 y3,30,1,1 y8,30,1,1 w5,4,1,34", { guest: true }),
  it("small", "nauryz-tulips", "Tulips", 15, 21, [66, 118], "G3,6,1,7 G7,5,1,8 G11,6,1,7 g1,9,2,3 g12,9,2,3 r1,1,5,5 r6,0,4,5 y9,2,5,4 o2,0,1,2 o4,0,1,2 .3,0,1,1 w3,13,9,7 B3,15,9,2 y5,15,1,1 y9,15,1,1", { guest: true }),
];
const BY_ID = new Map([...ITEMS, ...GUESTS].map((i) => [i.id, i]));
export const itemOf = (id: string) => BY_ID.get(id);
const drawn = new Map<string, Picture>();
export function pictureOf(i: Item): Picture {
  if (!drawn.has(i.id)) drawn.set(i.id, draw(i.w, i.h, i.art, { bare: i.bare }));
  return drawn.get(i.id)!;
}

// NASA’s photo of today, in the frame. The colors come one after another, 6 letters each.
export function hangPhoto(cells: string | null | undefined) {
  if (!cells || !new RegExp(`^[\\da-f]{${POSTER.w * POSTER.h * 6}}$`).test(cells)) return;
  const [w, h] = [POSTER.w + 2, POSTER.h + 2];
  const paths = new Map([
    ["#22124d", `M0 -1h${w}v${h + 2}h-${w}zM-1 0h${w + 2}v${h}h-${w + 2}z`],
    ["#ffffff", `M0 0h${w}v${h}h-${w}z`],
  ]);
  for (let y = 0; y < POSTER.h; y++)
    for (let x = 0; x < POSTER.w; ) {
      const at = (i: number) => cells.slice((y * POSTER.w + i) * 6, (y * POSTER.w + i + 1) * 6);
      let n = 1;
      while (x + n < POSTER.w && at(x + n) === at(x)) n++;
      const color = `#${at(x).toUpperCase()}`; // so black and white here aren’t the frame’s
      paths.set(color, `${paths.get(color) ?? ""}M${x + 1} ${y + 1}h${n}v1h-${n}z`);
      x += n;
    }
  drawn.set("poster-space", { w, h, paths: [...paths].map(([color, d]) => ({ color, d })) });
}

export interface Placed {
  id: string;
  x: number;
  y: number;
  flip: boolean;
}
// How the room looks, or looked in some month.
export interface Inside {
  paper: string;
  ground: string;
  placed: Placed[];
}
export interface Room extends Inside {
  v: 4; // see app/api/fun/[key]/route.ts
  own: string[]; // picked, gifts aren't in here
  months: Record<string, Inside>; // by month, how it was after the last change
}
const clamp = (n: number, low: number, high: number) => Math.min(Math.max(n, low), Math.max(low, high));
// Pictures stay on the wall and furniture stays on the floor.
export function inside(i: Item, x: number, y: number): { x: number; y: number } {
  const [low, high] = i.kind === "wall" ? [0, WALL - i.h] : i.kind === "small" ? [0, HEIGHT - i.h] : i.kind === "rug" ? [WALL + 1, HEIGHT - i.h] : [WALL + 4 - i.h, HEIGHT - i.h];
  return { x: clamp(Math.round(x), 0, WIDTH - i.w), y: clamp(Math.round(y), low, high) };
}
const real = (id: unknown, ...kinds: Kind[]) => typeof id === "string" && !!itemOf(id) && !itemOf(id)!.guest && (!kinds.length || kinds.includes(itemOf(id)!.kind));
// Before the fourth version the room was 160 by 104, with the floor from 62. The old room
// is now the middle of this one: the wall got higher and there's more to the sides.
function grow(p: Placed, all: Placed[]): Placed {
  const i = itemOf(p.id)!;
  const base = p.y + i.h;
  const stands = (f: Placed) => itemOf(f.id)!.kind === "floor" && base >= f.y && base <= f.y + itemOf(f.id)!.h && p.x < f.x + itemOf(f.id)!.w && f.x < p.x + i.w;
  const up = i.kind === "wall" || (i.kind === "small" && base <= 62 && !all.some(stands));
  return { ...p, x: p.x + 40, y: p.y + (!up ? 26 : p.y <= 4 ? 0 : 8) };
}
function readInside(r: Partial<Inside>, old = false): Inside {
  const seen = new Set<string>();
  const placed = (Array.isArray(r.placed) ? r.placed : []).filter((p) => p && real(p.id, "floor", "small", "wall", "rug") && Number.isFinite(p.x) && Number.isFinite(p.y) && !seen.has(p.id) && seen.add(p.id));
  return {
    paper: real(r.paper, "paper") ? r.paper! : "",
    ground: real(r.ground, "ground") ? r.ground! : "",
    placed: placed
      .map((p) => (old ? grow(p, placed) : p))
      .map((p) => ({ id: p.id, ...inside(itemOf(p.id)!, p.x, p.y), flip: !!p.flip })),
  };
}
// Where a new thing goes: its usual place, or the nearest one with nothing else there.
export function freeSpot(i: Item, placed: Placed[]): { x: number; y: number } {
  const same = (k: Kind) => (i.kind === "wall" ? k === "wall" || k === "floor" : i.kind === "rug" ? k === "rug" : k === "floor" || k === "small");
  const things = placed.map((p) => ({ ...p, w: itemOf(p.id)!.w, h: itemOf(p.id)!.h, kind: itemOf(p.id)!.kind })).filter((t) => t.id !== i.id && same(t.kind));
  const gap = i.kind === "wall" ? 3 : 1;
  const covers = (x: number, y: number, t: { x: number; y: number; w: number; h: number }) =>
    Math.max(0, Math.min(x + i.w + gap, t.x + t.w) - Math.max(x - gap, t.x)) * Math.max(0, Math.min(y + i.h + gap, t.y + t.h) - Math.max(y - gap, t.y));
  const usual = inside(i, ...i.at);
  // Little things like to stand on the furniture, so only other little things are in the way.
  const base = usual.y + i.h;
  const stands = base > WALL || things.some((t) => t.kind === "floor" && base >= t.y && covers(usual.x, usual.y, t) > 0);
  const inWay = i.kind === "small" && stands ? things.filter((t) => t.kind === "small") : things;
  const glass = i.kind === "wall" ? [GLASS] : [];
  if ((i.kind !== "small" || stands) && ![...inWay, ...glass].some((t) => covers(usual.x, usual.y, t))) return usual;
  const [top, bottom] = i.kind === "wall" ? [2, WALL - i.h - 6] : i.kind === "rug" ? [WALL + 2, HEIGHT - i.h] : [WALL + 6 - i.h, HEIGHT - i.h];
  let best = { ...usual, bad: Infinity };
  for (let y = top; y <= bottom; y += 4)
    for (let x = 3; x <= WIDTH - i.w - 3; x += 3) {
      const bad = [...things, ...glass].reduce((n, t) => n + covers(x, y, t), 0) * 1000 + Math.hypot(x - usual.x, (y - usual.y) * 1.5);
      if (bad < best.bad) best = { x, y, bad };
    }
  return inside(i, best.x, best.y);
}
const FIRST_MONTH = "2026-12"; // the room is from then, the months were added a bit later
export function readRoom(x: unknown): Room {
  const r = (x ?? {}) as Partial<Room>;
  const old = !(Number(r.v) >= 4);
  const now = readInside(r, old);
  const months = Object.fromEntries(
    Object.entries(r.months ?? {})
      .filter(([m, i]) => /^\d{4}-\d\d$/.test(m) && i)
      .map(([m, i]) => [m, readInside(i, old)])
  );
  if (!Object.keys(months).length && (now.paper || now.ground || now.placed.length)) months[FIRST_MONTH] = now;
  // The boombox came with the second version. Whoever picked it before gets that pick back.
  const own = Array.isArray(r.own) ? r.own : [];
  const radio = itemOf("radio")!;
  if (!(Number(r.v) >= 2) && !own.includes(radio.id) && !now.placed.some((p) => p.id === radio.id)) now.placed = [...now.placed, { id: radio.id, x: radio.at[0], y: radio.at[1], flip: false }];
  // The space poster came with the third one, and hangs where there’s room for it.
  const poster = itemOf("poster-space")!;
  if (!(Number(r.v) >= 3) && !now.placed.some((p) => p.id === poster.id)) now.placed = [...now.placed, { id: poster.id, ...freeSpot(poster, now.placed), flip: false }];
  return { v: 4, own: [...new Set(own.filter((id) => real(id) && !itemOf(id)!.gift && !itemOf(id)!.free && !itemOf(id)!.prize))], ...now, months };
}
export const remember = (month: string, { paper, ground, placed, ...rest }: Room): Room => ({ ...rest, paper, ground, placed, months: { ...rest.months, [month]: { paper, ground, placed } } });
// A month without changes looked like the one before it.
export function insideIn(r: Room, month: string): Inside | null {
  const last = Object.keys(r.months).filter((m) => m <= month).sort().pop();
  return last ? r.months[last] : null;
}
// What's outside the window: day or night, rain or snow, and fireworks on New Year's Eve.
const POPS = [
  [8, 9, "#ff8fd0"],
  [26, 7, "#ffe66b"],
  [22, 16, "#7fe3ff"],
] as const;
const popPath = (x: number, y: number) => [[0, -4], [3, -3], [4, 0], [3, 3], [0, 4], [-3, 3], [-4, 0], [-3, -3], [0, -2], [2, 0], [0, 2], [-2, 0]].map(([a, b]) => `M${x + a} ${y + b}h1v1h-1z`).join("");
export function view({ night, falls, fireworks }: { night: boolean; falls: "snow" | "rain" | null; fireworks: boolean }): { color: string; d: string; moves?: string }[] {
  return [
    { color: "#22124d", d: "M0 0h34v30h-34z" },
    { color: "#fff", d: "M1 1h32v26h-32z" },
    { color: night ? "#2a1c6b" : falls ? "#b9c9e6" : "#8fdcff", d: "M3 3h13v22h-13zM18 3h13v22h-13z" },
    ...(fireworks ? POPS.map(([x, y, color]) => ({ color, d: popPath(x, y), moves: "room-pop" })) : []),
    ...(night && !fireworks ? [{ color: "#ffe9a8", d: "M23 6h4v1h1v4h-1v1h-4v-1h2v-1h1v-2h-1v-1h-2zM6 8h1v1h-1zM12 5h1v1h-1zM9 13h1v1h-1zM20 15h1v1h-1z" }] : []),
    ...(!night && !falls ? [{ color: "#fff", d: "M5 9h6v2h-6zM6 8h3v1h-3zM21 13h7v2h-7zM23 12h3v1h-3z" }] : []),
    { color: night ? "#1b1147" : "#8ea2d8", d: "M3 19h4v6h-4zM8 16h4v9h-4zM13 21h3v4h-3zM18 18h5v7h-5zM24 20h3v5h-3zM28 15h3v10h-3z" },
    ...(falls ? [{ color: falls === "snow" ? "#fff" : "#4f7fd0", d: DROPS.map(([x, y]) => `M${x} ${y}h1v${falls === "snow" ? 1 : 2}h-1z`).join(""), moves: falls }] : []),
    { color: "#fff", d: "M0 27h34v2h-34z" },
    { color: "#22124d", d: "M0 29h34v1h-34z" },
  ];
}
const DROPS = [...Array(14)].map((_, i) => {
  const x = 3 + ((i * 11) % 27);
  return [x > 14 ? x + 2 : x, 3 + ((i * 7) % 20)];
});
// What's in front of what. A small thing on a table is in front of the table.
export function depth(p: Placed, all: Placed[]): number {
  const i = itemOf(p.id)!;
  const base = p.y + i.h;
  if (i.kind === "wall") return 1;
  if (i.kind === "rug") return 2;
  if (i.kind === "floor") return base * 2 + 10;
  const under = all.filter((q) => {
    const f = itemOf(q.id)!;
    return f.kind === "floor" && p.x + i.w / 2 > q.x && p.x + i.w / 2 < q.x + f.w && base > q.y && base < q.y + f.h;
  });
  return Math.max(base, ...under.map((q) => q.y + itemOf(q.id)!.h)) * 2 + 11;
}
