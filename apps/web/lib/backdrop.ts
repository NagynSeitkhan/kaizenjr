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

function houses(seed: number, low: number, high: number, wall: string, window: string, lit: number, snow: boolean) {
  const q = seeded(seed);
  let walls = "";
  let windows = "";
  let roofs = "";
  for (let x = 0; x < 1800; ) {
    const w = 56 + Math.round(q() * 7) * 8;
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
  o += '<path d="M0 300V278H1800V300Z" fill="var(--ground)"/><path d="M0 274H1800V280H0Z" fill="#8f7be8"/>';
  return o + fill(Array.from({ length: 60 }, (_, i) => box(8 + i * 30, 275, 12, 4)).join(""), "#ffe66b");
}

const CLOUD = ["000111100000", "001111111000", "011111111110", "111111111111", "111111111111"];
const SUN = ["000010000", "010000010", "000111000", "001111100", "101111101", "001111100", "000111000", "010000010", "000010000"];
// How much of the sky the clouds cover. On a grey day they fill it.
function clouds(look: Look, night: boolean, much: number) {
  const grey = much === 2;
  const color = look === "bunny" ? (night ? "#3b52a0" : grey ? "#eef3ff" : "#fff") : night ? (look === "pixel" ? "#4b3392" : "#3a486b") : grey ? "#e9ebf5" : "#fff";
  const spots = grey ? [[40, 60, 1], [270, 8, 1.3], [520, 74, 0.9], [735, 10, 1.25], [985, 62, 1], [1190, 6, 1.35], [1450, 66, 1], [1640, 14, 1.2]] : [[330, 30, 0.9], [960, 72, 0.8], [1290, 22, 1]];
  const shapes = spots.map(([x, y, s]) =>
    look === "pixel"
      ? fill(bitmap(CLOUD, x, y, 12 * s), color)
      : `<g transform="translate(${x + 66 * s} ${y + 40 * s}) scale(${s})" fill="${color}"><circle r="34"/><circle cx="-42" cy="12" r="24"/><circle cx="44" cy="10" r="28"/><rect x="-66" y="6" width="138" height="32" rx="16"/></g>`
  );
  return (grey ? `<path d="M0 -200H1800V300H0Z" fill="${night ? "#0a0d20" : "#6b7192"}" fill-opacity=".2"/>` : "") + `<g class="sky-high">${shapes.join("")}</g>`;
}

// "clouds" is null while the weather isn't known.
export function backdrop(look: Look, night: boolean, { snow = false, stage = false, clouds: much = null }: { snow?: boolean; stage?: boolean; clouds?: number | null } = {}): string {
  if (look === "concert" || stage) return concert();
  // Hills get a white edge: the same shape in white, just behind and a bit higher.
  const hill = (d: string, color: string) => (snow ? `<path d="${d}" fill="#fff" transform="translate(0 -9)"/>` : "") + `<path d="${d}" fill="${color}"/>`;
  const r = seeded(77);
  let o = "";
  if (night && much !== 2) {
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
    if (!night && (much === 0 || much === 1)) o += `<g class="sky-high"><g class="deco">${fill(bitmap(SUN, 850, 14, 9), "#ffd43b")}</g></g>`;
    if (much) o += clouds(look, night, much);
    o += night
      ? houses(5, 70, 150, "#2d1a70", "#ffd45c", 0.65, snow) + houses(21, 30, 88, "#1e1050", "#ff86bd", 0.65, snow)
      : houses(5, 70, 150, "#c89df0", "#e3c8fa", 0.5, snow) + houses(21, 30, 88, "#8d5fd9", "#c9a7f5", 0.5, snow);
  }
  if (look === "bunny") {
    const cloud = (x: number, y: number, s: number) =>
      `<g transform="translate(${x} ${y}) scale(${s})" fill="${night ? "#4660b4" : "#fff"}"><ellipse cx="-20" cy="-46" rx="11" ry="34" transform="rotate(-9 -20 -46)"/><ellipse cx="20" cy="-46" rx="11" ry="34" transform="rotate(9 20 -46)"/><circle r="36"/><circle cx="-44" cy="14" r="25"/><circle cx="46" cy="14" r="27"/><rect x="-66" y="8" width="138" height="31" rx="15"/></g>`;
    if (!night && (much === 0 || much === 1)) o += '<g class="sky-high"><circle class="deco" cx="900" cy="58" r="32" fill="#ffd97a"/></g>';
    if (much) o += clouds(look, night, much);
    o += `<g class="sky-high">${cloud(170, 128, 0.9)}${cloud(790, 84, 0.62)}${cloud(1660, 120, 1)}</g>`;
    o += hill("M0 300V236Q240 160 520 226T1020 214T1480 222T1800 196V300Z", night ? "#2c4189" : "#a9c3ff") + hill("M0 300V272Q300 226 640 266T1240 258T1800 262V300Z", "var(--ground)");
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
    if (much !== 2)
      o += night
        ? '<g class="sky-high"><circle class="deco" cx="860" cy="70" r="30" fill="#fff2c9"/></g>'
        : '<g class="sky-high"><circle class="deco" cx="860" cy="72" r="36" fill="#ffd45c"/></g>';
    if (much) o += clouds(look, night, much);
    o += hill("M0 300V230Q260 150 560 224T1160 210T1800 190V300Z", night ? "#22443f" : "#8fcf9b") + hill("M0 300V262Q400 222 860 260T1800 250V300Z", night ? "#1a352f" : "#5cae70") + hill("M0 300V286Q450 270 900 284T1800 282V300Z", "var(--ground)");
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
  const colors = { pixel: ["#ff4f9e", "#1fa2e6", "#4fb53c", "#ffd45c"], bunny: ["#ff9dbb", "#fff", "#8fd6b4"], garden: ["#6cc283", "#ffd45c", "#f0567f"], concert: ["#ff8fd0", "#7fe3ff", "#ffe66b", "#fff"] }[look];
  const c = colors[i % colors.length];
  if (look === "pixel") return fill(bitmap(i % 2 ? HEART : STAR, 0, 0, 3), c);
  if (look === "bunny")
    return `<g transform="translate(11 14)" fill="${c}" stroke="#1f2f66"><ellipse cx="-4" cy="-8" rx="2.6" ry="6"/><ellipse cx="4" cy="-8" rx="2.6" ry="6"/><circle r="7"/></g>`;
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
