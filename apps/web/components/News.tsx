"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { follow, LONG, mixed, MOST, nameOfTopic, NEWS, readNews, realTopic, TOPICS, wordsOf, type Answer, type NewsSave, type Story } from "@/lib/news";
import { ago } from "@/lib/quakes";
import { useSave, type Saved } from "@/lib/useSave";

// The headlines of your topics. This device remembers them for a while and only asks
// for the topics that are missing or old.
const KEPT = "dash-news";
const OLD = 45 * 60_000;
function useNews(topics: string[]) {
  const [got, setGot] = useState<Answer>({});
  const [asking, setAsking] = useState(true);
  const [now, setNow] = useState(0);
  const latest = useRef<Answer>({});
  const tried = useRef<Record<string, number>>({}); // the ones that failed wait a bit
  const waiting = useRef(0); // questions without an answer yet
  const key = topics.join("\n");
  useEffect(() => {
    const list = key ? key.split("\n") : [];
    if (!Object.keys(latest.current).length)
      try {
        latest.current = JSON.parse(localStorage.getItem(KEPT) ?? "{}") ?? {};
      } catch {}
    const look = async () => {
      if (document.hidden) return;
      const time = Date.now();
      setNow(time);
      setGot({ ...latest.current });
      const need = list.filter((t) => !(time - (latest.current[t]?.at ?? 0) < OLD) && time - (tried.current[t] ?? 0) > 5 * 60_000);
      if (!need.length) return setAsking(waiting.current > 0);
      waiting.current++;
      setAsking(true);
      for (const t of need) tried.current[t] = time;
      try {
        const r = await fetch("/api/news", { method: "POST", redirect: "manual", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topics: need }) });
        const answer: Answer = r.ok ? await r.json() : {};
        for (const t of need) if (answer[t]) latest.current[t] = answer[t];
        for (const t of Object.keys(latest.current)) if (!(time - (latest.current[t]?.at ?? 0) < 864e5)) delete latest.current[t];
        localStorage.setItem(KEPT, JSON.stringify(latest.current));
      } catch {}
      // Also when you changed the topics in the meantime.
      setGot({ ...latest.current });
      setAsking(--waiting.current > 0);
    };
    void look();
    const timer = setInterval(look, 5 * 60_000);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [key]);
  return { got, asking, now };
}

const Headline = ({ story, now, topic }: { story: Story; now: number; topic?: string }) => (
  <li>
    <a href={story.link} target="_blank" rel="noopener noreferrer">
      {story.title}
    </a>
    <span className="sub">
      {story.from}, {ago(story.at, now)}
      {topic && <i>{nameOfTopic(topic)}</i>}
    </span>
  </li>
);

export function NewsToday({ first }: { first: Saved<NewsSave> }) {
  const cold = useCold();
  const { brutal } = useDash();
  const { value } = useSave(NEWS, readNews, first);
  const { got, asking, now } = useNews(value.topics);
  const [picked, pick] = useState("");
  const topic = value.topics.includes(picked) ? picked : "";
  const list = topic ? (got[topic]?.list ?? []).slice(0, 5).map((story) => ({ topic, story })) : mixed(value.topics, got, 5);
  return (
    <section className="panel news-today" aria-labelledby="newsH">
      <div className="panel-head">
        <h2 id="newsH">{cold("News")}</h2>
        <Link href="/news">Pick topics</Link>
      </div>
      <div className="panel-body">
        {value.topics.length > 1 && (
          <div className="topics" role="group" aria-label="Topic">
            {["", ...value.topics].map((t) => (
              <button key={t} aria-pressed={t === topic} onClick={() => pick(t)}>
                {t ? nameOfTopic(t) : "All"}
              </button>
            ))}
          </div>
        )}
        {!value.topics.length ? (
          <p>
            No topics yet. <Link href="/news">Pick some</Link>
          </p>
        ) : list.length ? (
          <>
            <ul className="headlines">
              {list.map((x) => (
                <Headline key={x.story.link} story={x.story} now={now} topic={topic ? undefined : x.topic} />
              ))}
            </ul>
            {!brutal && <p className="sub">That’s it, no endless scrolling. Bun checked.</p>}
          </>
        ) : (
          <p className="sub">{asking ? "Getting the papers…" : topic && got[topic] ? "Nothing new here this week." : "The news didn’t load. It’ll try again in a few minutes."}</p>
        )}
      </div>
    </section>
  );
}

const IDEAS = ["NewJeans", "IELTS", "Quality control"];
export function NewsPage({ first }: { first: Saved<NewsSave> }) {
  const { value, change, problem } = useSave(NEWS, readNews, first);
  const { got, asking, now } = useNews(value.topics);
  const [words, setWords] = useState("");
  const [note, setNote] = useState("");
  const full = value.topics.length >= MOST;
  const own = value.topics.filter((t) => !Object.hasOwn(TOPICS, t));
  const add = (text: string) => {
    const topic = realTopic(`q:${wordsOf(text)}`);
    if (!topic) return setNote("Type a word first.");
    if (value.topics.some((t) => t.toLowerCase() === topic.toLowerCase())) return setNote("You already follow that.");
    if (full) return setNote(`${MOST} topics is the most. Take one away first.`);
    void change(follow(topic, true));
    setNote(`${nameOfTopic(topic)} added.`);
    setWords("");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    add(words);
  };
  return (
    <>
      <section className="panel" aria-labelledby="topicsH">
        <h2 id="topicsH">Your topics</h2>
        {problem && (
          <p className="problem" role="alert">
            That didn’t save. Check your internet and try again.
          </p>
        )}
        <div className="topics" role="group" aria-label="Topics to follow">
          {Object.keys(TOPICS).map((t) => {
            const on = value.topics.includes(t);
            return (
              <button key={t} aria-pressed={on} disabled={full && !on} onClick={() => void change(follow(t, !on))}>
                {nameOfTopic(t)}
              </button>
            );
          })}
        </div>
        <h3>Your own words</h3>
        <form className="own-topic" onSubmit={submit}>
          <input className="field" aria-label="A name, a team, anything" placeholder="A name, a team, anything" value={words} maxLength={LONG} onChange={(e) => setWords(e.target.value)} />
          <button className="btn">Follow</button>
        </form>
        <p className="sub" aria-live="polite">
          {note || "English, Russian or Kazakh. It looks through Google News, the last 7 days."}
        </p>
        <div className="topics" role="group" aria-label="Your own topics">
          {own.map((t) => (
            <button key={t} aria-pressed onClick={() => void change(follow(t, false))} aria-label={`Stop following ${nameOfTopic(t)}`}>
              {nameOfTopic(t)}
              <svg viewBox="0 0 10 10" aria-hidden="true">
                <path d="M2 2L8 8M8 2L2 8" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
          ))}
          {!full &&
            IDEAS.filter((i) => !own.some((t) => t.toLowerCase() === `q:${i}`.toLowerCase())).slice(0, 3).map((i) => (
              <button key={i} onClick={() => add(i)}>
                Add {i}
              </button>
            ))}
        </div>
      </section>
      <div className="newsstand">
        {value.topics.map((t, n) => {
          const list = got[t]?.list ?? [];
          return (
            <section key={t} className="panel" aria-labelledby={`paper-${n}`}>
              <h2 id={`paper-${n}`}>{nameOfTopic(t)}</h2>
              {list.length ? (
                <ul className="headlines">
                  {list.map((s) => (
                    <Headline key={s.link} story={s} now={now} />
                  ))}
                </ul>
              ) : (
                <p className="sub">{asking ? "Getting the papers…" : got[t] ? "Nothing new here this week." : "This one didn’t load. It’ll try again in a few minutes."}</p>
              )}
            </section>
          );
        })}
      </div>
      <p className="aside">Headlines come from the news sites and open there. They’re checked about once an hour.</p>
    </>
  );
}
