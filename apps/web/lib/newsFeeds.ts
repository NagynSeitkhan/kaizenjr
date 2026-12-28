import { createHash } from "node:crypto";
import { feedsOf, readFeed, together, type Answer } from "./news";
import { ask, kept } from "./outside";

// The headlines of some topics, only for the server. Every feed is asked at most once
// in 45 minutes, no matter how often you look.
const KEEP = 45 * 60;
export async function getNews(topics: string[]): Promise<Answer> {
  const lists = await Promise.all(
    topics.map(async (topic) => {
      // The name ends up in the logs when it fails, and your own words shouldn't.
      const name = topic.startsWith("q:") ? `news-${createHash("sha256").update(topic).digest("hex").slice(0, 12)}` : `news-${topic}`;
      const feeds = await Promise.all(feedsOf(topic).map((f, i) => kept(`${name}-${i}`, KEEP, async () => ({ at: Date.now(), list: readFeed(await ask(f.url).then((r) => r.text()), f, Date.now()).slice(0, 40) }))));
      const good = feeds.filter((f) => f !== null);
      return [topic, good.length ? { at: Math.min(...good.map((f) => f.at)), list: together(good.map((f) => f.list)) } : null] as const;
    })
  );
  return Object.fromEntries(lists);
}
