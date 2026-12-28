import { unstable_cache } from "next/cache";
import sharp from "sharp";
import { spaceFrom } from "./orbit";
import { readPhoto, type Photo } from "./photo";
import { readQuakes, type Quakes } from "./quakes";
import type { Space } from "./station";
import { POSTER } from "./room";

// Everything that comes from outside for Space and the Earthquake desk. All of it is
// kept for a while, so opening a page often doesn't ask anybody again, and none of it
// touches the database.
const TLE = "https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE";
const TLE_TOO = "https://api.wheretheiss.at/v1/satellites/25544/tles?format=text"; // when the first one says no
const CLOUDS = "https://api.open-meteo.com/v1/forecast?latitude=51.13&longitude=71.43&hourly=cloud_cover&forecast_days=5&timeformat=unixtime&timezone=UTC";
const PHOTO = "https://science.nasa.gov/wp-json/wp/v2/image-article?search=APOD&per_page=3&_fields=slug,link,title,content,date";
const QUAKES = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson";

const HOUR = 3600;
async function ask(url: string, revalidate: number) {
  const r = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw new Error(`${new URL(url).hostname} said ${r.status}`);
  return r;
}
// When somebody doesn't answer, wait a few minutes before asking again, so the page stays quick.
const failed = new Map<string, number>();
async function orNull<T>(name: string, get: () => Promise<T>): Promise<T | null> {
  if (Date.now() - (failed.get(name) ?? 0) < 5 * 60_000) return null;
  try {
    return await get();
  } catch (e) {
    failed.set(name, Date.now());
    console.error(`${name}: ${e instanceof Error ? e.message : "failed"}`);
    return null;
  }
}

const space = unstable_cache(
  async (): Promise<Space> => {
    const [tle, sky] = await Promise.all([
      ask(TLE, 12 * HOUR)
        .catch(() => ask(TLE_TOO, 12 * HOUR))
        .then((r) => r.text()),
      ask(CLOUDS, HOUR)
        .then((r) => r.json())
        .catch(() => null),
    ]);
    const s = spaceFrom(tle, Date.now());
    const hours: number[] = sky?.hourly?.time ?? [];
    for (const p of s.passes) {
      if (!p.seen) continue;
      const c = sky?.hourly?.cloud_cover?.[hours.indexOf(Math.round(p.seen.from / 3_600_000) * HOUR)];
      p.clouds = Number.isFinite(c) ? c : null;
    }
    return s;
  },
  ["space-1"],
  { revalidate: HOUR }
);
export const getSpace = () => orNull("space", space);

const photo = unstable_cache(
  async (): Promise<Photo> => {
    const p = readPhoto(await ask(PHOTO, HOUR).then((r) => r.json()));
    if (!p) throw new Error("no photo in the answer");
    if (p.image) p.poster = await tiny(p.image).catch(() => null);
    return p;
  },
  ["photo-1"],
  { revalidate: HOUR }
);
export const getPhoto = () => orNull("photo", photo);

// The photo as a poster for the pixel room: a few pixels, in at most 28 colors.
async function tiny(url: string): Promise<string> {
  const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(7000) });
  if (!r.ok || !/^image\//.test(r.headers.get("content-type") ?? "")) throw new Error("no image");
  const few = await sharp(Buffer.from(await r.arrayBuffer()), { limitInputPixels: 60_000_000 }).resize(POSTER.w, POSTER.h, { fit: "cover" }).flatten({ background: "#000" }).png({ palette: true, colours: 28, dither: 0 }).toBuffer();
  const { data, info } = await sharp(few).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  let cells = "";
  for (let i = 0; i < POSTER.w * POSTER.h; i++) cells += [0, 1, 2].map((k) => data[i * info.channels + Math.min(k, info.channels - 1)].toString(16).padStart(2, "0")).join("");
  return cells;
}

export const getQuakes = () => orNull("quakes", async (): Promise<Quakes> => readQuakes(await ask(QUAKES, 600).then((r) => r.json())));
