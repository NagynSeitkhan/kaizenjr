import { draw, smallGirl, type Picture } from "@/lib/pixels";
import { depth, GLASS, HEIGHT, itemOf, pictureOf, view, WALL, WIDTH, type Inside } from "@/lib/room";
import type { Hat } from "@/lib/parties";
import { BLANKET, LYING, placesIn } from "@/lib/roomLife";

// The room on a canvas: small for the Memory shelf, or inside a little house as a
// phone wallpaper. Everything is in room pixels and "size" is how big one is.
type G = CanvasRenderingContext2D;
export interface Person {
  x: number;
  y: number;
  flip: boolean;
  z: number;
  lies: boolean;
  on?: string; // the place in lib/roomLife.ts
  paint: (g: G, night: boolean) => void; // in a box of BOX
}
const BOX = [22, 33];

// The same patterns as the CSS ones in lib/room.ts, dot by dot.
const SURFACES: Record<string, (x: number, y: number) => string> = {
  wall: () => "#cfe3ff",
  floor: (_, y) => (y % 7 < 6 ? "#e2ae78" : "#c98f5b"),
  "paper-stripes": (x) => (x % 12 < 6 ? "#ffc9e0" : "#ffe3ef"),
  "paper-stars": (x, y) => ((x % 20 === 4 || x % 20 === 5) && (y % 20 === 5 || y % 20 === 6) ? "#ffe08a" : x % 20 === 14 && y % 20 === 13 ? "#fff" : "#3a2f86"),
  "paper-mint": (x, y) => ["#9fe3c6", "#d4f2e5", "#ecf9f3"][Number(x % 10 < 5) + Number(y % 10 < 5)],
  "ground-check": (x, y) => (x % 16 >= 8 !== y % 12 >= 6 ? "#ff9cc8" : "#fff"),
  "ground-dark": (_, y) => (y % 7 < 6 ? "#4d2b2f" : "#3a1f26"),
  "ground-grass": (x, y) => ((x % 26 === 4 || x % 26 === 5) && (y % 14 === 3 || y % 14 === 4) ? "#fff" : (x % 26 === 17 || x % 26 === 18) && (y % 14 === 10 || y % 14 === 11) ? "#ffd45c" : "#7fcf7f"),
};
// Outside at night everything has less light, as in the room.
function dusk(night: boolean, color: string) {
  if (!night) return color;
  const n = parseInt(color.slice(1), 16);
  return `rgb(${[(n >> 16) * 0.58, ((n >> 8) & 255) * 0.54, (n & 255) * 0.82].map(Math.round).join()})`;
}
const duskPicture = (night: boolean, p: Picture): Picture => ({ ...p, paths: p.paths.map(({ color, d }) => ({ color: color.length === 7 ? dusk(night, color) : color, d })) });
function fill(g: G, color: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
function paintPicture(g: G, p: Picture, x: number, y: number) {
  g.save();
  g.translate(x, y);
  for (const { color, d } of p.paths) {
    g.fillStyle = color;
    g.fill(new Path2D(d));
  }
  g.restore();
}
function flipped(g: G, on: boolean, x: number, y: number, w: number, paint: () => void) {
  g.save();
  g.translate(on ? x + w : x, y);
  if (on) g.scale(-1, 1);
  paint();
  g.restore();
}

interface Outside {
  night: boolean;
  falls: "snow" | "rain" | null;
  fireworks: boolean;
}
function paintRoom(g: G, room: Inside, out: Outside, people: Person[]) {
  g.save();
  g.beginPath();
  g.rect(0, 0, WIDTH, HEIGHT);
  g.clip();
  const wall = SURFACES[room.paper] ?? SURFACES.wall;
  const floor = SURFACES[room.ground] ?? SURFACES.floor;
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; ) {
      const at = (i: number) => (y < WALL ? wall(i, y) : floor(i, y - WALL));
      let n = 1;
      while (x + n < WIDTH && at(x + n) === at(x)) n++;
      fill(g, at(x), x, y, n, 1);
      x += n;
    }
  fill(g, "#22124d", 0, WALL - 5, WIDTH, 5);
  fill(g, "#fff", 0, WALL - 4, WIDTH, 3);
  paintPicture(g, { w: 34, h: 30, paths: view(out) }, GLASS.x, GLASS.y);

  const things = room.placed.map((p) => {
    const i = itemOf(p.id)!;
    return { z: depth(p, room.placed), paint: () => flipped(g, p.flip, p.x, p.y, i.w, () => paintPicture(g, pictureOf(i), 0, 0)) };
  });
  const places = placesIn(room.placed);
  const everyone = people.flatMap((p) => {
    const person = {
      z: p.z,
      paint: () =>
        flipped(g, p.flip, p.x, p.y, BOX[0], () => {
          if (p.lies) {
            g.translate(BOX[0] / 2, BOX[1] / 2);
            g.rotate(-Math.PI / 2);
            g.scale(LYING, LYING);
            g.translate(-BOX[0] / 2, -BOX[1] / 2);
          }
          p.paint(g, out.night);
        }),
    };
    // The blanket, or the front of the sofa.
    const place = places.find((q) => q.key === p.on);
    const thing = place && room.placed.find((q) => q.id === place.item);
    if (!place || !thing || !(place.seat.cover || place.seat.blanket)) return [person];
    const i = itemOf(thing.id)!;
    const front = () => {
      if (place.seat.blanket) return paintPicture(g, BLANKET.picture, ...BLANKET.at);
      g.beginPath();
      g.rect(-1, place.seat.cover!, i.w + 2, i.h);
      g.clip();
      paintPicture(g, pictureOf(i), 0, 0);
    };
    return [person, { z: p.z + 1, paint: () => flipped(g, thing.flip, thing.x, thing.y, i.w, front) }];
  });
  for (const t of [...things, ...everyone].sort((a, b) => a.z - b.z)) t.paint();

  if (out.night) {
    g.globalCompositeOperation = "multiply";
    fill(g, "#8a80da", 0, 0, WIDTH, HEIGHT);
    g.globalCompositeOperation = "screen";
    g.globalAlpha = 0.75;
    for (const p of room.placed) {
      const { glow, w } = itemOf(p.id)!;
      if (!glow) continue;
      const [color, gx, gy, wide, high = wide] = glow;
      g.save();
      g.translate(p.x + (p.flip ? w - gx : gx), p.y + gy);
      g.scale(1, high / wide);
      const light = g.createRadialGradient(0, 0, 0, 0, 0, wide);
      light.addColorStop(0, color);
      light.addColorStop(0.38, `${color}66`);
      light.addColorStop(1, `${color}00`);
      fill(g, light as unknown as string, -wide, -wide, wide * 2, wide * 2);
      g.restore();
    }
  }
  g.restore();
}

function start(canvas: HTMLCanvasElement, w: number, h: number, size: number): G {
  canvas.width = w * size;
  canvas.height = h * size;
  const g = canvas.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.scale(size, size);
  return g;
}
export const drawRoom = (canvas: HTMLCanvasElement, room: Inside) => paintRoom(start(canvas, WIDTH, HEIGHT, 4), room, { night: false, falls: null, fireworks: false }, []);

// Whoever is in the room right now, where they stand. Drawings that need the page's
// CSS are turned into pictures first.
export async function peopleIn(room: Element, hat: Hat): Promise<Person[]> {
  const box = room.getBoundingClientRect();
  const unit = box.width / WIDTH;
  return Promise.all(
    [...room.querySelectorAll<HTMLElement>(".resident")].map(async (el) => {
      const at = el.getBoundingClientRect();
      const mini = el.querySelector("canvas");
      const who = el.dataset.who ?? "";
      const asleep = "asleep" in el.dataset;
      const svg = el.querySelector<SVGSVGElement>("svg.asker");
      const image = svg && (await asImage(svg));
      return {
        x: Math.round((at.left - box.left) / unit),
        y: Math.round((at.top - box.top) / unit),
        flip: !!el.querySelector(".flipped"),
        z: Number(el.style.zIndex),
        lies: el.dataset.pose === "lie",
        on: el.dataset.on,
        paint: (g: G, night: boolean) => {
          if (mini) {
            const high = BOX[1] * Number(mini.dataset.hat || 1);
            const wide = (high * mini.width) / mini.height;
            g.drawImage(mini, (BOX[0] - wide) / 2, BOX[1] - high, wide, high);
          } else if (image) {
            g.imageSmoothingEnabled = true;
            g.drawImage(image, 0, (BOX[1] - (BOX[0] * 262) / 260) / 2, BOX[0], (BOX[0] * 262) / 260);
            g.imageSmoothingEnabled = false;
          } else paintPicture(g, smallGirl(who, asleep && (night || el.dataset.pose === "lie"), hat), 1, 1);
        },
      };
    })
  );
}
const LOOKS = ["fill", "stroke", "stroke-width", "stroke-linejoin", "stroke-linecap", "opacity", "display", "visibility", "transform", "transform-origin", "transform-box", "rotate", "translate", "scale"];
async function asImage(svg: SVGSVGElement): Promise<HTMLImageElement | null> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const to = copy.querySelectorAll<SVGElement>("*");
  svg.querySelectorAll("*").forEach((el, i) => {
    const now = getComputedStyle(el);
    for (const name of LOOKS) to[i].style.setProperty(name, now.getPropertyValue(name));
    to[i].style.animation = "none";
  });
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", "520");
  copy.setAttribute("height", "524");
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  return image.decode().then(
    () => image,
    () => null
  );
}

// The same "random" every time, so changing day to night doesn't move the stars.
const dice = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const W = 258;
const H = 560;
const C = W / 2;
const LEFT = 9; // where the room is
const TOP = 288;
const SOIL = TOP + HEIGHT + 4;

const SNOWMAN = draw(24, 34, "k7,0,10,6 P7,5,10,1 k4,6,16,2 w@11.5,13,6 w@11.5,25,8 k8,12,2,2 k14,12,2,2 o11,14,5,2 P5,18,14,3 P16,20,3,6 k11,23,2,2 k11,27,2,2 n0,19,4,1 n1,17,1,3 n20,19,4,1 n22,17,1,3");
const POSTBOX = draw(18, 28, "P2,0,14,1 P0,1,18,12 l2,3,14,2 k4,7,10,2 w6,8,6,4 n7,13,4,15 y16,0,2,6");
const FLOWERS = draw(26, 12, "G4,5,1,7 G12,4,1,8 G20,6,1,6 P2,2,5,3 y4,3,1,1 w10,0,5,4 y12,1,1,2 V18,3,5,3 y20,4,1,1", { bare: true });
const MOON = draw(22, 22, "c@10,11,10 .@15,8,8", { bare: true });
const SUN = draw(24, 24, "y@11.5,11.5,9 c@11.5,11.5,6 y11,0,2,2 y11,22,2,2 y0,11,2,2 y22,11,2,2", { bare: true });
const CLOUD = draw(34, 12, "w4,6,28,6 w8,3,12,4 w10,1,8,3 w18,4,9,3 w0,8,34,4 e2,11,30,1", { bare: true });
const BURST = ["#ff8fd0", "#ffe66b", "#7fe3ff", "#c6a6ff", "#ffffff"];

export function drawWallpaper(canvas: HTMLCanvasElement, room: Inside, out: Outside, people: Person[], winter: boolean) {
  const g = start(canvas, W, H, 5);
  const r = dice(2027);
  const { night } = out;
  // The sky. The clock goes here, so nothing big at the top.
  const bands = night ? ["#1b1147", "#211554", "#281a62", "#312171", "#3d2a80", "#4c358f"] : ["#79c9fb", "#86d0fc", "#95d7fd", "#a6defe", "#bae6fe", "#d0eeff"];
  bands.forEach((color, i) => fill(g, color, 0, i * 70, W, H - i * 70));
  if (night) for (let i = 0; i < 120; i++) fill(g, r() < 0.3 ? "#ffe9a8" : "#fff", Math.floor(r() * W), Math.floor(r() * 300), 1, 1);
  paintPicture(g, night ? MOON : SUN, 214, 172);
  if (!night) for (const [x, y] of [[-9, 34], [180, 72], [120, 128], [14, 188]]) paintPicture(g, CLOUD, x, y);
  if (out.fireworks)
    for (const [i, [x, y, size]] of [[48, 54, 28], [196, 42, 33], [128, 110, 36], [36, 168, 24], [218, 134, 22]].entries())
      for (let a = 0; a < 16; a++)
        for (const far of [0.35, 0.6, 0.82, 1]) fill(g, BURST[(i + (far < 0.5 ? 1 : 0)) % 5], Math.round(x + Math.cos((a * Math.PI) / 8) * size * far), Math.round(y + Math.sin((a * Math.PI) / 8) * size * far), far === 1 ? 2 : 1, far === 1 ? 2 : 1);
  // Hills behind the house
  const hill = night ? (winter ? "#8f8ad0" : "#2c5a5e") : winter ? "#e6f1ff" : "#8bd28a";
  for (let x = 0; x < W; x++) {
    const y = Math.round(380 - Math.sin(x / 36) * 12 - Math.sin(x / 15 + 2) * 5);
    fill(g, hill, x, y, 1, H - y);
  }

  // Chimney, roof and a round window
  const ink = "#22124d";
  fill(g, ink, 178, 206, 22, 66);
  fill(g, dusk(night, "#c9605f"), 179, 207, 20, 64);
  for (let y = 211; y < 271; y += 5) fill(g, dusk(night, "#a94a50"), 179, y, 20, 1);
  for (const [x, y, w] of [[184, 194, 9], [189, 181, 12], [197, 168, 8]]) {
    g.globalAlpha = 0.75;
    fill(g, "#fff", x, y, w, w - 2);
    fill(g, "#fff", x - 1, y + 1, w + 2, w - 4);
    g.globalAlpha = 1;
  }
  const high = 210;
  const low = TOP - 3;
  const wide = (y: number) => 14 + Math.round((y - high) * 1.5);
  for (let y = high; y < low; y++) {
    const half = wide(y);
    fill(g, ink, C - half - 1, y, half * 2 + 2, 1);
    fill(g, dusk(night, (y - high) % 8 === 7 ? "#c22e74" : "#ff4f9e"), C - half, y, half * 2, 1);
    if ((y - high) % 8 !== 7) for (let x = ((y - high) >> 3) % 2 ? 6 : 0; x < W; x += 12) if (Math.abs(x - C) < half - 1) fill(g, dusk(night, "#e03d88"), x, y, 1, 1);
  }
  fill(g, ink, C - 15, high - 1, 30, 1);
  fill(g, ink, C - wide(low) - 1, low, wide(low) * 2 + 2, 1);
  if (winter)
    for (let x = -wide(low); x < wide(low); x++) {
      const y = Math.max(high, high + Math.ceil((Math.abs(x) - 14) / 1.5));
      fill(g, night ? "#c9c5f2" : "#fff", C + x, y - 1, 1, 7 + Math.round(Math.sin(x / 4) * 1.6 + Math.sin(x / 9) * 1.4));
    }
  paintPicture(g, draw(24, 24, `w@11.5,11.5,11 ${night ? "y" : "b"}@11.5,11.5,8 w11,3,2,18 w3,11,18,2`), C - 12, 242);

  // The walls, the room, and what's in front
  const land = night ? (winter ? "#aaa5e6" : "#3b7a60") : winter ? "#ffffff" : "#74cc8b";
  const shade = night ? (winter ? "#9792d8" : "#33694f") : winter ? "#dcebfb" : "#5fba78";
  fill(g, land, 0, SOIL - 6, W, H);
  fill(g, ink, LEFT - 4, TOP - 4, WIDTH + 8, HEIGHT + 8);
  fill(g, dusk(night, "#fff1d6"), LEFT - 3, TOP - 3, WIDTH + 6, HEIGHT + 6);
  fill(g, ink, LEFT - 1, TOP - 1, WIDTH + 2, HEIGHT + 2);
  g.save();
  g.translate(LEFT, TOP);
  paintRoom(g, room, out, people);
  g.restore();
  for (let y = SOIL + 1; y < H; y++) {
    const t = (y - SOIL) / (H - SOIL);
    const half = 20 + Math.round(t * 24 + Math.sin(y / 6) * 1.5);
    fill(g, shade, C - half + Math.round(Math.sin(y / 17) * 6), y, half * 2, 1);
  }
  for (let i = 0; i < 45; i++) fill(g, shade, Math.floor(r() * W), SOIL + 6 + Math.floor(r() * 104), 3, 1);
  paintPicture(g, duskPicture(night, winter ? SNOWMAN : FLOWERS), 28, winter ? SOIL + 14 : SOIL + 36);
  if (!winter) paintPicture(g, duskPicture(night, FLOWERS), 190, SOIL + 76);
  paintPicture(g, duskPicture(night, POSTBOX), 208, SOIL + 16);
  if (winter) for (let i = 0; i < 180; i++) fill(g, "#fff", Math.floor(r() * W), i % 3 ? Math.floor(r() * 204) : SOIL + Math.floor(r() * 110), i % 4 ? 1 : 2, i % 4 ? 1 : 2);
}
