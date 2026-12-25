import { deflateSync } from "zlib";
import { FONT, SPRITES, type Sprite } from "./postcard-art";

// A small picture made pixel by pixel, saved as a PNG that's a few times bigger.
// No fonts or image tools needed, so it looks the same everywhere.
export type Color = [number, number, number];
export const hex = (c: string): Color => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as Color;
const ABOVE = 17; // font rows above the line that letters stand on

export class Paper {
  readonly px: Uint8Array;
  constructor(readonly w: number, readonly h: number) {
    this.px = new Uint8Array(w * h * 3);
  }
  dot(x: number, y: number, c: Color) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.px.set(c, (y * this.w + x) * 3);
  }
  box(x: number, y: number, w: number, h: number, color: string) {
    const c = hex(color);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.dot(i, j, c);
  }
  // "1" is a pixel.
  bitmap(rows: string[], x: number, y: number, size: number, color: string) {
    rows.forEach((r, j) => [...r].forEach((v, i) => v === "1" && this.box(x + i * size, y + j * size, size, size, color)));
  }
  text(words: string, x: number, y: number, color: string, size = 1): number {
    const c = hex(color);
    for (const ch of words) {
      const [w, rows] = (FONT[ch] ?? FONT["?"]).split(":");
      rows.split(",").forEach((row, j) => {
        for (let bits = parseInt(row, 36), i = 0; bits; bits >>= 1, i++)
          if (bits & 1) for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) this.dot(x + i * size + a, y + (j - ABOVE) * size + b, c);
      });
      x += Number(w) * size;
    }
    return x;
  }
  // Draws one of the ready pets and says how high its head is.
  sprite(name: string, x: number, bottom: number): number {
    const s: Sprite = SPRITES[name] ?? SPRITES.radish;
    const colors = s.colors.map(hex);
    s.rows.forEach((r, j) => [...r].forEach((v, i) => v !== "." && this.dot(x - Math.round(s.w / 2) + i, bottom - s.rows.length + j, colors[parseInt(v, 36)])));
    return bottom - s.rows.length + headRow(s.rows.map((r) => [...r].map((v) => v !== ".")));
  }
  png(scale: number): Buffer {
    const W = this.w * scale;
    const H = this.h * scale;
    const raw = Buffer.alloc((W * 3 + 1) * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const from = (Math.floor(y / scale) * this.w + Math.floor(x / scale)) * 3;
        raw.set(this.px.subarray(from, from + 3), y * (W * 3 + 1) + 1 + x * 3);
      }
    const head = Buffer.alloc(13);
    head.writeUInt32BE(W, 0);
    head.writeUInt32BE(H, 4);
    head.set([8, 2, 0, 0, 0], 8); // 8 bits, plain colors
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
  }
}
// The first row with something wide on it: the head, not the ears or a loose hair.
export const headRow = (rows: boolean[][]) =>
  Math.max(0, rows.findIndex((r) => {
    let run = 0;
    return r.some((on) => (run = on ? run + 1 : 0) >= 24);
  }));
export const textWidth = (words: string, size = 1) => [...words].reduce((sum, ch) => sum + Number((FONT[ch] ?? FONT["?"]).split(":")[0]) * size, 0);

const TABLE = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function chunk(type: string, data: Buffer) {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  let crc = 0xffffffff;
  for (const b of body) crc = TABLE[(crc ^ b) & 255] ^ (crc >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}
