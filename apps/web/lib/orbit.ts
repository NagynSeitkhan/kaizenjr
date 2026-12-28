import { ecfToLookAngles, eciToEcf, eciToGeodetic, gstime, propagate, twoline2satrec } from "satellite.js";
import { ASTANA, type Pass, type Point, type Seen, type Space } from "./station";
import { sunAt } from "./sun";

// The space station's path, worked out from its latest orbit. Only for the server.
const RAD = Math.PI / 180;
const HERE = { latitude: ASTANA.lat * RAD, longitude: ASTANA.lon * RAD, height: 0.35 };
const LOW = 10; // degrees. Under this the houses are in the way
const HIGH = 15; // it has to get this high to be worth getting up for
const DARK = -5; // the sun has to be this low before you can see it
const EARTH = 6371;
type Orbit = ReturnType<typeof twoline2satrec>;

// The direction of the sun, seen from the middle of the Earth.
function sunWay(ms: number) {
  const d = ms / 86_400_000 - 10957.5;
  const g = (357.529 + 0.98560028 * d) * RAD;
  const l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = 23.439 * RAD;
  return { x: Math.cos(l), y: Math.cos(tilt) * Math.sin(l), z: Math.sin(tilt) * Math.sin(l) };
}
export function at(orbit: Orbit, ms: number) {
  const { position } = propagate(orbit, new Date(ms));
  if (!position || typeof position === "boolean") return null;
  const turn = gstime(new Date(ms));
  const { azimuth, elevation } = ecfToLookAngles(HERE, eciToEcf(position, turn));
  const s = sunWay(ms);
  const along = position.x * s.x + position.y * s.y + position.z * s.z;
  const away = Math.sqrt(position.x ** 2 + position.y ** 2 + position.z ** 2 - along ** 2);
  const ground = eciToGeodetic(position, turn);
  return { az: azimuth / RAD, el: elevation / RAD, lit: along > 0 || away > EARTH, lat: ground.latitude / RAD, lon: ground.longitude / RAD, km: ground.height };
}
const round = (n: number, k = 10) => Math.round(n * k) / k;

const STEP = 10_000;
function passAt(orbit: Orbit, near: number): Pass | null {
  let [start, end] = [near, near];
  const up = (ms: number) => (at(orbit, ms)?.el ?? -90) >= LOW;
  while (up(start - STEP)) start -= STEP;
  while (up(end + STEP)) end += STEP;
  const points: Point[] = [];
  const run: { ms: number; az: number; el: number }[] = [];
  let best: typeof run = [];
  for (let ms = start; ms <= end; ms += STEP) {
    const p = at(orbit, ms);
    if (!p) return null;
    points.push([(ms - start) / 1000, round(p.az), round(p.el), p.lit ? 1 : 0]);
    if (p.lit && sunAt(ms).up <= DARK) {
      run.push({ ms, az: p.az, el: p.el });
      if (run.length > best.length) best = [...run];
    } else run.length = 0;
  }
  const high = Math.max(...best.map((p) => p.el), 0);
  const [first, last] = [best[0], best[best.length - 1]];
  const seen: Seen | null = best.length >= 6 && high >= HIGH ? { from: first.ms, to: last.ms, start: round(first.az), end: round(last.az), high: Math.round(high) } : null;
  return { start, end, high: Math.round(Math.max(...points.map((p) => p[2]))), points, seen, clouds: null };
}

const hourOf = (ms: number) => new Date(ms + 5 * 3_600_000).getUTCHours(); // in Astana
// Weeks ahead the time can be minutes wrong, but the day is right.
function firstEvening(orbit: Orbit, from: number): number | null {
  for (let ms = from; ms < from + 40 * 86_400_000; ms += 60_000) {
    const hour = hourOf(ms);
    if (hour < 17 || hour > 22) {
      ms += 600_000;
      continue;
    }
    if ((at(orbit, ms)?.el ?? -90) < 30) continue;
    const p = passAt(orbit, ms);
    if (p?.seen && p.seen.high >= 30) return p.seen.from;
    ms += 600_000;
  }
  return null;
}

export function spaceFrom(tle: string, from: number, hours = 96): Space {
  const lines = tle.split(/\r?\n/).map((l) => l.trim());
  const [one, two] = [lines.find((l) => l.startsWith("1 ")), lines.find((l) => l.startsWith("2 "))];
  if (!one || !two) throw new Error("no orbit in the answer");
  const orbit = twoline2satrec(one, two);
  const passes: Pass[] = [];
  const begin = Math.floor(from / STEP) * STEP - 6 * 60_000; // also one that's on right now
  for (let ms = begin; ms < from + hours * 3_600_000; ms += 40_000) {
    if ((at(orbit, ms)?.el ?? -90) < LOW) continue;
    const p = passAt(orbit, ms);
    if (!p) break;
    if (p.end > from && p.high >= HIGH) passes.push(p);
    ms = p.end + 60_000;
  }
  const track: Space["track"] = [];
  for (let i = -46; i <= 420; i += 2) {
    const ms = Math.floor(from / 60_000 + i) * 60_000;
    const p = at(orbit, ms);
    if (p) track.push([ms, round(p.lat), round(p.lon)]);
  }
  const evening = firstEvening(orbit, from);
  return { passes, track, evening: evening && evening > from + hours * 3_600_000 ? evening : null };
}
