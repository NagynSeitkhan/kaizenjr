import type { Look } from "./look";

// Where the sun is over Astana, worked out from the time. No service needed.
const LAT = 51.13;
const LON = 71.43;
const RAD = Math.PI / 180;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);

export interface Sun {
  up: number; // degrees above the horizon
  across: number; // -1 in the morning, 0 at noon, 1 in the evening
  moon: number; // 0 is a new moon, 0.5 a full one
}
export const DARK = -4; // below this it's night on the pages, and the windows light up

// The short formula from the Astronomical Almanac, right to about a tenth of a degree.
export function sunAt(ms: number): Sun {
  const d = ms / 86_400_000 - 10957.5; // days since noon on 1 January 2000
  const g = 357.529 + 0.98560028 * d;
  const l = 280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.02 * sin(2 * g);
  const tilt = 23.439 - 0.00000036 * d;
  const right = Math.atan2(cos(tilt) * sin(l), cos(l)) / RAD;
  const high = Math.asin(sin(tilt) * sin(l)) / RAD;
  const turn = (((18.697374558 + 24.06570982441908 * d) * 15 + LON - right) % 360 + 540) % 360 - 180;
  const up = Math.asin(sin(LAT) * sin(high) + cos(LAT) * cos(high) * cos(turn)) / RAD;
  const month = 29.530588853;
  const age = ((ms - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000) % month;
  // Rounded, so the sky is only drawn again when you'd see a difference.
  return { up: Math.round(up * 2) / 2, across: Math.round(turn / 5) / 18, moon: Math.round((age / month) * 40) / 40 % 1 };
}

// Four colors from the top of the sky down to the houses, for some heights of the
// sun. Mornings are pink and evenings orange. Everything below DARK is dark enough
// for white words, and everything above it light enough for dark ones.
type Four = [string, string, string, string];
type Step = [number, Four, Four]; // height, morning, evening
const four = (s: string) => s.split(" ") as Four;
const step = (up: number, morning: string, evening = morning): Step => [up, four(morning), four(evening)];
const SKIES: Partial<Record<Look, Step[]>> = {
  pixel: [
    step(-14, "#150b3a #21125a #3a1f7d #57309a"),
    step(-7, "#1b1759 #2c2a80 #59409f #9a5aa0", "#1a1250 #351f7c #6a3592 #a84a86"),
    step(-4.5, "#22236f #39358f #6b4aa6 #b0629c", "#21185c #432686 #7d3c94 #bf5580"),
    step(-4, "#9db4f5 #c3b9f7 #f7b3d3 #ffc3a4", "#a895ec #dd96d3 #ff9a8c #ffb962"),
    step(0, "#a6c6ff #ccd0ff #ffc6db #ffdcb4", "#b0a8f5 #eca9da #ffb09a #ffd07a"),
    step(5, "#9ad2ff #c2e2ff #ffdbe8 #ffd9c0", "#9cc6ff #cfcaff #ffcfc6 #ffd993"),
    step(11, "#8fdcff #b9e8ff #ffd3ea #ffb3d9"),
  ],
  bunny: [
    step(-14, "#1c2960 #24346f #2f4286 #3b5099"),
    step(-7, "#24316f #35448f #5a599f #8a6aa6", "#24296c #3c3a88 #67498f #985a94"),
    step(-4.5, "#2b3a80 #40509b #6a64a6 #a373aa", "#2c3079 #4a4192 #7a5198 #ad6494"),
    step(-4, "#b4c4f7 #cbcaf8 #f3c6de #ffd8c4", "#bdb6f4 #e0b4e5 #fbbabd #ffcf9d"),
    step(0, "#c0d4ff #d8d8ff #ffd5e4 #ffe5d0", "#c5c2fb #ecc2ea #ffc8bc #ffddaa"),
    step(5, "#c8dcff #dae4ff #ffe4ee #fff0dd", "#c7d9ff #dedcff #ffdfdc #ffecc6"),
    step(11, "#c6daff #cfe0ff #dbe8ff #e9f1ff"),
  ],
  garden: [
    step(-14, "#182341 #1f2c4d #2a3a5c #3c4a68"),
    step(-7, "#1f2d50 #2f3f67 #55567f #835f80", "#202a4f #3b3a69 #684a77 #944f74"),
    step(-4.5, "#28385f #3e4e79 #696591 #a1718f", "#2a3260 #4b4478 #7d517f #ab5c75"),
    step(-4, "#aec6e8 #cfcfe6 #f3cbd0 #f9dabb", "#bab7e2 #e0b4cf #f8b5a3 #fbcb8b"),
    step(0, "#b5d4ee #d5dcee #f8d6d6 #fde3c4", "#c2c2e7 #ecc0d3 #fdc3a9 #fed795"),
    step(5, "#bcdff3 #d7e9f3 #fbe6df #fdeed2", "#bcd8f0 #dcdcec #fde0cf #fee9b8"),
    step(11, "#b7dff3 #bfe3f5 #cfebf7 #e2f3f8"),
  ],
  y2k: [
    step(-14, "#0c0f33 #171a55 #2f2a86 #5b3fb0"),
    step(-7, "#141a4f #2a2f84 #5a49b0 #9660b4", "#17164c #37247f #6c3a9c #a64c98"),
    step(-4.5, "#1d2668 #383d96 #6b54b4 #ab69ae", "#201c60 #472c8e #80449c #b95a92"),
    step(-4, "#a5c8f5 #c4ccfa #efc4ea #ffd2d8", "#adb0f6 #d8acec #ffabcf #ffc59c"),
    step(0, "#b0d8fa #cfdcff #f6d0ee #ffe0dc", "#b6bffa #e2b9ef #ffbcd4 #ffd8a8"),
    step(5, "#a9def5 #cde9fb #eedcf8 #ffe2ea", "#abd2fa #cfd5fc #fbd0ea #ffe3c0"),
    step(11, "#9fdcf2 #c5ecf8 #e6e4fb #f8d6f0"),
  ],
};

export function mix(a: string, b: string, k: number): string {
  const at = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
  return "#" + [1, 3, 5].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * k).toString(16).padStart(2, "0")).join("");
}
export function skyColors(look: Look, { up, across }: Pick<Sun, "up" | "across">): Four | null {
  const steps = SKIES[look];
  if (!steps) return null; // on a stage there's no sky
  const side = across < 0 ? 1 : 2;
  const next = steps.findIndex(([at]) => at >= up);
  if (next === 0) return steps[0][side];
  if (next < 0) return steps[steps.length - 1][side];
  const [low, high] = [steps[next - 1], steps[next]];
  // Dark and light never mix, so words are always easy to read.
  if (high[0] === DARK) return (up < DARK ? low : high)[side];
  const k = (up - low[0]) / (high[0] - low[0]);
  return low[side].map((c, i) => mix(c, high[side][i], k)) as Four;
}
export function skyCss(look: Look, sun: Pick<Sun, "up" | "across">): string | undefined {
  const c = skyColors(look, sun);
  if (!c) return undefined;
  return look === "pixel" ? `linear-gradient(${c[0]} 0 34%, ${c[1]} 34% 58%, ${c[2]} 58% 80%, ${c[3]} 80%)` : `linear-gradient(${c[0]}, ${c[1]} 40%, ${c[2]} 74%, ${c[3]})`;
}
