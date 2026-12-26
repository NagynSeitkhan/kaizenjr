// Stickers you put on the pages, one row in FunSave. New sheets come with full days,
// like the outfits and the furniture.
export const STICKERS = "stickers";
export const MOST = 80;

// Each one is drawn in a box of 64 with this ink. The white edge comes from the CSS.
const K = 'stroke="#22124d" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';
const HEART = "M32 56C14 42 6 33 6 21C6 11 13 6 20 6C26 6 30 10 32 15C34 10 38 6 44 6C51 6 58 11 58 21C58 33 50 42 32 56Z";
const STAR = "M32 5L40 23L59 25L45 38L49 57L32 47L15 57L19 38L5 25L24 23Z";
const shine = (d: string) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
const face = (y: number, blush = true) =>
  `<g fill="#22124d"><circle cx="25" cy="${y}" r="2.6"/><circle cx="39" cy="${y}" r="2.6"/></g><path d="M29 ${y + 4}q3 3 6 0" fill="none" ${K}/>${blush ? `<g fill="#ff9cc8"><circle cx="20" cy="${y + 5}" r="3"/><circle cx="44" cy="${y + 5}" r="3"/></g>` : ""}`;
const petals = [0, 72, 144, 216, 288].map((a) => `<circle cx="32" cy="17" r="12" transform="rotate(${a} 32 33)" fill="#fff" ${K}/>`).join("");

export const ART: Record<string, string> = {
  heart: `<path d="${HEART}" fill="#ff4f9e" ${K}/>${shine("M14 21q1-7 7-8")}`,
  star: `<path d="${STAR}" fill="#ffd45c" ${K}/>${face(33)}`,
  bunny: `<path d="M22 30C12 18 14 3 21 3C28 3 29 14 28 27M42 30C52 18 50 3 43 3C36 3 35 14 36 27" fill="#fff" ${K}/><path d="M21 9c-3 3-1 11 2 15M43 9c3 3 1 11-2 15" fill="none" stroke="#ff9cc8" stroke-width="4" stroke-linecap="round"/><ellipse cx="32" cy="42" rx="22" ry="18" fill="#fff" ${K}/>${face(40)}`,
  flower: `${petals}<circle cx="32" cy="33" r="9" fill="#ffd45c" ${K}/>`,
  sparkle: `<path d="M32 3Q35 29 61 32Q35 35 32 61Q29 35 3 32Q29 29 32 3Z" fill="#9fe3ff" ${K}/>`,
  pencil: `<path d="M8 56L12 41L44 9Q48 5 52 9L55 12Q59 16 55 20L23 52Z" fill="#ffd45c" ${K}/><path d="M8 56L12 41L23 52Z" fill="#ffe9cf" ${K}/><path d="M39 14L50 25L55 20Q59 16 55 12L52 9Q48 5 44 9Z" fill="#ff8ac0" ${K}/><path d="M8 56l1.500-5.500 4 4Z" fill="#22124d"/>`,
  book: `<path d="M32 16Q20 8 5 12V50Q20 46 32 54Q44 46 59 50V12Q44 8 32 16Z" fill="#fff" ${K}/><path d="M32 16V54M12 22q7-1 13 2M12 31q7-1 13 2M52 22q-7-1-13 2M52 31q-7-1-13 2" fill="none" ${K}/>`,
  boba: `<path d="M37 4L33 18" stroke="#ff4f9e" stroke-width="6" stroke-linecap="round"/><path d="M13 20H51L46 59H18Z" fill="#f0c9a0" ${K}/><path d="M10 14H54V21H10Z" fill="#fff" ${K}/><g fill="#5a2f22"><circle cx="24" cy="53" r="3.600"/><circle cx="33" cy="54" r="3.600"/><circle cx="41" cy="52" r="3.600"/><circle cx="28" cy="46" r="3.600"/><circle cx="37" cy="46" r="3.600"/></g>${face(32, false)}`,
  done: `<circle cx="32" cy="32" r="26" fill="#5fc46b" ${K}/><path d="M19 33l9 9 18-19" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  stick: `<circle cx="32" cy="22" r="20" fill="#ff8ac0" fill-opacity=".45"/><path d="M27 34H37V60H27Z" fill="#fff" ${K}/><circle cx="32" cy="22" r="14" fill="#ff4f9e" ${K}/><path d="M32 30C24 24 23 20 24 17.500C25.500 14 30 14.500 32 18C34 14.500 38.500 14 40 17.500C41 20 40 24 32 30Z" fill="#fff"/>`,
  disc: `<circle cx="32" cy="32" r="27" fill="#d9dcf5" ${K}/><path d="M32 32L12 14A27 27 0 0 1 32 5ZM32 32L52 50A27 27 0 0 1 32 59Z" fill="#a9e6f7"/><path d="M32 32L32 5A27 27 0 0 1 52 14ZM32 32L32 59A27 27 0 0 1 12 50Z" fill="#ffc1e0"/><circle cx="32" cy="32" r="9" fill="#fff" ${K}/><circle cx="32" cy="32" r="3" fill="#22124d"/>`,
  tape: `<path d="M5 13H59V51H5Z" fill="#8f7be8" ${K}/><path d="M11 18H53V34H11Z" fill="#fff" ${K}/><path d="M22 26a4.500 4.500 0 1 0 .1 0ZM42 26a4.500 4.500 0 1 0 .1 0Z" fill="#ffd45c" transform="translate(0 -4)" ${K}/><path d="M17 51l4-9H43l4 9Z" fill="#d9d3f7" ${K}/>`,
  mic: `<path d="M27 34L10 55Q8 59 12 58L35 42Z" fill="#8a84b8" ${K}/><circle cx="41" cy="22" r="17" fill="#e7e5f5" ${K}/><path d="M30 12L53 34M26 22L42 38M41 5L58 21M52 11L30 33" stroke="#a9a4cc" stroke-width="2.200"/>`,
  moon: `<path d="M42 6A27 27 0 1 0 58 42A22 22 0 0 1 42 6Z" fill="#ffe28a" ${K}/><path d="M18 33q4 3 8 0M31 38q4 3 8 0M27 45q3 2 5 0" fill="none" ${K}/>`,
  cloud: `<path d="M17 51A12 12 0 0 1 15 28A15 15 0 0 1 43 21A13 13 0 0 1 50 47Q48 51 44 51Z" fill="#fff" ${K}/>${face(37)}`,
  zzz: `<g fill="#9a6fe0" ${K}><path d="M6 35H27V41L15 53H28V60H5V53L17 42H6Z"/><path d="M30 18H46V23L37 32H47V38H29V32L38 24H30Z"/><path d="M48 4H59V8L53 14H60V19H47V14L53 9H48Z"/></g>`,
  comet: `<path d="M40 40L6 8M31 45L10 27M47 32L27 9" fill="none" stroke="#8fd3ff" stroke-width="5" stroke-linecap="round"/><path d="M43 27L48 37L59 38L51 46L53 57L43 52L33 57L35 46L27 38L38 37Z" fill="#ffd45c" ${K}/>`,
  cup: `<path d="M16 12H6Q5 28 18 30M48 12H58Q59 28 46 30" fill="none" ${K}/><path d="M15 6H49Q50 36 32 40Q14 36 15 6Z" fill="#ffd45c" ${K}/><path d="M28 39H36V49H28ZM19 49H45V58H19Z" fill="#ffb84d" ${K}/>${shine("M21 12q0 10 3 15")}`,
  crown: `<path d="M8 52L4 18L20 31L32 9L44 31L60 18L56 52Q32 59 8 52Z" fill="#ffd45c" ${K}/><g fill="#ff4f9e" ${K}><circle cx="32" cy="43" r="4.500"/></g><g fill="#4fc3f0"><circle cx="18" cy="43" r="3.200"/><circle cx="46" cy="43" r="3.200"/></g>`,
  medal: `<path d="M18 4H30L34 24H24ZM46 4H34L30 24H40Z" fill="#4d6fe8" ${K}/><circle cx="32" cy="40" r="20" fill="#ffd45c" ${K}/><text x="32" y="49" text-anchor="middle" font-family="Verdana, sans-serif" font-weight="700" font-size="25" fill="#22124d">9</text>`,
};
// Words, and which of the four colors they come in.
export const WORDS: Record<string, [string, number]> = {
  "w-band7": ["band 7 pls", 0],
  "w-lets": ["let’s gooo", 1],
  "w-type": ["typeshi", 2],
  "w-rahmet": ["rahmet!", 3],
  "w-band9": ["band 9 energy", 1],
};
export const SQUAD = "squad"; // everyone in your own picture, or the bunnies
export const SHEETS: { name: string; days: number; has: string[] }[] = [
  { name: "First ones", days: 0, has: ["heart", "star", "bunny", "flower", "sparkle"] },
  { name: "Study", days: 1, has: ["pencil", "book", "boba", "done"] },
  { name: "Words", days: 2, has: ["w-band7", "w-lets", "w-type", "w-rahmet"] },
  { name: "The squad", days: 4, has: [SQUAD] },
  { name: "Concert", days: 6, has: ["stick", "disc", "tape", "mic"] },
  { name: "Good night", days: 8, has: ["moon", "cloud", "zzz", "comet"] },
  { name: "Band 9", days: 11, has: ["cup", "crown", "medal", "w-band9"] },
];

export interface Sticker {
  id: string;
  what: string; // from a sheet, or "me-" and one of the squad
  page: string;
  on: string; // the box it's stuck to: "scene", the id of a box's heading, or "page"
  x: number; // its middle, as a share of the box's width
  y: number; // in pixels from the top of the box, or from its bottom when that's nearer
  low: boolean;
  turn: number;
  size: number;
}
export interface Stuck {
  v: 1;
  list: Sticker[];
}
const num = (x: unknown, low: number, high: number, or: number) => (typeof x === "number" && Number.isFinite(x) ? Math.min(high, Math.max(low, x)) : or);
const text = (x: unknown) => (typeof x === "string" ? x.slice(0, 60) : "");
export function readStickers(x: unknown): Stuck {
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  const list = (x as any)?.list;
  return {
    v: 1,
    list: (Array.isArray(list) ? list : [])
      .filter((s) => s && typeof s === "object" && text(s.id) && (Object.hasOwn(ART, text(s.what)) || Object.hasOwn(WORDS, text(s.what)) || text(s.what).startsWith("me-")))
      .slice(0, MOST)
      .map((s) => ({ id: text(s.id), what: text(s.what), page: text(s.page) || "/", on: text(s.on) || "page", x: num(s.x, -0.2, 1.2, 0.5), y: num(s.y, -200, 9000, 60), low: !!s.low, turn: Math.round(num(s.turn, -3600, 3600, 0)) % 360, size: num(s.size, 0.5, 3, 1) })),
  };
}
