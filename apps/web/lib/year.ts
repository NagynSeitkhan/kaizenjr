import { moveDay } from "@/lib/walk";

// The year in pixels: one photo a day becomes a tile of 24 by 24 pixels in 16 colors.
// The tile is made in the browser and only the tile is saved, never the photo. Every
// month has its own row in FunSave, so Today doesn't load a whole year.
export const FIRST = 2027;
export const SIDE = 24;
export const SHADES = 16;
const BYTES = SHADES * 3 + (SIDE * SIDE) / 2; // the colors, then two pixels in every byte
export const LONG = (BYTES / 3) * 4; // as base64
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const NOTE = 80;

export interface Tile {
  p: string;
  note?: string;
}
export interface MonthSave {
  v: 1;
  days: Record<string, Tile>;
}
export const rowOf = (day: string) => `year-${day.slice(0, 7)}`;
export const yearOf = (today: string) => Math.max(FIRST, Number(today.slice(0, 4)));
export const isTile = (p: unknown): p is string => typeof p === "string" && p.length === LONG && /^[A-Za-z0-9+/]+$/.test(p);
export const isReal = (day: string) => /^\d{4}-\d\d-\d\d$/.test(day) && moveDay(day, 0) === day;
export function readMonth(x: unknown): MonthSave {
  const days = (x as Partial<MonthSave> | null)?.days ?? {};
  return {
    v: 1,
    days: Object.fromEntries(
      Object.entries(days).flatMap(([d, t]) => (isReal(d) && isTile(t?.p) ? [[d, { p: t.p, ...(typeof t.note === "string" && t.note.trim() && { note: t.note.trim().slice(0, NOTE) }) }]] : []))
    ),
  };
}
export const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
export const dayAt = (year: number, month: number, date: number) => `${year}-${String(month + 1).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
export const daysOf = (year: number) => Array.from({ length: 12 }, (_, m) => Array.from({ length: daysIn(year, m) }, (_, d) => dayAt(year, m, d + 1))).flat();
export const longDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });

/* ---------- From a photo to a tile ---------- */
type Rgb = [number, number, number];
const far = (a: Rgb, b: Rgb) => 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2; // roughly how different they look
const light = ([r, g, b]: Rgb) => 0.3 * r + 0.59 * g + 0.11 * b;
const byte = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

// The 16 colors that fit best: start with ones far from each other, then let them settle.
function shadesOf(pixels: Rgb[]): Rgb[] {
  const sum = pixels.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]);
  const middle = sum.map((n) => n / pixels.length) as Rgb;
  const farthest = (from: (p: Rgb) => number) => pixels.reduce((a, b) => (from(b) > from(a) ? b : a));
  const shades: Rgb[] = [farthest((p) => -far(p, middle))];
  while (shades.length < SHADES) shades.push(farthest((p) => Math.min(...shades.map((s) => far(p, s)))));
  for (let round = 0; round < 12; round++) {
    const sums = shades.map(() => [0, 0, 0, 0]);
    for (const p of pixels) {
      const s = sums[nearest(shades, p)];
      s[0] += p[0];
      s[1] += p[1];
      s[2] += p[2];
      s[3]++;
    }
    sums.forEach((s, i) => s[3] && (shades[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]));
  }
  return shades.map((s) => s.map(byte) as Rgb);
}
function nearest(shades: Rgb[], p: Rgb) {
  let best = 0;
  let least = Infinity;
  shades.forEach((s, i) => {
    const d = far(s, p);
    if (d < least) [best, least] = [i, d];
  });
  return best;
}
// "data" is any square picture whose side is a multiple of 24.
export function tileOf(data: Uint8ClampedArray, side: number): string {
  const k = side / SIDE;
  let pixels: Rgb[] = Array.from({ length: SIDE * SIDE }, (_, n) => {
    const [x0, y0] = [(n % SIDE) * k, Math.floor(n / SIDE) * k];
    const s = [0, 0, 0];
    for (let y = y0; y < y0 + k; y++)
      for (let x = x0; x < x0 + k; x++) for (let c = 0; c < 3; c++) s[c] += data[(y * side + x) * 4 + c];
    return s.map((v) => v / (k * k)) as Rgb;
  });
  // So small it needs a bit more light and color than the photo, or it turns into mud.
  const order = pixels.map(light).sort((a, b) => a - b);
  const [dark, bright] = [order[Math.floor(order.length * 0.02)], order[Math.floor(order.length * 0.98)]];
  const gain = 1 + 0.6 * (Math.min(2, 225 / Math.max(60, bright - dark)) - 1);
  const mid = (dark + bright) / 2;
  const goal = mid + (128 - mid) * 0.35;
  pixels = pixels.map((p) => {
    const l = light(p);
    return p.map((v) => byte((l + (v - l) * 1.18 - mid) * gain + goal)) as Rgb;
  });
  const shades = shadesOf(pixels);
  const bytes = [...shades.flat()];
  for (let i = 0; i < pixels.length; i += 2) bytes.push((nearest(shades, pixels[i]) << 4) | nearest(shades, pixels[i + 1]));
  return btoa(String.fromCharCode(...bytes));
}

/* ---------- Drawing ---------- */
export function colorsOf(p: string): Rgb[] {
  const bytes = atob(p);
  const shades = Array.from({ length: SHADES }, (_, i) => [0, 1, 2].map((c) => bytes.charCodeAt(i * 3 + c)) as Rgb);
  return Array.from({ length: SIDE * SIDE }, (_, i) => {
    const b = bytes.charCodeAt(SHADES * 3 + (i >> 1));
    return shades[i % 2 ? b & 15 : b >> 4];
  });
}
type G = CanvasRenderingContext2D;
export function drawTile(g: G, p: string, x: number, y: number, size: number) {
  const k = size / SIDE;
  colorsOf(p).forEach(([r, gr, b], i) => {
    g.fillStyle = `rgb(${r},${gr},${b})`;
    const [a, c] = [x + Math.floor((i % SIDE) * k), y + Math.floor(Math.floor(i / SIDE) * k)];
    g.fillRect(a, c, x + Math.ceil(((i % SIDE) + 1) * k) - a, y + Math.ceil((Math.floor(i / SIDE) + 1) * k) - c);
  });
}

// The whole year. A computer has a row for every month, a phone a column.
export const CELL = 72; // three real pixels for each of a tile's
export const GAP = 6;
const PITCH = CELL + GAP;
export const sizeOf = (tall: boolean) => ({ w: (tall ? 12 : 31) * PITCH - GAP, h: (tall ? 31 : 12) * PITCH - GAP });
// What's on a day, or nothing. The photos and the moods share the map.
export type Paint = (day: string) => ((g: G, x: number, y: number) => void) | undefined;
export const photos = (tiles: Record<string, Tile>): Paint => (day) => tiles[day] && ((g, x, y) => drawTile(g, tiles[day].p, x, y, CELL));
export function drawYear(g: G, year: number, paint: Paint, tall: boolean, empty: string, x0 = 0, y0 = 0) {
  for (let m = 0; m < 12; m++)
    for (let d = 0; d < daysIn(year, m); d++) {
      const [x, y] = [x0 + (tall ? m : d) * PITCH, y0 + (tall ? d : m) * PITCH];
      const there = paint(dayAt(year, m, d + 1));
      if (there) there(g, x, y);
      else {
        g.fillStyle = empty;
        g.fillRect(x, y, CELL, CELL);
      }
    }
}
// To keep, or to print. Always wide, with the months on the side.
export function poster(year: number, paint: Paint, title: string): HTMLCanvasElement {
  const { w, h } = sizeOf(false);
  const c = Object.assign(document.createElement("canvas"), { width: w + 300, height: h + 400 });
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  drawYear(g, year, paint, false, "#eceaf4", 200, 260);
  g.fillStyle = "#22124d";
  g.font = `700 130px ${getComputedStyle(document.querySelector("h2") ?? document.body).fontFamily}`;
  g.fillText(title, 200, 180);
  g.font = "700 34px system-ui, sans-serif";
  g.textAlign = "right";
  MONTHS.forEach((m, i) => g.fillText(m, 176, 260 + i * PITCH + CELL / 2 + 12));
  return c;
}

/* ---------- A year that didn't happen yet ---------- */
// Little places and plates, to see what the picture will look like. "draw" gets a
// canvas of 96 by 96.
export function pretend(g: G, n: number) {
  let seed = ((Math.imul(n, 2654435761) >>> 0) % 2147483646) + 1;
  const r = (to = 1) => ((seed = (seed * 16807) % 2147483647) / 2147483647) * to;
  const pick = <T,>(l: T[]) => l[Math.floor(r(l.length))];
  const fill = (c: string, x: number, y: number, w: number, h: number) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
  const ball = (c: string, x: number, y: number, a: number) => ((g.fillStyle = c), g.beginPath(), g.arc(x, y, a, 0, 7), g.fill());
  const winter = n < 80 || n > 320;
  const kind = Math.floor(r(6));
  for (let i = 0; i < 8; i++) r();
  if (kind < 2) {
    const [a, b] = pick([["#7ec8f2", "#d9f1fb"], ["#ff9a76", "#ffd9a0"], ["#8a7bd8", "#f5a6c8"], ["#26315f", "#5d5fa8"]]);
    const sky = g.createLinearGradient(0, 0, 0, 70);
    sky.addColorStop(0, a);
    sky.addColorStop(1, b);
    g.fillStyle = sky;
    g.fillRect(0, 0, 96, 96);
    ball("#fff3c4", 20 + r(56), 14 + r(20), 8);
    const land = winter ? ["#eef4fb", "#c9d8ea"] : pick([["#6fae5a", "#4c8a48"], ["#d8b45c", "#b08a3e"]]);
    ball(land[1], r(96), 120, 62);
    ball(land[0], r(96), 138, 72);
  } else if (kind === 2) {
    fill(pick(["#161a3c", "#2a1746", "#0f2438"]), 0, 0, 96, 96);
    for (let x = 0; x < 96; x += 16) {
      const h = 24 + r(50);
      fill(pick(["#333a6b", "#46306e", "#28506b"]), x, 96 - h, 15, h);
      for (let y = 96 - h + 5; y < 92; y += 9) for (const dx of [3, 9]) if (r() > 0.4) fill("#ffd86b", x + dx, y, 4, 4);
    }
  } else if (kind === 3) {
    fill(pick(["#c98f5a", "#5a7d8c", "#e8c7a0", "#8c5a6b"]), 0, 0, 96, 96);
    ball("#fff", 48, 48, 38);
    ball("#e6e6ee", 48, 48, 30);
    for (let i = 0; i < 9; i++) ball(pick(["#d9452f", "#6fae3a", "#f0b429", "#8a4b2a", "#f6e3b4"]), 32 + r(32), 32 + r(32), 6 + r(8));
  } else if (kind === 4) {
    fill(pick(["#e9e2d6", "#3c4a5c", "#f3b8c9"]), 0, 0, 96, 96);
    fill("#7a5236", 0, 70, 96, 26);
    fill("#fff", 30, 38, 34, 38);
    ball("#fff", 66, 54, 10);
    ball(pick(["#e9e2d6", "#3c4a5c"]), 66, 54, 5);
    fill("#6b3f22", 34, 42, 26, 7);
  } else {
    fill(pick(["#f5d0a9", "#a9d5c8", "#cdb8ea", "#f2a7a0"]), 0, 0, 96, 96);
    const fur = pick(["#f7f4ef", "#3a2f36", "#d98c4a", "#9a8f8a"]);
    ball(fur, 48, 60, 30);
    g.beginPath();
    g.moveTo(20, 24);
    g.lineTo(28, 54);
    g.lineTo(44, 36);
    g.moveTo(76, 24);
    g.lineTo(68, 54);
    g.lineTo(52, 36);
    g.fill();
    for (const x of [37, 59]) ball("#111", x, 56, 4.5);
    ball("#e88a9a", 48, 67, 3.5);
  }
}
