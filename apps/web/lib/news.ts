// The news: which topics you follow, and how to read what the news sites send. A topic is
// one from TOPICS, or your own words, saved as "q:NewJeans". Only the headline and the link.
export const NEWS = "news"; // its row in FunSave
export interface NewsSave {
  v: 1;
  topics: string[];
}
export interface Story {
  title: string;
  link: string;
  from: string; // who wrote it
  at: number;
}
export type Answer = Record<string, { at: number; list: Story[] } | null>; // null when nobody answered

interface Feed {
  url: string;
  from?: string; // Google News says it for every headline
  only?: RegExp; // the feed has more in it than this topic
  words?: string; // what was searched for
}
export const MOST = 10; // topics
export const LONG = 40; // letters in your own words
export const EACH = 8; // headlines in a topic
const search = (words: string, lang: "en" | "ru" | "kk" = "en"): Feed => ({
  words,
  url: `https://news.google.com/rss/search?q=${encodeURIComponent(`${words} when:7d`)}&${lang === "en" ? "hl=en-US&gl=US&ceid=US:en" : `hl=${lang}&gl=KZ&ceid=KZ:${lang}`}`,
});
export const TOPICS: Record<string, { name: string; feeds: Feed[] }> = {
  kpop: { name: "K-pop", feeds: [{ url: "https://www.soompi.com/feed", from: "Soompi" }, { url: "https://www.koreaboo.com/feed/", from: "Koreaboo" }] },
  ai: { name: "AI", feeds: [{ url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", from: "The Verge" }, { url: "https://www.technologyreview.com/topic/artificial-intelligence/feed", from: "MIT Technology Review" }, { url: "https://arstechnica.com/ai/feed/", from: "Ars Technica" }] },
  astana: { name: "Astana", feeds: [search("Astana")] },
  kz: { name: "Kazakhstan", feeds: [{ url: "https://astanatimes.com/feed/", from: "The Astana Times" }, search("Kazakhstan")] },
  "kz-ru": { name: "Казахстан", feeds: [{ url: "https://tengrinews.kz/news.rss", from: "Tengrinews", only: /tengrinews\.kz\/kazakhstan_news\// }] },
  "kz-kk": { name: "Қазақстан", feeds: [{ url: "https://kaz.tengrinews.kz/news.rss", from: "Tengrinews", only: /tengrinews\.kz\/kazakhstan_news\// }] },
  world: { name: "World", feeds: [{ url: "https://feeds.bbci.co.uk/news/world/rss.xml", from: "BBC" }] },
  tech: { name: "Tech", feeds: [{ url: "https://www.theverge.com/rss/tech/index.xml", from: "The Verge" }] },
  science: { name: "Science", feeds: [{ url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", from: "BBC" }, { url: "https://arstechnica.com/science/feed/", from: "Ars Technica" }] },
  football: { name: "Football", feeds: [{ url: "https://feeds.bbci.co.uk/sport/football/rss.xml", from: "BBC Sport" }] },
};
const FIRST = ["kpop", "ai", "astana", "kz"];

// Your own words, cleaned up. Empty when there's nothing to look for.
export function wordsOf(x: string): string {
  return x.replace(/[^\p{L}\p{M}\p{N} .,&'’+#-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, LONG).trim();
}
export function realTopic(x: unknown): string | null {
  if (typeof x !== "string") return null;
  if (Object.hasOwn(TOPICS, x)) return x;
  const words = x.startsWith("q:") ? wordsOf(x.slice(2)) : "";
  return /[\p{L}\p{N}]/u.test(words) ? `q:${words}` : null;
}
export const nameOfTopic = (t: string) => TOPICS[t]?.name ?? t.slice(2);
export function feedsOf(topic: string): Feed[] {
  if (Object.hasOwn(TOPICS, topic)) return TOPICS[topic].feeds;
  const words = topic.slice(2);
  return [search(words, /[әіңғүұқөһ]/i.test(words) ? "kk" : /[а-яё]/i.test(words) ? "ru" : "en")];
}
const once = (l: string[]) => l.filter((t, i) => l.findIndex((u) => u.toLowerCase() === t.toLowerCase()) === i);
export function readNews(x: unknown): NewsSave {
  const s = (x && typeof x === "object" ? x : {}) as Partial<NewsSave>;
  return { v: 1, topics: Array.isArray(s.topics) ? once(s.topics.map(realTopic).filter((t) => t !== null)).slice(0, MOST) : FIRST };
}
export const follow = (topic: string, on: boolean) => (s: NewsSave): NewsSave => ({ v: 1, topics: on ? once([...s.topics, topic]).slice(0, MOST) : s.topics.filter((t) => t !== topic) });

/* ---------- Reading a feed ---------- */
const MARKS: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”" };
const unmark = (s: string) =>
  s.replace(/&(#x?[\da-f]+|\w+);/gi, (all, m: string) => {
    if (m[0] !== "#") return MARKS[m] ?? all;
    const n = /^#x/i.test(m) ? parseInt(m.slice(2), 16) : parseInt(m.slice(1), 10);
    return n > 31 && n < 0x110000 ? String.fromCodePoint(n) : " ";
  });
// Some sites write &amp;quot; for a quote, so it's read twice.
const plain = (s: string) => unmark(unmark(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")).replace(/<\/?[a-z][^>]*>/gi, "")).replace(/\s+/g, " ").trim();
const inside = (xml: string, tag: string) => new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`).exec(xml)?.[1] ?? "";

export function readFeed(xml: string, feed: Feed, now: number): Story[] {
  const list: Story[] = [];
  for (const [, , part] of xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    const link = plain(inside(part, "link")) || unmark(/<link\b[^>]*\shref="([^"]+)"/.exec(part)?.[1] ?? "");
    const at = Date.parse(plain(inside(part, "pubDate") || inside(part, "published") || inside(part, "updated")));
    const from = feed.from ?? plain(inside(part, "source"));
    let title = plain(inside(part, "title"));
    if (!feed.from && from && title.endsWith(` - ${from}`)) title = title.slice(0, -from.length - 3).trim();
    if (!title || !/^https?:\/\/[^\s]+$/.test(link) || !Number.isFinite(at) || (feed.only && !feed.only.test(link))) continue;
    if (now - at > 14 * 864e5) continue;
    list.push({ title: title.slice(0, 240), link, from: from.slice(0, 60) || new URL(link).hostname.replace(/^www\./, ""), at: Math.min(at, now) });
  }
  // A search also finds articles that only mention it, so the ones with it in the headline win.
  const about = feed.words ? list.filter((s) => s.title.toLowerCase().includes(feed.words!.toLowerCase())) : [];
  return about.length >= 4 ? about : list;
}
// New ones first, but one site can't take every place when another has something too.
export function together(feeds: Story[][]): Story[] {
  const seen = new Set<string>();
  const key = (s: Story) => s.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const all = feeds
    .flatMap((l, n) => [...l].sort((a, b) => b.at - a.at).map((s, i) => ({ s, n, i })))
    .sort((a, b) => b.s.at - a.s.at)
    .filter(({ s }) => !seen.has(key(s)) && seen.add(key(s)));
  const others = feeds.filter((l) => l.length).length;
  const share = Math.ceil(EACH / Math.max(1, others));
  const taken = new Map<number, number>();
  const kept = all.filter(({ n }) => (taken.set(n, (taken.get(n) ?? 0) + 1), taken.get(n)! <= share));
  const rest = all.filter((x) => !kept.includes(x));
  return [...kept, ...rest]
    .slice(0, EACH)
    .map(({ s }) => s)
    .sort((a, b) => b.at - a.at);
}
// One from every topic, then a second one from every topic, and so on.
export function mixed(topics: string[], got: Answer, most: number): { topic: string; story: Story }[] {
  const out: { topic: string; story: Story }[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < EACH && out.length < most; i++)
    for (const topic of topics) {
      const story = got[topic]?.list[i];
      if (!story || seen.has(story.title) || out.length >= most) continue;
      seen.add(story.title);
      out.push({ topic, story });
    }
  return out;
}
