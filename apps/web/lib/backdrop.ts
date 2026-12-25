import type { Look } from "./look";

// The scenery behind the pet, drawn from simple shapes. The numbers come from a
// fixed seed, so the server and the browser draw exactly the same thing.
const HEART = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];
const STAR = ["0001000", "0011100", "1111111", "0111110", "0110110", "1100011"];

const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
const fill = (d: string, color: string) => (d ? `<path d="${d}" fill="${color}"/>` : "");
const bitmap = (rows: string[], x: number, y: number, s: number) =>
  rows.map((r, j) => [...r].map((c, i) => (c === "1" ? box(x + i * s, y + j * s, s, s) : "")).join("")).join("");
const seeded = (a: number) => () => (a = (a * 16807) % 2147483647) / 2147483647;

function houses(seed: number, low: number, high: number, wall: string, window: string, lit: number) {
  const q = seeded(seed);
  let walls = "";
  let windows = "";
  for (let x = 0; x < 1800; ) {
    const w = 56 + Math.round(q() * 7) * 8;
    const h = low + Math.round((q() * (high - low)) / 8) * 8;
    walls += box(x, 300 - h, w, h);
    for (let wx = x + 12; wx < x + w - 14; wx += 20)
      for (let wy = 300 - h + 14; wy < 286; wy += 24) if (q() < lit) windows += box(wx, wy, 8, 10);
    x += w;
  }
  return `<g class="houses">${fill(walls, wall)}${fill(windows, window)}</g>`;
}

export function backdrop(look: Look, night: boolean): string {
  const r = seeded(77);
  let o = "";
  if (night) {
    const s = look === "pixel" ? 6 : 3;
    o += `<g class="sky-high">${fill(Array.from({ length: 46 }, () => box(Math.round(r() * 224) * 8, Math.round(r() * 20) * 8, s, s)).join(""), "#fff")}</g>`;
  }
  if (look === "pixel") {
    if (!night)
      o +=
        '<g class="sky-high">' +
        fill(bitmap(HEART, 250, 14, 8), "#ff4f9e") +
        `<g class="deco far">${fill(bitmap(STAR, 760, 30, 6), "#fff")}</g>` +
        fill(bitmap(HEART, 1520, 40, 6), "#4fb53c") +
        fill(bitmap(STAR, 1660, 90, 7), "#fff") +
        fill(bitmap(HEART, 60, 80, 5), "#1fa2e6") +
        "</g>";
    o += night
      ? houses(5, 70, 150, "#2d1a70", "#ffd45c", 0.65) + houses(21, 30, 88, "#1e1050", "#ff86bd", 0.65)
      : houses(5, 70, 150, "#c89df0", "#e3c8fa", 0.5) + houses(21, 30, 88, "#8d5fd9", "#c9a7f5", 0.5);
  }
  if (look === "bunny") {
    const cloud = (x: number, y: number, s: number) =>
      `<g transform="translate(${x} ${y}) scale(${s})" fill="${night ? "#4660b4" : "#fff"}"><ellipse cx="-20" cy="-46" rx="11" ry="34" transform="rotate(-9 -20 -46)"/><ellipse cx="20" cy="-46" rx="11" ry="34" transform="rotate(9 20 -46)"/><circle r="36"/><circle cx="-44" cy="14" r="25"/><circle cx="46" cy="14" r="27"/><rect x="-66" y="8" width="138" height="31" rx="15"/></g>`;
    o += `<g class="sky-high">${cloud(170, 128, 0.9)}${cloud(790, 84, 0.62)}${cloud(1660, 120, 1)}</g>`;
    o += `<path d="M0 300V236Q240 160 520 226T1020 214T1480 222T1800 196V300Z" fill="${night ? "#2c4189" : "#a9c3ff"}"/><path d="M0 300V272Q300 226 640 266T1240 258T1800 262V300Z" fill="var(--ground)"/>`;
    const petals = [0, 72, 144, 216, 288].map((a) => {
      const at = (f: (x: number) => number) => (7 * f((a * Math.PI) / 180)).toFixed(1);
      return `<circle cx="${at(Math.cos)}" cy="${at(Math.sin)}" r="5"/>`;
    });
    for (let i = 0; i < 15; i++) {
      const x = Math.round(60 + i * 122 + r() * 40);
      o += `<g transform="translate(${x} ${Math.round(266 + r() * 14)})" fill="${night ? "#8ea9f5" : "#fff"}">${petals.join("")}<circle r="4" fill="#ff9dbb"/></g>`;
    }
  }
  if (look === "garden") {
    o += night
      ? '<g class="sky-high"><circle class="deco" cx="860" cy="70" r="30" fill="#fff2c9"/></g>'
      : '<g class="sky-high"><circle class="deco" cx="860" cy="72" r="36" fill="#ffd45c"/></g>';
    o += `<path d="M0 300V230Q260 150 560 224T1160 210T1800 190V300Z" fill="${night ? "#22443f" : "#8fcf9b"}"/><path d="M0 300V262Q400 222 860 260T1800 250V300Z" fill="${night ? "#1a352f" : "#5cae70"}"/><path d="M0 300V286Q450 270 900 284T1800 282V300Z" fill="var(--ground)"/>`;
    let grass = "";
    for (let i = 0; i < 26; i++) {
      const x = Math.round(20 + i * 70 + r() * 30);
      grass += `M${x} 288q-9-16-15-19M${x} 288q0-18 1-26M${x} 288q9-16 15-19`;
    }
    o += `<path d="${grass}" fill="none" stroke="${night ? "#3f7a55" : "#2f8a4a"}" stroke-width="5" stroke-linecap="round"/>`;
  }
  return o;
}

// One piece of what flies around when everything for today is done.
export function confetti(look: Look, i: number): string {
  const colors = { pixel: ["#ff4f9e", "#1fa2e6", "#4fb53c", "#ffd45c"], bunny: ["#ff9dbb", "#fff", "#8fd6b4"], garden: ["#6cc283", "#ffd45c", "#f0567f"] }[look];
  const c = colors[i % colors.length];
  if (look === "pixel") return fill(bitmap(i % 2 ? HEART : STAR, 0, 0, 3), c);
  if (look === "bunny")
    return `<g transform="translate(11 14)" fill="${c}" stroke="#1f2f66"><ellipse cx="-4" cy="-8" rx="2.6" ry="6"/><ellipse cx="4" cy="-8" rx="2.6" ry="6"/><circle r="7"/></g>`;
  return `<path d="M11 21C2 13 3 5 11 0C19 5 20 13 11 21Z" fill="${c}"/>`;
}
