import { ASTANA, kmBetween } from "./station";

// Real earthquakes of 4.5 and more, from the U.S. Geological Survey, read by a very
// serious newsroom. The jokes are only about the newsroom, and there are none at all
// when an earthquake is strong or may have hurt people.
export interface Quake {
  id: string;
  mag: number;
  place: string; // "29 km W of Fry, Greece"
  at: number;
  lat: number;
  lon: number;
  deep: number; // km
  link: string;
  grave: boolean; // no jokes
}
export interface Quakes {
  made: number;
  day: Quake[]; // the last 24 hours, new ones first
  week: number; // how many in 7 days
  strongest: Quake | null; // of the week
  near: Quake[]; // not far from Kazakhstan, in the last 7 days
}
const ALMATY = { lat: 43.24, lon: 76.89 };
const DAY = 864e5;

/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
export function readQuakes(answer: any): Quakes {
  const made = Number(answer?.metadata?.generated);
  if (!Array.isArray(answer?.features) || !Number.isFinite(made)) throw new Error("not a list of earthquakes");
  const all: Quake[] = [];
  for (const f of answer.features) {
    const p = f?.properties ?? {};
    const [lon, lat, deep] = f?.geometry?.coordinates ?? [];
    if (p.type !== "earthquake" || ![p.mag, p.time, lon, lat].every(Number.isFinite) || typeof p.place !== "string") continue;
    const mag = Math.round(p.mag * 10) / 10;
    // "alert" is USGS's own guess of how bad it is for people. It comes about half an hour later.
    const calm = mag < 5.5 ? p.alert === null || p.alert === undefined || p.alert === "green" : mag < 6.5 && p.alert === "green";
    all.push({
      id: String(f.id),
      mag,
      place: p.place,
      at: p.time,
      lat,
      lon,
      deep: Math.max(0, Math.round(Number(deep) || 0)),
      link: /^https:\/\/earthquake\.usgs\.gov\//.test(p.url) ? p.url : "https://earthquake.usgs.gov/",
      grave: !calm || !!p.tsunami || (Number(p.felt) || 0) > 500,
    });
  }
  all.sort((a, b) => b.at - a.at);
  const close = (q: Quake) => /Kazakhstan/.test(q.place) || kmBetween(q.lat, q.lon, ALMATY.lat, ALMATY.lon) < 700 || kmBetween(q.lat, q.lon, ASTANA.lat, ASTANA.lon) < 700;
  return {
    made,
    day: all.filter((q) => made - q.at < DAY).slice(0, 60),
    week: all.length,
    strongest: all.reduce<Quake | null>((a, q) => (!a || q.mag > a.mag ? q : a), null),
    near: all.filter(close).slice(0, 8),
  };
}

// The one to talk about first: a serious one, then the strongest.
export const topStory = (day: Quake[]): Quake | null => [...day].sort((a, b) => Number(b.grave) - Number(a.grave) || b.mag - a.mag || b.at - a.at)[0] ?? null;

const SIDES: Record<string, string> = { N: "north", S: "south", E: "east", W: "west" };
const wayWords = (w: string) => (w.length === 3 ? `${SIDES[w[0]]}-${SIDES[w[1]]}${SIDES[w[2]]}` : [...w].map((c) => SIDES[c]).join(""));
// "29 km W of Fry, Greece" turns into "29 km west of Fry, Greece".
export const placeWords = (place: string) => place.replace(/^(\d+) km ([NSEW]{1,3}) of /, (_, km, w) => `${km} km ${wayWords(w)} of `);
export const headline = (q: Quake) => `Magnitude ${q.mag.toFixed(1)}, ${placeWords(q.place)}`;

export function ago(at: number, now: number): string {
  const m = Math.max(0, Math.round((now - at) / 60_000));
  if (m < 2) return "just now";
  if (m < 60) return `${m} minutes ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} ${h === 1 ? "hour" : "hours"} ago` : `${Math.round(h / 24)} ${Math.round(h / 24) === 1 ? "day" : "days"} ago`;
}

// {0} to {5} are the names: dark hair, sunny, violet, pink, orange and the bunny.
type Say = [by: number, text: string];
const OPEN: Say[] = [
  [0, "Good evening. It might be morning. The clock in this studio is a drawing."],
  [0, "This is the Earthquake desk. We have one desk and it is moving."],
  [1, "Hello and welcome! I was told not to smile during the news."],
  [0, "Tonight’s news is brought to you by a very stable table."],
  [3, "Welcome back! I ironed my shirt for this. Only the front."],
  [0, "We interrupt your day with something the planet did."],
];
const SMALL: Say[] = [
  [4, "My tea moved. I’m not saying it’s connected. I’m saying it moved."],
  [2, "I felt it. I didn’t, but emotionally I did."],
  [5, "it was not me. i was in the carrot room. ask anyone"],
  [3, "We asked the Earth for a comment. It said nothing, very deeply."],
  [1, "Our expert says this happens every day. Our expert is a globe."],
  [4, "I hid under the desk for safety. It’s nice here. I’m staying for the weather."],
  [2, "Breaking news. Well, not breaking. Slightly wobbling."],
  [5, "i put my ear on the floor. the floor is cold. back to the studio"],
  [0, "{4}, please stop shaking the camera. We need people to trust us."],
  [3, "A plant in our studio fell over. That was {4}, unrelated."],
  [1, "Somewhere a seismograph finally got to do its job. Proud of it!"],
  [2, "The planet stretched. I do it every morning and nobody writes about me."],
  [5, "i have drawn a map. it shows where i am. that’s all it shows"],
  [4, "I would like to report that my jelly is still moving."],
];
const DEEP: Say[] = [
  [3, "That one is {deep} km down. Nobody at this desk owns a shovel that long."],
  [5, "{deep} km deep. i have dug holes. respect"],
  [0, "It happened {deep} km under the ground. Our reporter has refused to go."],
];
const SEA: Say[] = [
  [1, "It’s out at sea. We asked a fish, and it swam away. No comment."],
  [5, "that’s in the ocean. i don’t do ocean"],
  [4, "Our boat reporter is on a chair with an umbrella. Same thing."],
];
const CLOSE: Say[] = [
  [0, "That was the news. Stay calm, drink water."],
  [2, "And now the weather. Just kidding, look up."],
  [5, "end of news. who took my pencil"],
  [1, "Thank you for watching! Was I serious enough?"],
  [3, "Good night from all of us. {4} is still under the desk."],
];
const GRAVE: Say[] = [
  [0, "This is a serious one, so no jokes here. The official page has what’s known so far."],
  [1, "People there may be having a very hard day. We’re thinking of them."],
];
const seaPlace = (place: string) => /\b(Ridge|Rise|Sea|Ocean|Fracture Zone|Trench|Islands? region)\b/i.test(place);
const pick = <T,>(list: T[], n: number) => list[((n % list.length) + list.length) % list.length];
// Always the same words for the same earthquake.
export function newsroom(q: Quake, names: (n: number) => string): { by: number; text: string }[] {
  const n = [...q.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100_003, 7);
  const lines = q.grave ? GRAVE : [pick(OPEN, n), q.deep >= 150 ? pick(DEEP, n >> 2) : seaPlace(q.place) && n % 3 ? pick(SEA, n >> 2) : pick(SMALL, n >> 1), pick(CLOSE, n >> 3)];
  return lines.map(([by, text]) => ({ by, text: text.replace(/\{(\d)\}/g, (_, i) => names(Number(i))).replace("{deep}", String(q.deep)) }));
}
export const teaser = (q: Quake, names: (n: number) => string) => newsroom(q, names)[q.grave ? 0 : 1];
