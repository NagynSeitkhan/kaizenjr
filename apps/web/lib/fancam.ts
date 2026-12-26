// The fancam: draws one moment of the edit, for any size of screen. The same code
// makes the saved video.
export interface Star {
  picture: CanvasImageSource;
  w: number;
  h: number;
  eyes: { x: number; y: number }; // the middle between them, 0 to 1
  far: number; // from one eye to the other, 0 to 1 across the picture
  name: string;
  color: string;
  date: string; // 261226
  font: string;
}
export const BEATS = 32; // then it starts again
export const BPM = 104; // Candy shop

const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n));
const out = (p: number) => 1 - (1 - clamp(p)) ** 3;
const DARK = "#0b0a2a";
const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
function mixed(hex: string, other: string, k: number) {
  const [a, b] = [hex, other].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`;
}

export function drawFancam(g: CanvasRenderingContext2D, W: number, H: number, beat: number, s: Star, calm: boolean) {
  const u = Math.min(W, H);
  const tall = H > W;
  const b = ((beat % BEATS) + BEATS) % BEATS;
  const FONT = s.font;
  const pulse = calm ? 0 : (1 - (b % 1)) ** 3; // strongest on the beat
  const cut = SHOTS.filter(([from]) => from <= b).at(-1)!;
  const p = (b - cut[0]) / cut[1];
  const light = mixed(s.color, "#ffffff", 0.45);
  const deep = mixed(s.color, DARK, 0.62);

  // The picture with one of its points at a place on the screen.
  const put = (rx: number, ry: number, x: number, y: number, high: number, { turn = 0, flip = false, alpha = 1 } = {}) => {
    const wide = (high * s.w) / s.h;
    g.save();
    g.globalAlpha *= alpha;
    g.translate(x, y);
    g.rotate(turn);
    if (flip) g.scale(-1, 1);
    g.drawImage(s.picture, -rx * wide, -ry * high, wide, high);
    g.restore();
  };
  // So big that the eyes are this far from each other.
  const close = (gap: number) => ((gap / s.far) * s.h) / s.w;
  const paint = (top: string, bottom: string) => {
    const f = g.createLinearGradient(0, 0, 0, H);
    f.addColorStop(0, top);
    f.addColorStop(1, bottom);
    g.fillStyle = f;
    g.fillRect(0, 0, W, H);
  };
  const beams = (k: number, alpha: number) => {
    g.save();
    g.globalAlpha *= alpha;
    for (let i = 0; i < 5; i++) {
      const x = W * (0.1 + i * 0.2);
      const sway = calm ? 0 : Math.sin(b * 0.7 + i * 1.7) * W * 0.09;
      const f = g.createLinearGradient(0, 0, 0, H * 0.9);
      f.addColorStop(0, i % 2 ? "#fff" : light);
      f.addColorStop(1, "transparent");
      g.fillStyle = f;
      g.beginPath();
      g.moveTo(x - u * 0.01, -5);
      g.lineTo(x + u * 0.01, -5);
      g.lineTo(x + sway + u * k, H * 0.9);
      g.lineTo(x + sway - u * k, H * 0.9);
      g.fill();
    }
    g.restore();
  };
  const crowd = () => {
    const step = u * 0.09;
    for (let i = 0; i * step < W + step; i++) {
      const up = calm ? 0 : Math.abs(Math.sin((b + (i % 2) * 0.5) * Math.PI)) * u * 0.018;
      const x = i * step + (i % 2) * step * 0.2;
      const y = H - u * (0.02 + rand(i) * 0.03) - up;
      g.save();
      g.translate(x, y);
      g.rotate(calm ? 0 : Math.sin(b * Math.PI + i) * 0.14);
      g.fillStyle = "#fff";
      g.fillRect(-u * 0.005, -u * 0.05, u * 0.01, u * 0.06);
      g.shadowColor = s.color;
      g.shadowBlur = u * 0.03;
      g.fillStyle = light;
      g.beginPath();
      g.arc(0, -u * 0.065, u * 0.02, 0, 7);
      g.fill();
      g.restore();
      g.fillStyle = "#07061c";
      g.beginPath();
      g.arc(x, H + u * 0.015, u * 0.045, 0, 7);
      g.fill();
    }
  };
  const sparkles = (n: number, seed: number) => {
    for (let i = 0; i < n; i++) {
      const on = calm ? 0.7 : Math.max(0, Math.sin(b * 1.3 + i * 2.1));
      const r = u * (0.012 + rand(i + seed) * 0.032) * on;
      const x = rand(i * 3 + seed) * W;
      const y = rand(i * 7 + seed) * H;
      g.fillStyle = i % 3 ? "#fff" : light;
      g.beginPath();
      for (let k = 0; k < 8; k++) g.lineTo(x + Math.cos((k * Math.PI) / 4) * r * (k % 2 ? 0.22 : 1), y + Math.sin((k * Math.PI) / 4) * r * (k % 2 ? 0.22 : 1));
      g.fill();
    }
  };
  const words = (text: string, x: number, y: number, size: number, most = Infinity) => {
    g.font = `400 ${size}px ${FONT}`;
    const wide = g.measureText(text).width;
    if (wide > most) g.font = `400 ${(size * most) / wide}px ${FONT}`;
    g.fillText(text, x, y);
  };
  g.save();
  g.globalAlpha = 1;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.imageSmoothingQuality = "high";
  const NAME = s.name.toUpperCase();
  const standing = Math.min(H * (tall ? 0.68 : 0.82), (W * (tall ? 1.15 : 0.9) * s.h) / s.w);
  const foot = tall ? H * 0.86 : H * 0.95;
  const grow = calm ? 1 : 1 + pulse * 0.035;

  switch (cut[2]) {
    case "dark": {
      paint("#05041a", DARK);
      const on = out((b - 1.9) * 4);
      g.fillStyle = "#fff";
      if (b < 2) {
        g.globalAlpha = out(b * 2);
        words(`${s.name} fancam`, W / 2, H * 0.47, u * 0.075, W * 0.86);
        g.globalAlpha *= 0.7;
        words(s.date, W / 2, H * 0.47 + u * 0.085, u * 0.04);
        g.globalAlpha = 1;
      } else {
        beams(0.1, 0.35 * on);
        const f = g.createRadialGradient(W / 2, foot, 0, W / 2, foot, u * 0.5);
        f.addColorStop(0, light);
        f.addColorStop(1, "transparent");
        g.globalAlpha = on * 0.7;
        g.fillStyle = f;
        g.fillRect(0, H * 0.5, W, H * 0.5);
        g.globalAlpha = on;
        put(0.5, 1, W / 2, foot, standing * (0.86 + p * 0.06));
        g.globalAlpha = 1;
      }
      crowd();
      break;
    }
    case "full":
      paint(deep, mixed(s.color, "#ffffff", 0.1));
      beams(0.13, 0.55);
      sparkles(16, 5);
      put(0.5, 1, W / 2, foot, standing * (0.92 + p * 0.16) * grow);
      crowd();
      break;
    case "eyes":
      paint(light, s.color);
      put(s.eyes.x, s.eyes.y, W * (0.5 + (calm ? 0 : (0.5 - p) * 0.08)), H * 0.5, close(Math.min(W * 0.52, H * 0.7)) * grow);
      break;
    case "face":
      paint(s.color, deep);
      sparkles(12, 20);
      put(s.eyes.x, s.eyes.y, W * 0.5, H * 0.47, close(u * 0.34) * (1 + p * 0.1) * grow, { flip: true, turn: calm ? 0 : -0.06 + p * 0.04 });
      break;
    case "three": {
      paint(DARK, s.color);
      beams(0.08, 0.4);
      const side = standing * 0.86;
      const apart = Math.min(W * 0.29, (side * s.w) / s.h) * out(p * 3);
      put(0.5, 1, W / 2 - apart, foot - H * 0.02, side * grow, { alpha: 0.55, turn: -0.05 });
      put(0.5, 1, W / 2 + apart, foot - H * 0.02, side * grow, { alpha: 0.55, flip: true, turn: 0.05 });
      put(0.5, 1, W / 2, foot + H * 0.02, standing * grow);
      sparkles(10, 40);
      break;
    }
    case "name": {
      paint(s.color, s.color);
      const rows = tall ? 6 : 4;
      g.font = `400 ${H / rows / 1.05}px ${FONT}`;
      const wide = g.measureText(`${NAME} `).width;
      g.fillStyle = light;
      for (let r = 0; r < rows; r++) {
        const move = ((calm ? 0 : p) * wide * (r % 2 ? 1 : -1) * 0.8 + wide * 20) % wide;
        g.textAlign = "left";
        for (let x = move - wide * 2; x < W + wide; x += wide) g.fillText(NAME, x, ((r + 0.5) * H) / rows);
      }
      g.textAlign = "center";
      put(0.5, 1, W / 2, tall ? H * 0.9 : H * 1.02, standing * 1.12 * grow);
      break;
    }
    case "tilt": {
      paint(light, "#ffffff");
      g.save();
      g.translate(W / 2, H / 2);
      g.rotate(-0.16);
      g.fillStyle = s.color;
      for (let i = -9; i < 10; i++) g.fillRect(-W * 1.5, i * u * 0.2, W * 3, u * 0.1);
      g.restore();
      put(s.eyes.x, s.eyes.y, W * 0.5, H * 0.45, close(u * 0.27) * grow, { turn: 0.13 - (calm ? 0 : p * 0.05) });
      break;
    }
    case "cards": {
      paint(deep, DARK);
      sparkles(18, 60);
      const cardW = Math.min(W * (tall ? 0.46 : 0.22), H * 0.36);
      const spots = tall ? [[0.29, 0.24, -0.14], [0.71, 0.32, 0.1], [0.28, 0.6, 0.08], [0.72, 0.68, -0.09], [0.5, 0.47, 0.03]] : [[0.16, 0.42, -0.13], [0.84, 0.42, 0.12], [0.35, 0.6, 0.07], [0.65, 0.6, -0.08], [0.5, 0.45, 0.02]];
      spots.forEach(([x, y, turn], i) => {
        const come = calm ? 1 : out((b - cut[0] - i * 0.75) * 2.4);
        if (come <= 0) return;
        const cw = cardW * (2 - come);
        g.save();
        g.globalAlpha = come;
        g.translate(x * W, y * H);
        g.rotate(turn);
        g.fillStyle = "#fff";
        g.fillRect(-cw / 2, -cw * 0.7, cw, cw * 1.4);
        g.beginPath();
        g.rect(-cw * 0.45, -cw * 0.65, cw * 0.9, cw * 1.08);
        g.clip();
        g.fillStyle = i % 2 ? light : s.color;
        g.fillRect(-cw / 2, -cw * 0.7, cw, cw * 1.4);
        put(s.eyes.x, s.eyes.y, 0, -cw * 0.12, close(cw * (i === 4 ? 0.42 : 0.32 + (i % 2) * 0.06)), { flip: i % 2 > 0 });
        g.restore();
        g.save();
        g.globalAlpha = come;
        g.translate(x * W, y * H);
        g.rotate(turn);
        g.fillStyle = "#22124d";
        words(s.name, 0, cw * 0.565, cw * 0.13, cw * 0.8);
        g.restore();
      });
      break;
    }
    default: {
      paint(mixed(s.color, "#ffffff", 0.2), deep);
      beams(0.16, 0.6);
      const size = Math.min(H * 0.34, u * 0.42);
      g.fillStyle = "#fff";
      words(NAME, W / 2, tall ? H * 0.2 : H * 0.27, size, W * 0.92);
      put(0.5, 1, W / 2, foot + H * 0.02, standing * (tall ? 1 : 0.86) * grow);
      for (let i = 0; i < 46; i++) {
        const fall = calm ? rand(i + 9) : (rand(i + 9) + p * (0.5 + rand(i) * 0.7)) % 1;
        g.save();
        g.translate(rand(i * 5) * W + (calm ? 0 : Math.sin(b + i) * u * 0.02), fall * H * 1.1 - H * 0.05);
        g.rotate(i + (calm ? 0 : b * 1.5));
        g.fillStyle = ["#fff", light, "#ffe08a", s.color][i % 4];
        g.fillRect(-u * 0.011, -u * 0.006, u * 0.022, u * 0.012);
        g.restore();
      }
      crowd();
    }
  }
  // A soft light on every cut, never more than one in a second.
  const since = b - cut[0];
  if (!calm && since < 0.6) {
    g.globalAlpha = 0.42 * (1 - since / 0.6) ** 2;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, W, H);
  }
  g.restore();
}
// [from this beat, for so many, what]
const SHOTS: [number, number, string][] = [
  [0, 4, "dark"],
  [4, 4, "full"],
  [8, 2, "eyes"],
  [10, 2, "face"],
  [12, 4, "three"],
  [16, 4, "name"],
  [20, 2, "tilt"],
  [22, 5, "cards"],
  [27, 5, "last"],
];
