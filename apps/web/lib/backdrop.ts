import type { Look } from "./look";
import { DARK, mix, type Sun } from "./sun";

// The scenery behind the pet, drawn from simple shapes. The numbers come from a
// fixed seed, so the server and the browser draw exactly the same thing.
const HEART = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];
const STAR = ["0001000", "0011100", "1111111", "0111110", "0110110", "1100011"];

const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
const fill = (d: string, color: string) => (d ? `<path d="${d}" fill="${color}"/>` : "");
const bitmap = (rows: string[], x: number, y: number, s: number) =>
  rows.map((r, j) => [...r].map((c, i) => (c === "1" ? box(x + i * s, y + j * s, s, s) : "")).join("")).join("");
const seeded = (a: number) => () => (a = (a * 16807) % 2147483647) / 2147483647;

// The drawing is 1800 wide. On a wider screen its mirror image goes on at both
// sides, so the ground never stops and the edges always fit together.
const sides = (id: string, part: string) =>
  `<g id="${id}">${part}</g><use href="#${id}" transform="scale(-1 1)"/><use href="#${id}" transform="translate(3600 0) scale(-1 1)"/>`;

// A soft hill through its highest and lowest points. It's flat at each of them, and so
// also at both ends, where the mirror image starts.
const flow = (points: [number, number][]) =>
  points.slice(1).reduce((d, [x, y], i) => `${d}C${(points[i][0] + x) / 2} ${points[i][1]} ${(points[i][0] + x) / 2} ${y} ${x} ${y}`, `M0 300V${points[0][1]}`) + "V300Z";

function houses(seed: number, low: number, high: number, wall: string, window: string, lit: number, snow: boolean) {
  const q = seeded(seed);
  let walls = "";
  let windows = "";
  let roofs = "";
  for (let x = 0; x < 1800; ) {
    let w = 56 + Math.round(q() * 7) * 8;
    if (1800 - x - w < 56) w = 1800 - x; // the last one ends where the drawing ends
    const h = low + Math.round((q() * (high - low)) / 8) * 8;
    walls += box(x, 300 - h, w, h);
    // Snow on every roof, a bit deeper in the middle.
    if (snow) roofs += box(x, 300 - h - 4, w, 8) + box(x + 12, 300 - h - 8, w - 24, 4);
    for (let wx = x + 12; wx < x + w - 14; wx += 20)
      for (let wy = 300 - h + 14; wy < 286; wy += 24) if (q() < lit) windows += box(wx, wy, 8, 10);
    x += w;
  }
  return `<g class="houses">${fill(walls, wall)}${fill(windows, window)}${fill(roofs, "#fff")}</g>`;
}

// A stage with the crowd behind it. Lightsticks come on one by one as --glow goes from 0 to 1.
function concert(): string {
  const r = seeded(4021);
  const beams = [
    [-40, 190, "#ff8fd0"],
    [330, 480, "#7fe3ff"],
    [700, 560, "#fff"],
    [1090, 1310, "#ff8fd0"],
    [1500, 1380, "#7fe3ff"],
    [1830, 1660, "#fff"],
  ] as const;
  let o = beams.map(([top, low, c], i) => `<path class="beam" style="animation-delay:${-i * 1.7}s" d="M${top - 8} 0H${top + 8}L${low + 95} 300H${low - 95}Z" fill="${c}" fill-opacity=".17"/>`).join("");
  const rows = [
    [206, 40, "#1d2772"],
    [230, 48, "#141b57"],
    [257, 58, "#0c113d"],
  ] as const;
  rows.forEach(([y, gap, coat], row) => {
    let people = "";
    let sticks = "";
    for (let x = row * 17; x < 1810; x += gap) {
      const at = Math.round(x + r() * 12);
      const up = Math.round(y + r() * 8);
      const size = gap * 0.27;
      people += `<circle cx="${at}" cy="${up}" r="${size.toFixed(1)}"/><path d="M${at - gap * 0.52} 300V${up + size * 2.3}q0-${size} ${size}-${size}h${gap * 1.04 - size * 2}q${size} 0 ${size} ${size}V300Z"/>`;
      if (r() < 0.62) {
        const c = ["#ff8fd0", "#7fe3ff", "#ffe66b"][Math.floor(r() * 3)];
        const sx = Math.round(at + size * 1.5);
        const top = Math.round(up - size * 1.6);
        sticks += `<path d="M${sx} ${up + 12}L${sx + 3} ${top}" stroke="#e8ecff" stroke-width="3"/><g class="glow" style="--n:${(r() * 0.96).toFixed(2)}" fill="${c}"><circle cx="${sx + 3}" cy="${top}" r="${(size * 1.5).toFixed(1)}" fill-opacity=".3"/><circle cx="${sx + 3}" cy="${top}" r="${(size * 0.6).toFixed(1)}"/></g>`;
      }
    }
    o += `<g class="wave" style="animation-delay:${-row * 0.9}s">${sticks}</g><g fill="${coat}">${people}</g>`;
  });
  // The edge of the stage lies over everyone, also at the sides.
  return (
    sides("land-concert", o) +
    '<path d="M-1800 300V278H3600V300Z" fill="var(--ground)"/><path d="M-1800 274H3600V280H-1800Z" fill="#8f7be8"/>' +
    fill(Array.from({ length: 180 }, (_, i) => box(i * 30 - 1792, 275, 12, 4)).join(""), "#ffe66b")
  );
}

const CLOUD = ["000111100000", "001111111000", "011111111110", "111111111111", "111111111111"];
const CHROME_HEART = "M24 43C9 31 3 23 3 15C3 7 9 3 14 3C19 3 22 6 24 10C26 6 29 3 34 3C39 3 45 7 45 15C45 23 39 31 24 43Z";
const sparkle = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x + r * 0.12} ${y - r * 0.12} ${x + r} ${y}Q${x + r * 0.12} ${y + r * 0.12} ${x} ${y + r}Q${x - r * 0.12} ${y + r * 0.12} ${x - r} ${y}Q${x - r * 0.12} ${y - r * 0.12} ${x} ${y - r}Z`;

// Chrome hills behind a shiny checkered floor, like a music video from 2001.
function y2k(night: boolean, hill: (d: string, color: string) => string): string {
  const id = night ? "chrome-night" : "chrome-day";
  const stops = night ? ["#cdd3ff", "#7a80d8", "#3a3c9a", "#a9a5f5", "#6a55c8", "#c98be0"] : ["#ffffff", "#d3daf8", "#98a2e0", "#f4f5ff", "#c3b4f2", "#ffd3f0"];
  let o = `<defs><linearGradient id="${id}" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${[0, 0.3, 0.47, 0.5, 0.78, 1][i]}" stop-color="${c}"/>`).join("")}</linearGradient></defs>`;
  const chrome = `url(#${id})`;
  const heart = (x: number, y: number, s: number, turn: number) => `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" d="${CHROME_HEART}" fill="${chrome}" stroke="${night ? "#1a1a5e" : "#5f63b8"}" stroke-width="1.6"/>`;
  o += `<g class="sky-high"><g class="deco heart-1">${heart(1000, 6, 1.5, -14)}</g>${heart(1540, 40, 1.4, 12)}<path class="twinkle" d="${[[430, 40, 20], [655, 96, 13], [1120, 30, 16], [1450, 110, 18], [180, 120, 14], [1690, 60, 22]].map(([x, y, r]) => sparkle(x, y, r)).join("")}" fill="#fff"/></g>`;
  o += sides(`land-${id}`, '<g class="hills">' + hill(flow([[0, 208], [200, 178], [560, 234], [975, 166], [1340, 240], [1640, 140], [1800, 176]]), chrome) + hill(flow([[0, 246], [290, 219], [830, 260], [1420, 208], [1800, 236]]), night ? "#5a3fb4" : "#ff9fd2") + "</g>");
  const rows = [254, 261, 271, 284, 300];
  const at = (x: number, y: number) => (900 + (x - 900) * ((y - 214) / 86)).toFixed(0);
  let tiles = "";
  for (let j = 0; j < 4; j++)
    for (let i = -52; i < 82; i++) if ((i + j) % 2) tiles += `M${at(i * 60, rows[j])} ${rows[j]}H${at(i * 60 + 60, rows[j])}L${at(i * 60 + 60, rows[j + 1])} ${rows[j + 1]}H${at(i * 60, rows[j + 1])}Z`;
  return o + `<path d="M-1800 300V254H3600V300Z" fill="${night ? "#1b1a5a" : "#fff"}"/><path d="${tiles}" fill="${night ? "#8f6be6" : "#a9b0f4"}"/>`;
}

// The real sun, going up on the left and down on the right. At night it's the moon,
// as full as it is tonight.
function light(look: Look, { up, across, moon }: Sun, night: boolean): string {
  if (night) {
    const t = across > 0 ? across - 2 : across + 2; // -1 in the evening, 1 before morning
    const x = look === "bunny" ? 895 + 25 * t : 850 + 60 * t; // not behind the bunny cloud
    const y = 62 + 26 * t * t;
    const lit = (dx: number, dy: number) => {
      const edge = Math.cos(moon * 2 * Math.PI) * Math.sqrt(Math.max(0, 1 - dy * dy));
      return moon < 0.5 ? dx > edge : dx < -edge;
    };
    const pixels = look === "pixel";
    const n = pixels ? 5 : 26;
    const s = 38 / n;
    const cells = { on: "", off: "" };
    for (let j = -n; j <= n; j++)
      for (let i = -n; i <= n; i++) {
        if (i * i + j * j > n * n * 1.04) continue;
        cells[lit(i / n, j / n) ? "on" : "off"] += box(+(x + i * s - s / 2).toFixed(1), +(y + j * s - s / 2).toFixed(1), +(s + 0.3).toFixed(1), +(s + 0.3).toFixed(1));
      }
    return `<g class="sky-high"><g class="deco sun" style="--low:0">${cells.off && `<path d="${cells.off}" fill="#fff" fill-opacity=".1"/>`}${fill(cells.on, "#fff2c9")}</g></g>`;
  }
  const low = Math.max(0, Math.min(1, 1 - up / 9)); // 1 when it's at the houses
  const color = mix(look === "pixel" ? "#ffd43b" : "#ffd45c", "#ff7f5c", low);
  const x = 830 + 110 * Math.max(-1, Math.min(1, across)); // between the title and the bubble
  const y = up < 0 ? 186 - up * 14 : 186 - 128 * Math.min(1, up / 13);
  const s = 1 + low * 0.35;
  const drawing =
    look === "pixel"
      ? fill(bitmap(SUN, Math.round(x - 40 * s), Math.round(y - 40 * s), 9 * s), color)
      : `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(52 * s).toFixed(0)}" fill="${color}" fill-opacity=".28"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(34 * s).toFixed(0)}" fill="${color}"/>`;
  return `<g class="sky-high"><g class="deco sun" style="--low:${low.toFixed(2)}">${drawing}</g></g>`;
}

const SUN = ["000010000", "010000010", "000111000", "001111100", "101111101", "001111100", "000111000", "010000010", "000010000"];
// How much of the sky the clouds cover. On a grey day they fill it.
function clouds(look: Look, night: boolean, much: number, sun: Sun) {
  const grey = much === 2;
  const glow = Math.max(0, Math.min(1, 1 - sun.up / 7)) * 0.75; // clouds turn pink with the sky
  const own = look === "bunny" ? (night ? "#3b52a0" : grey ? "#eef3ff" : "#ffffff") : night ? (look === "pixel" ? "#4b3392" : look === "y2k" ? "#4a45a8" : "#3a486b") : grey ? "#e9ebf5" : "#ffffff";
  const color = night ? own : mix(own, sun.across < 0 ? "#ffd9e6" : "#ffc9bd", glow);
  const spots = grey ? [[40, 60, 1], [270, 8, 1.3], [520, 74, 0.9], [735, 10, 1.25], [985, 62, 1], [1190, 6, 1.35], [1450, 66, 1], [1640, 14, 1.2]] : [[330, 30, 0.9], [960, 72, 0.8], [1290, 22, 1]];
  const shapes = spots.map(([x, y, s]) =>
    look === "pixel"
      ? fill(bitmap(CLOUD, x, y, 12 * s), color)
      : `<g transform="translate(${x + 66 * s} ${y + 40 * s}) scale(${s})" fill="${color}"><circle r="34"/><circle cx="-42" cy="12" r="24"/><circle cx="44" cy="10" r="28"/><rect x="-66" y="6" width="138" height="32" rx="16"/></g>`
  );
  return (grey ? `<path d="M-1800 -200H3600V300H-1800Z" fill="${night ? "#0a0d20" : "#6b7192"}" fill-opacity=".2"/>` : "") + sides(`clouds-${look}`, `<g class="sky-high">${shapes.join("")}</g>`);
}

const NOON: Sun = { up: 10, across: 0, moon: 0.5 };
// "clouds" is null while the weather isn't known.
// Only for the small picture in Settings. The real lines move (components/Brutal.tsx).
function lines(): string {
  let o = `<path d="M0 0H460V300H0Z" fill="#0a0a0a"/>`;
  for (let i = 0; i < 13; i++) {
    let d = "";
    for (let x = 0; x <= 460; x += 8) {
      const near = Math.exp(-(((x - 285) / 85) ** 2));
      d += `${x ? "L" : "M"}${x} ${(100 + i * 15 - near * (Math.abs(Math.sin(x * 0.04 + i * 1.7)) * 0.6 + Math.abs(Math.sin(x * 0.09 - i * 2.3)) * 0.4) ** 1.7 * 105).toFixed(1)}`;
    }
    o += `<path d="${d}V310H0Z" fill="#0a0a0a" stroke="${i === 8 ? "#ff2a1f" : "#fff"}" stroke-width="${i === 8 ? 6 : 3}"/>`;
  }
  return o;
}

// A yurt and an altybakan, the swing, for Nauryz. In the pixel look they're made of blocks.
function village(look: Look, night: boolean): string {
  const [felt, shade, red, gold, wood, door] = night ? ["#d9d2f0", "#b3a9d8", "#b3305a", "#ffcf5a", "#6b4a63", "#ffd45c"] : ["#fffaf0", "#e9dfcf", "#d8354f", "#ffc933", "#a8683a", "#a8683a"];
  const ink = look === "y2k" || look === "pixel" ? "#1d1650" : night ? "#1a2348" : "#4a2b3a";
  if (look === "pixel") {
    const S = 6;
    const rows = (list: [number, number, number, number, string][], x: number, y: number) => list.map(([a, b, w, h, c]) => fill(box(x + a * S, y + b * S, w * S, h * S), c)).join("");
    const yurt: [number, number, number, number, string][] = [
      [9, -1, 6, 1, ink], [8, 0, 8, 1, ink], [6, 1, 12, 1, ink], [4, 2, 16, 1, ink], [2, 3, 20, 1, ink], [1, 4, 22, 1, ink], [0, 5, 24, 10, ink],
      [10, 0, 4, 1, red], [9, 1, 6, 1, felt], [7, 2, 10, 1, felt], [5, 3, 14, 1, felt], [3, 4, 18, 1, felt], [1, 5, 22, 1, felt],
      [1, 6, 22, 2, red], [2, 6, 1, 1, gold], [4, 7, 1, 1, gold], [6, 6, 1, 1, gold], [8, 7, 1, 1, gold], [10, 6, 1, 1, gold], [12, 7, 1, 1, gold], [14, 6, 1, 1, gold], [16, 7, 1, 1, gold], [18, 6, 1, 1, gold], [20, 7, 1, 1, gold],
      [1, 8, 22, 7, felt], [1, 8, 2, 7, shade], [21, 8, 2, 7, shade], [8, 8, 8, 7, ink], [9, 9, 6, 6, door], [9, 9, 1, 6, red], [14, 9, 1, 6, red], [11, 11, 2, 2, night ? "#fff2c9" : gold],
    ];
    const swing: [number, number, number, number, string][] = [[0, 12, 1, 3, wood], [1, 7, 1, 5, wood], [2, 2, 1, 5, wood], [3, -1, 1, 3, wood], [4, 2, 1, 5, wood], [5, 7, 1, 5, wood], [6, 12, 1, 3, wood], [3, 1, 14, 1, wood], [14, 12, 1, 3, wood], [15, 7, 1, 5, wood], [16, 2, 1, 5, wood], [17, -1, 1, 3, wood], [18, 2, 1, 5, wood], [19, 7, 1, 5, wood], [20, 12, 1, 3, wood], [8, 2, 1, 9, gold], [12, 2, 1, 9, gold], [7, 11, 7, 1, red]];
    return `<g class="village">${rows(yurt, 0, 0)}${rows(swing, 168, 0)}</g>`;
  }
  const line = `stroke="${ink}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const horns = [-52, -26, 0, 26, 52].map((x) => `M${x} -40v-5m0 0c-2-7-10-7-10-1m10 1c2-7 10-7 10-1`).join("");
  const yurt = `<path d="M-72 0V-46H72V0Z" fill="${felt}" ${line}/><path d="M-72 0V-46H-60V0ZM60 0V-46H72V0Z" fill="${shade}"/><path d="M-78-46C-62-78-34-94-15-98H15C34-94 62-78 78-46Z" fill="${felt}" ${line}/><path d="M-46-50Q-32-80-9-96M46-50Q32-80 9-96M-16-50Q-12-78-4-96M16-50Q12-78 4-96" fill="none" stroke="${shade}" stroke-width="3"/><path d="M-17-97Q0-112 17-97Z" fill="${red}" ${line}/><path d="M-78-52H78V-34H-78Z" fill="${red}" ${line}/><path d="${horns}" fill="none" stroke="${gold}" stroke-width="2.6" stroke-linecap="round"/><path d="M-19 0V-40H19V0Z" fill="${door}" ${line}/><path d="M-9-28l9-7 9 7-9 7ZM-9-11l9-7 9 7-9 7Z" fill="${night ? "#fff2c9" : gold}"/>`;
  const swing = `<path d="M-62 0L-40-92L-18 0M62 0L40-92L18 0M-50-2L-36-94M50-2L36-94" fill="none" stroke="${wood}" stroke-width="6" stroke-linecap="round"/><path d="M-44-84H44" stroke="${wood}" stroke-width="7" stroke-linecap="round"/><g class="swings"><path d="M-14-84V-24M14-84V-24" stroke="${gold}" stroke-width="3"/><path d="M-20-24H20" stroke="${red}" stroke-width="7" stroke-linecap="round"/></g>`;
  return `<g class="village"><g transform="translate(72 90)">${yurt}</g><g transform="translate(222 90)">${swing}</g></g>`;
}

export function backdrop(look: Look, night: boolean, { snow = false, stage = false, clouds: much = null, sun = NOON, nauryz = false }: { snow?: boolean; stage?: boolean; clouds?: number | null; sun?: Sun; nauryz?: boolean } = {}): string {
  if (look === "brutal") return lines();
  if (look === "concert" || stage) return concert();
  // Hills get a white edge: the same shape in white, just behind and a bit higher.
  const hill = (d: string, color: string) => (snow ? `<path d="${d}" fill="#fff" transform="translate(0 -9)"/>` : "") + `<path d="${d}" fill="${color}"/>`;
  const land = `land-${look}-${night ? "night" : "day"}`;
  const r = seeded(77);
  let o = "";
  if (night && much !== 2) {
    const s = look === "pixel" ? 6 : 3;
    const many = Math.round(46 * Math.max(0.15, Math.min(1, (DARK - sun.up) / 8))); // more and more as it gets darker
    const star = (q: () => number, left: number, wide: number) => box(left + Math.round(q() * wide) * 8, Math.round(q() * 20) * 8, s, s);
    const more = seeded(1999); // the ones at the sides of a wide screen
    o += `<g class="sky-high">${fill(Array.from({ length: many }, () => star(r, 0, 224)).join("") + Array.from({ length: many * 2 }, (_, i) => star(more, i % 2 ? 1808 : -1800, 223)).join(""), "#fff")}</g>`;
  }
  if (much !== 2) o += light(look, sun, night);
  if (look === "y2k") o += (much ? clouds(look, night, much, sun) : "") + y2k(night, hill);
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
    if (much) o += clouds(look, night, much, sun);
    o += sides(land, night
      ? houses(5, 70, 150, "#2d1a70", "#ffd45c", 0.65, snow) + houses(21, 30, 88, "#1e1050", "#ff86bd", 0.65, snow)
      : houses(5, 70, 150, "#c89df0", "#e3c8fa", 0.5, snow) + houses(21, 30, 88, "#8d5fd9", "#c9a7f5", 0.5, snow));
  }
  if (look === "bunny") {
    const cloud = (x: number, y: number, s: number) =>
      `<g transform="translate(${x} ${y}) scale(${s})" fill="${night ? "#4660b4" : "#fff"}"><ellipse cx="-20" cy="-46" rx="11" ry="34" transform="rotate(-9 -20 -46)"/><ellipse cx="20" cy="-46" rx="11" ry="34" transform="rotate(9 20 -46)"/><circle r="36"/><circle cx="-44" cy="14" r="25"/><circle cx="46" cy="14" r="27"/><rect x="-66" y="8" width="138" height="31" rx="15"/></g>`;
    if (much) o += clouds(look, night, much, sun);
    o += `<g class="sky-high">${cloud(170, 128, 0.9)}${cloud(790, 84, 0.62)}${cloud(1660, 120, 1)}</g>`;
    let ground = hill(flow([[0, 228], [270, 195], [765, 254], [1240, 178], [1610, 250], [1800, 212]]), night ? "#2c4189" : "#a9c3ff") + hill(flow([[0, 268], [330, 247], [930, 282], [1500, 237], [1800, 256]]), "var(--ground)");
    const petals = [0, 72, 144, 216, 288].map((a) => {
      const at = (f: (x: number) => number) => (7 * f((a * Math.PI) / 180)).toFixed(1);
      return `<circle cx="${at(Math.cos)}" cy="${at(Math.sin)}" r="5"/>`;
    });
    for (let i = 0; i < 15; i++) {
      const x = Math.round(60 + i * 122 + r() * 40);
      ground += `<g transform="translate(${x} ${Math.round(266 + r() * 14)})" fill="${night ? "#8ea9f5" : "#fff"}">${petals.join("")}<circle r="4" fill="#ff9dbb"/></g>`;
    }
    o += sides(land, ground);
  }
  if (look === "garden") {
    if (much) o += clouds(look, night, much, sun);
    const ground = hill(flow([[0, 222], [280, 188], [836, 256], [1500, 160], [1800, 186]]), night ? "#22443f" : "#8fcf9b") + hill(flow([[0, 256], [424, 241], [1270, 277], [1800, 250]]), night ? "#1a352f" : "#5cae70") + hill(flow([[0, 284], [477, 277], [1323, 290], [1800, 282]]), "var(--ground)");
    let grass = "";
    for (let i = 0; i < 26; i++) {
      const x = Math.round(20 + i * 70 + r() * 30);
      grass += `M${x} 288q-9-16-15-19M${x} 288q0-18 1-26M${x} 288q9-16 15-19`;
    }
    o += sides(land, ground + `<path d="${grass}" fill="none" stroke="${night ? "#3f7a55" : "#2f8a4a"}" stroke-width="5" stroke-linecap="round"/>`);
  }
  if (nauryz) o += `<g transform="translate(712 ${look === "y2k" ? 186 : 206}) scale(.88)">${village(look, night)}</g>`;
  return o;
}

// One piece of what flies around when everything for today is done.
export function confetti(look: Look, i: number): string {
  const colors = { brutal: ["#ff2a1f", "#fff", "#8a8a86", "#0a0a0a"], pixel: ["#ff4f9e", "#1fa2e6", "#4fb53c", "#ffd45c"], bunny: ["#ff9dbb", "#fff", "#8fd6b4"], garden: ["#6cc283", "#ffd45c", "#f0567f"], concert: ["#ff8fd0", "#7fe3ff", "#ffe66b", "#fff"], y2k: ["#fff", "#ff8ac6", "#a9b0f4", "#c9f26b"] }[look];
  const c = colors[i % colors.length];
  if (look === "pixel") return fill(bitmap(i % 2 ? HEART : STAR, 0, 0, 3), c);
  if (look === "bunny")
    return `<g transform="translate(11 14)" fill="${c}" stroke="#1f2f66"><ellipse cx="-4" cy="-8" rx="2.6" ry="6"/><ellipse cx="4" cy="-8" rx="2.6" ry="6"/><circle r="7"/></g>`;
  if (look === "y2k") return i % 3 ? `<path d="${sparkle(11, 11, 10)}" fill="${c}" stroke="#1d1650"/>` : `<path transform="scale(.44)" d="${CHROME_HEART}" fill="${c}" stroke="#1d1650" stroke-width="2.5"/>`;
  if (look === "concert") return `<path d="M8 1H15L13 21H6Z" fill="${c}"/>`;
  return `<path d="M11 21C2 13 3 5 11 0C19 5 20 13 11 21Z" fill="${c}"/>`;
}

// Flakes, petals or drops. Each one gets its own size, speed and start, and a height for when motion is off.
export function falling(count: number, fast = false) {
  const r = seeded(913);
  return Array.from({ length: count }, (_, i) => ({
    "--x": `${((i + r()) * (100 / count)).toFixed(1)}%`,
    "--y": `${Math.round(r() * 90)}%`,
    "--s": `${Math.round(4 + r() * 7)}px`,
    "--t": `${(fast ? 0.7 + r() * 0.5 : 9 + r() * 9).toFixed(2)}s`,
    "--d": `${(-r() * 18).toFixed(1)}s`,
    "--drift": `${Math.round(r() * 120 - 40)}px`,
  }));
}

export function fireworks(look: Look): string {
  const r = seeded(2027);
  const colors = ["#ff8fd0", "#ffe66b", "#7fe3ff", "#c6a6ff", "#fff"];
  return Array.from({ length: 11 }, (_, i) => {
    const x = Math.round(60 + i * 166 + r() * 50);
    const y = Math.round(48 + r() * 84);
    const size = 34 + r() * 26;
    let dots = "";
    for (let a = 0; a < 12; a++)
      for (const far of [0.45, 0.75, 1]) {
        const dx = Math.cos((a * Math.PI) / 6) * size * far;
        const dy = Math.sin((a * Math.PI) / 6) * size * far;
        const s = 1.6 + far * 1.6;
        dots += look === "pixel" ? box(Math.round((dx - s) / 2) * 2, Math.round((dy - s) / 2) * 2, 4, 4) : `M${(dx - s).toFixed(1)} ${dy.toFixed(1)}a${s} ${s} 0 1 0 ${s * 2} 0a${s} ${s} 0 1 0 ${-s * 2} 0Z`;
      }
    return `<g transform="translate(${x} ${y})"><path class="burst" style="animation-delay:${(-r() * 4.4).toFixed(2)}s" d="${dots}" fill="${colors[i % 5]}"/></g>`;
  }).join("");
}
