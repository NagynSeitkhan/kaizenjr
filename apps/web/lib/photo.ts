// NASA's Astronomy Picture of the Day, read from the answer of science.nasa.gov.
export interface Photo {
  day: string; // 2026-12-28
  title: string;
  link: string;
  image: string | null; // null when it's a video
  text: string; // NASA's own words
  credit: string;
  poster: string | null; // the colors for the pixel room, one after another
}
const MARKS: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", deg: "°" };
const plain = (html: string) =>
  html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x?[\da-f]+|\w+);/gi, (all, m: string) => (m[0] === "#" ? String.fromCodePoint(Math.min(0x10ffff, (/^#x/i.test(m) ? parseInt(m.slice(2), 16) : parseInt(m.slice(1), 10)) || 32)) : (MARKS[m] ?? all)))
    .replace(/\s+/g, " ")
    .trim();
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const LABEL = /\s*(?:Jigsaw (?:Challenge|Universe|Moon|Galaxy|Fun)|Astronomy Puzzle of the Day|Tomorrow(?:[’']s [A-Za-z]+)?:|(?:APOD Submissions )?Gallery:|Date:? (?=[A-Z][a-z]+ \d)|(?:Image |Video )?Credits?(?: (?:&|and) Copyright)?\s*:|Credit (?:&|and) Copyright|Authors (?:&|and) editors)/;
const nasa = (url: string) => /^https:\/\/([\w-]+\.)*nasa\.gov\//.test(url);

export function readPhoto(answer: unknown): Photo | null {
  for (const post of Array.isArray(answer) ? answer : []) {
    const [, y, m, d] = /^apod-(\d{4})-([a-z]+)-(\d{1,2})-/.exec(String(post?.slug)) ?? [];
    const month = MONTHS.indexOf(m) + 1;
    const html = String(post?.content?.rendered ?? "");
    const link = String(post?.link ?? "");
    if (!month || !html || !nasa(link)) continue;
    const all = plain(html.replace(/<(\/(p|div|td|th|tr|table|h\d|strong|b)|br\s*\/?)>/gi, " "));
    const from = all.indexOf("Explanation");
    if (from < 0) continue;
    const text = all
      .slice(from)
      .replace(/^Explanation\s*:?\s*/, "")
      .split(LABEL)[0]
      .replace(/ ([.,;:!?)])/g, "$1")
      .trim();
    if (text.length < 40) continue;
    const image = [...html.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/gi)].map((x) => plain(x[1])).find((u) => nasa(u) && /\/apod\//.test(u)) ?? null;
    const credit = /(?:Image )?Credit(?: (?:&|and) Copyright)?s?\s*:?\s+(.{2,140}?)\s*(?:;? ?Text\b|Authors|A service|Explanation|Copyright\b|$)/.exec(all.slice(all.lastIndexOf("Credit")))?.[1].replace(/\s*[-–—;,]$/, "") ?? "";
    return {
      day: `${y}-${String(month).padStart(2, "0")}-${d.padStart(2, "0")}`,
      title: plain(String(post?.title?.rendered ?? "")).replace(/^APOD:\s*\d{4}\s+\w+\s+\d+\s*[–—:-]\s*/, ""),
      link,
      image: image && sized(image, 1280),
      text: text.slice(0, 4000),
      credit,
      poster: null,
    };
  }
  return null;
}
function sized(url: string, w: number): string {
  const u = new URL(url);
  u.search = `?w=${w}`;
  return u.href;
}

// Bun explains the photo. Bun hasn't read the text, and has never been to space.
const TOPICS: [RegExp, string[]][] = [
  [/eclipse/, ["someone stood in front of the sun and won’t say who", "the moon was photobombing. it does this. no manners", "the sun took a break and forgot to tell anyone"]],
  [/aurora|northern light/, ["the sky left its lava lamp on overnight", "that’s the planet’s screensaver. someone should move the mouse", "green means go. nobody knows where"]],
  [/black hole/, ["this is where single socks go. i have asked for mine back", "a hole. in space. nobody has put a sign next to it", "very hungry. i feel a connection"]],
  [/meteor|geminid|perseid|fireball/, ["the sky is shedding. it’s seasonal. i do it too", "stars that missed their bus", "someone up there is throwing carrots. very fast ones"]],
  [/comet/, ["a snowball that is late for something", "a dirty snowball with great hair. i respect it", "it comes back every few thousand years, like my motivation"]],
  [/space station|astronaut|spacewalk/, ["people live there and there is no lettuce shop. brave", "a very expensive camping trip", "nobody up there knows where down is. same"]],
  [/rocket|launch|shuttle|booster/, ["this is what happens when you shake a soda", "someone was very late for a meeting", "a big candle. do not try to blow it out"]],
  [/mars\b|martian/, ["it’s red because it is embarrassed. leave it alone", "a desert with no snacks. two stars", "robots go there on holiday. they never come back. good hotel i guess"]],
  [/jupiter/, ["the big spot is where it was poked", "a very large marble. do not step on it", "it has almost a hundred moons and still wants more. relatable"]],
  [/saturn/, ["it married itself. beautiful ceremony", "a planet with a hat it can’t take off", "someone played hula hoop and got stuck"]],
  [/supernova|exploding star|remnant/, ["a star that opened its exam results", "this is why you don’t microwave a star", "it sneezed. bless it"]],
  [/nebula|star[- ]forming|dust cloud/, ["space dust. nobody has cleaned here for a million years", "cotton candy. i checked with my eyes", "somebody spilled boba and just left"]],
  [/\bmoon\b|lunar|moonlight/, ["it’s a big rice cake. there’s a rabbit on it. he is my uncle", "the moon is just the sun’s night shift", "it follows my car every night. i don’t even have a car"]],
  [/galax|andromeda|milky way/, ["milk. a lot of milk. nobody put the lid back", "this is what the drain of a bathtub looks like from inside", "a very big cinnamon roll. they won’t let me check"]],
  [/cluster|pleiades/, ["the stars are standing close because it’s cold", "a group photo and everybody blinked", "someone dropped the glitter. it’s never coming off"]],
  [/\bsun\b|solar/, ["a lamp. nobody has found the switch", "very hot. two out of ten, would not sit on it", "it’s staring at us. don’t stare back, that’s a real rule"]],
  [/earth\b|clouds?\b|mountain|observatory|telescope/, ["i can see my house. it’s the small one", "a very long camera. for very long selfies", "this is earth. i live there. it’s okay"]],
];
const ANY = ["i looked at this for one minute. it’s a potato", "space is mostly empty, like my fridge", "scientists say this is far away. have they tried walking", "this one is upside down. in space nobody can prove me wrong", "very pretty. i would eat it", "it’s a button. nobody should press it"];
const SAD = /\b(died|killed|lost their lives|in memory|memorial|tragedy|tragic|disaster)\b/i;
export function bunExplains(p: Pick<Photo, "day" | "title" | "text">): string | null {
  if (SAD.test(`${p.title} ${p.text}`)) return null; // not on those days
  const n = Math.round(Date.parse(`${p.day}T00:00:00Z`) / 864e5);
  const from = (words: string) => TOPICS.find(([r]) => r.test(words.toLowerCase()))?.[1];
  const list = from(p.title) ?? from(p.text.slice(0, 400)) ?? ANY;
  return list[((n % list.length) + list.length) % list.length];
}
