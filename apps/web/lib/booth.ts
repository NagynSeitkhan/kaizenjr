// The photobooth: four pictures on a strip, like the ones from a Korean booth. All of it
// is drawn here, for the screen and for the saved picture.
type G = CanvasRenderingContext2D;
export interface Guest {
  picture: CanvasImageSource; // the whole one, with a hat if there is one
  pad: number; // room on the sides for wings and such, 0 to 1 of the width
  over: number; // and on top
  w: number; // the size without that room
  h: number;
  eyes: { x: number; y: number };
  far: number;
}
export const POSES = ["Say hi", "Heads together", "Jump", "Peek", "Too close", "Upside down", "From the side", "Big heart"] as const;
export const SHOT = { w: 540, h: 384 };
export const STRIP = { w: 640, h: 1930 };

export interface Frame {
  name: string;
  back: string;
  ink: string;
  wall: [string, string]; // behind everyone
  dots: "check" | "stars" | "none" | "stripes" | "hearts";
  mark: string;
  grey?: true;
}
export const FRAMES: Frame[] = [
  { name: "Pink check", back: "#ffd3e6", ink: "#22124d", wall: ["#fff1f7", "#ffc2dc"], dots: "check", mark: "#ffb3d3" },
  { name: "Denim", back: "#7fa8e8", ink: "#ffffff", wall: ["#eaf3ff", "#b9d3fb"], dots: "stars", mark: "#ffffff" },
  { name: "Butter", back: "#ffe9a8", ink: "#4a2f12", wall: ["#fffaf0", "#ffd98a"], dots: "stripes", mark: "#ffdc80" },
  { name: "Grape", back: "#4b2f8f", ink: "#ffffff", wall: ["#efe6ff", "#c3aaf5"], dots: "hearts", mark: "#7a52d1" },
  { name: "Black", back: "#0a0a0a", ink: "#ffffff", wall: ["#e9e9e6", "#a9a9a6"], dots: "none", mark: "#0a0a0a", grey: true },
];

const wave = (t: number, k = 0) => Math.sin(t * 2.2 + k * 1.9);
function heart(g: G, x: number, y: number, r: number) {
  g.beginPath();
  g.moveTo(x, y + r);
  g.bezierCurveTo(x - r * 1.9, y - r * 0.2, x - r * 0.9, y - r * 1.35, x, y - r * 0.4);
  g.bezierCurveTo(x + r * 0.9, y - r * 1.35, x + r * 1.9, y - r * 0.2, x, y + r);
}
function star(g: G, x: number, y: number, r: number) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const k = i % 2 ? r * 0.5 : r;
    g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.closePath();
}

// One picture. "t" is seconds, so everyone breathes a little until the flash.
export function drawShot(g: G, x: number, y: number, frame: Frame, guests: Guest[], pose: number, t: number) {
  const { w: W, h: H } = SHOT;
  const n = guests.length;
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  const f = g.createLinearGradient(0, 0, 0, H);
  f.addColorStop(0, frame.wall[0]);
  f.addColorStop(1, frame.wall[1]);
  g.fillStyle = f;
  g.fillRect(0, 0, W, H);
  // A curtain, so it's a booth.
  for (let i = 0; i < 9; i++) {
    const c = g.createLinearGradient((i * W) / 9, 0, ((i + 1) * W) / 9, 0);
    c.addColorStop(0, "rgba(255,255,255,.28)");
    c.addColorStop(0.55, "rgba(255,255,255,0)");
    c.addColorStop(1, "rgba(40,10,60,.09)");
    g.fillStyle = c;
    g.fillRect((i * W) / 9, 0, W / 9, H);
  }
  if (frame.grey) g.filter = "grayscale(1) contrast(1.1)";

  // A point of someone (0 to 1) at a place, so high.
  const put = (p: Guest, rx: number, ry: number, px: number, py: number, high: number, turn = 0, flip = false) => {
    const wide = (high * p.w) / p.h;
    g.save();
    g.translate(px, py);
    g.rotate(turn);
    if (flip) g.scale(-1, 1);
    g.drawImage(p.picture, -(rx + p.pad) * wide, -(ry + p.over) * high, wide * (1 + 2 * p.pad), high * (1 + p.over));
    g.restore();
  };
  // More than three stand in two rows, and the back row looks over the front one.
  const back = n > 3 ? Math.floor(n / 2) : 0;
  const inRow = (i: number) => (i < back ? { at: i, of: back } : { at: i - back, of: n - back });
  const side = (i: number) => (inRow(i).of === 1 ? 0 : (inRow(i).at / (inRow(i).of - 1) - 0.5) * 2); // -1 on the left, 1 on the right
  const spot = (i: number, room = 1) => W / 2 + (side(i) / 2) * W * room * (inRow(i).of > 2 ? 0.66 : 0.44);
  const up = (i: number) => (i < back ? H * 0.36 : 0);
  const size = (k: number) => H * k * (back ? 0.68 : n > 2 ? 0.86 : 1);
  // In the middle last, so they stand in front.
  const order = guests.map((p, i) => ({ p, i })).sort((a, b) => Number(b.i < back) - Number(a.i < back) || Math.abs(side(b.i)) - Math.abs(side(a.i)));

  if (pose === 2) {
    g.strokeStyle = "rgba(34,18,77,.35)";
    g.lineWidth = 5;
    g.lineCap = "round";
    for (let i = back; i < n; i++) for (const d of [-26, 0, 26]) {
      g.beginPath();
      g.moveTo(spot(i) + d, H - 40 + Math.abs(d) * 0.4);
      g.lineTo(spot(i) + d, H - 14);
      g.stroke();
    }
  }
  if (pose === 7) {
    g.fillStyle = "#ff4f7e";
    heart(g, W / 2, H * 0.5, H * (0.36 + 0.012 * wave(t)));
    g.fill();
    g.fillStyle = "rgba(255,255,255,.5)";
    g.beginPath();
    g.ellipse(W / 2 - H * 0.25, H * 0.27, H * 0.07, H * 0.035, -0.7, 0, 7);
    g.fill();
  }
  if (pose === 4 && n > 0) {
    // Someone found the camera.
    const big = guests[0];
    guests.slice(1).forEach((p, i) => put(p, 0.5, 1, W * (n > 2 ? 0.52 + (0.4 * i) / Math.max(1, n - 2) : 0.8), H * 1.02 + wave(t, i) * 3, H * 0.62, 0.05 * wave(t, i)));
    const gap = W * (n > 1 ? 0.27 : 0.34);
    put(big, big.eyes.x, big.eyes.y, W * (n > 1 ? 0.27 : 0.5) + wave(t) * 5, H * 0.5, ((gap / big.far) * big.h) / big.w, -0.09);
  } else
    for (const { p, i } of order) {
      const s = side(i);
      const sway = 0.025 * wave(t, i);
      if (pose === 0) put(p, 0.5, 1, spot(i), H * 1.03 + (Math.abs(s) < 0.6 ? 10 : 0) - up(i), size(0.84), sway + s * 0.05, i % 2 === 1);
      if (pose === 1) put(p, 0.5, 0.72, spot(i, back ? 0.84 : 0.74), H * 0.9 + Math.abs(s) * 8 - up(i) * 1.1, size(back ? 1.1 : 1.2), sway - s * 0.2);
      if (pose === 2) put(p, 0.5, 0.5, spot(i, 1.05), H * ((back ? 0.62 : 0.42) + (i % 2) * 0.09) - up(i) * 1.1 + wave(t * 1.6, i) * 8, size(0.7), (i % 2 ? 1 : -1) * 0.2 + sway);
      if (pose === 3) put(p, p.eyes.x, p.eyes.y, spot(i, 1.05), H * (0.84 + (i % 2) * 0.05) - up(i) + wave(t, i) * 6, size(1.05), sway);
      if (pose === 5) {
        const hangs = back ? i < back : i % 2 === (n > 1 ? 1 : 0);
        put(p, 0.5, 1, spot(i), hangs ? -H * 0.05 : H * 1.04, size(0.8), (hangs ? Math.PI : 0) + sway);
      }
      if (pose === 6) {
        const left = i % 2 === 0;
        const row = Math.floor(i / 2);
        const rows = Math.ceil(n / 2);
        put(p, 0.5, 0.62, left ? W * 0.17 : W * 0.83, H * ((row + 0.62) / (rows + 0.2)) + wave(t, i) * 4, H * (rows > 1 ? 0.78 : 1.05) * (rows > 2 ? 0.8 : 1), (left ? 1 : -1) * 0.95 + sway);
      }
      if (pose === 7) put(p, 0.5, 1, n === 1 ? W / 2 : W / 2 + s * W * 0.33, H * 1.03 - up(i), size(0.74), s * 0.06 + sway);
    }
  g.restore();
}

function pattern(g: G, f: Frame) {
  const { w, h } = STRIP;
  g.fillStyle = f.back;
  g.fillRect(0, 0, w, h);
  g.fillStyle = f.mark;
  if (f.dots === "check") for (let y = 0; y < h; y += 40) for (let x = (y / 40) % 2 ? 40 : 0; x < w; x += 80) g.fillRect(x, y, 40, 40);
  if (f.dots === "stripes") for (let x = 0; x < w; x += 40) g.fillRect(x, 0, 20, h);
  if (f.dots === "stars" || f.dots === "hearts")
    for (let y = 26, r = 0; y < h; y += 58, r++)
      for (let x = r % 2 ? 60 : 22; x < w; x += 76) {
        if (f.dots === "stars") star(g, x, y, 9);
        else heart(g, x, y, 8);
        g.fill();
      }
}

// Stickers half on the frame and half on the pictures.
function stickers(g: G) {
  const all: [string, number, number, number, number, string][] = [
    ["heart", 58, 70, 30, -0.3, "#ff4f9e"],
    ["star", 588, 372, 34, 0.25, "#ffd45c"],
    ["heart", 596, 452, 18, 0.3, "#ff9cc8"],
    ["star", 44, 846, 26, -0.2, "#8fd3ff"],
    ["heart", 590, 1236, 34, 0.35, "#e5404f"],
    ["star", 60, 1284, 20, 0.1, "#ffd45c"],
    ["star", 566, 1660, 28, -0.25, "#c3aaf5"],
    ["heart", 50, 1640, 26, -0.25, "#ff4f9e"],
  ];
  for (const [what, x, y, r, turn, color] of all) {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    if (what === "heart") heart(g, 0, 0, r);
    else star(g, 0, 0, r);
    g.lineJoin = "round";
    g.lineWidth = 12;
    g.strokeStyle = "#fff";
    g.shadowColor = "rgba(30,10,50,.3)";
    g.shadowBlur = 8;
    g.stroke();
    g.shadowColor = "transparent";
    g.fillStyle = color;
    g.fill();
    g.restore();
  }
}

export interface Strip {
  frame: Frame;
  guests: Guest[][]; // who's in every picture, as they were dressed then
  poses: number[];
  text: string;
  date: string;
  font: string;
  stickers: boolean;
}
export function drawStrip(canvas: HTMLCanvasElement, s: Strip) {
  Object.assign(canvas, { width: STRIP.w, height: STRIP.h });
  const g = canvas.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  pattern(g, s.frame);
  const x = (STRIP.w - SHOT.w) / 2;
  s.poses.forEach((pose, i) => {
    const y = 50 + i * (SHOT.h + 24);
    if (s.frame.dots !== "none") {
      g.fillStyle = "#fff";
      g.fillRect(x - 7, y - 7, SHOT.w + 14, SHOT.h + 14);
    }
    drawShot(g, x, y, s.frame, s.guests[i], pose, i * 1.7);
  });
  // The bottom, plain enough to read.
  const top = 50 + 4 * (SHOT.h + 24);
  if (s.frame.dots !== "none") {
    g.fillStyle = s.frame.back;
    g.fillRect(0, top + 4, STRIP.w, STRIP.h);
  }
  if (s.stickers) stickers(g);
  g.fillStyle = s.frame.ink;
  g.textAlign = "center";
  let size = 92;
  do g.font = `400 ${(size -= 4)}px ${s.font}`;
  while (size > 30 && g.measureText(s.text).width > SHOT.w - 30);
  g.textBaseline = "middle";
  g.fillText(s.text, STRIP.w / 2, top + (s.date ? 82 : 100));
  g.font = `400 34px ${s.font}`;
  g.fillText(s.date, STRIP.w / 2, top + 160);
}
