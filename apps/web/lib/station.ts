// When the space station flies over Astana, and when you can really see it. The numbers
// come from lib/orbit.ts on the server. This part has no library, so the browser can use it.
export const COCO = 3; // she's the one who waves

export type Point = [seconds: number, az: number, el: number, lit: 0 | 1]; // since the start of the pass
export interface Seen {
  from: number;
  to: number;
  start: number; // the direction it comes from, in degrees
  end: number;
  high: number; // the most degrees above the horizon while you can see it
}
export interface Pass {
  start: number;
  end: number;
  high: number;
  points: Point[];
  seen: Seen | null; // null in daylight, and when it's in the Earth's shadow
  clouds: number | null; // percent, from the forecast
}
export interface Space {
  passes: Pass[];
  track: [ms: number, lat: number, lon: number][]; // over the Earth, for the map
  evening: number | null; // the first good one after dinner, when that's still some days away
}

const WAYS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
export const wayOf = (az: number) => WAYS[Math.round((((az % 360) + 360) % 360) / 45) % 8];

// Where it is in one moment of a pass.
export function placeAt(p: Pass, now: number): { az: number; el: number; lit: boolean } | null {
  const s = (now - p.start) / 1000;
  const n = p.points.findIndex(([at]) => at >= s);
  if (now < p.start || n < 0) return null;
  const b = p.points[n];
  const a = p.points[Math.max(0, n - 1)];
  const k = b[0] === a[0] ? 0 : (s - a[0]) / (b[0] - a[0]);
  const turn = ((b[1] - a[1] + 540) % 360) - 180; // the short way around north
  return { az: (a[1] + turn * k + 360) % 360, el: a[2] + (b[2] - a[2]) * k, lit: !!(k < 0.5 ? a[3] : b[3]) };
}
// In the header you look south, like the sun there does: east is on the left. So the
// station, which always comes from the west, flies from right to left. In percent.
export function inSky(az: number, el: number): { x: number; y: number } {
  const r = Math.PI / 180;
  return { x: 50 - 47 * Math.cos(el * r) * Math.sin(az * r), y: 66 - 56 * Math.sin(el * r) };
}

export function overEarth(track: Space["track"], now: number): { lat: number; lon: number } | null {
  const n = track.findIndex(([at]) => at >= now);
  if (n < 1) return null;
  const [a, b] = [track[n - 1], track[n]];
  const k = (now - a[0]) / (b[0] - a[0]);
  const turn = ((b[2] - a[2] + 540) % 360) - 180;
  return { lat: a[1] + (b[1] - a[1]) * k, lon: ((a[2] + turn * k + 540) % 360) - 180 };
}
export function kmBetween(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const r = Math.PI / 180;
  const h = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLon - aLon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const ASTANA = { lat: 51.13, lon: 71.43 };

export const nextSeen = (s: Space | null, now: number) => s?.passes.find((p) => p.seen && p.seen.to > now) ?? null;
export const flyingNow = (s: Space | null, now: number) => s?.passes.find((p) => p.start <= now && p.end > now) ?? null;
export const SOON = 20 * 60_000; // they start talking about it this long before

export const cloudWords = (c: number | null) => (c === null ? "" : c < 35 ? "The sky should be clear." : c < 75 ? "Some clouds, so you need a bit of luck." : "Clouds will probably hide it.");
export const minutesOf = (s: Seen) => Math.max(1, Math.round((s.to - s.from) / 60_000));
// How high, without degrees. A fist on a straight arm is about 10.
export const highWords = (el: number) => (el >= 65 ? "almost over your head" : el >= 35 ? "about halfway up" : "low, above the houses");

// What they say in the header. Nothing most of the time.
export function stationLine(s: Space | null, now: number, clock: (ms: number) => string): string | null {
  const over = flyingNow(s, now);
  if (over) {
    const seen = over.seen;
    if (seen && now >= seen.from - 30_000 && now <= seen.to) return (over.clouds ?? 0) >= 75 ? "The space station is over us, behind the clouds. Wave anyway!" : `Look ${wayOf(placeAt(over, Math.max(now, seen.from))?.az ?? seen.start)}! That bright dot is the space station!`;
    return "The space station is flying over us right now. Wave!";
  }
  const next = nextSeen(s, now);
  if (next?.seen && next.seen.from > now && next.seen.from - now < SOON && (next.clouds ?? 0) < 75) return `Space station at ${clock(next.seen.from)}. Go to the window and look ${wayOf(next.seen.start)}!`;
  return null;
}

// A flight you can start yourself, to see what it looks like. 40 seconds from west to east.
export function practice(now: number): Pass {
  const points: Point[] = Array.from({ length: 21 }, (_, i) => [i * 2, 268 - i * 8.8, 8 + 58 * Math.sin((i / 20) * Math.PI), 1]);
  return { start: now, end: now + 40_000, high: 66, points, seen: null, clouds: null };
}

// Opens Google Calendar with everything filled in. You still press Save there.
export function calendarLink(p: Pass, clock: (ms: number) => string): string {
  const seen = p.seen!;
  const at = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, "");
  const words = `Look ${wayOf(seen.start)}. It’s the bright dot that moves and doesn’t blink. You can see it from ${clock(seen.from)} to ${clock(seen.to)}.`;
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: "Space station over Astana", dates: `${at(seen.from)}/${at(seen.to)}`, details: words })}`;
}
