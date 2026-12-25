"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useSyncExternalStore, type MouseEvent } from "react";
import { useDash } from "@/components/Dash";
import { EssayPaper } from "@/components/EssayPaper";
import { EssayReader } from "@/components/EssayReader";
import { Scene } from "@/components/Scene";
import { countWords, desk, deskStatus, isEmpty, LIMIT, minutesUsed, NAME, newEssay, openDesk, wordsIn, type Essay, type Kind } from "@/lib/essays";
import type { WritingTask } from "@/lib/pet";

// Which essay is open is in the address, so the back button and a refresh work.
const address = (id: string | null) => (id ? `/essays?essay=${id}` : "/essays");
export function openEssay(id: string | null, instead = false) {
  window.history[instead ? "replaceState" : "pushState"](null, "", address(id));
  window.scrollTo(0, 0);
}
export const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });

export function DeskStatus() {
  const { text, login } = useSyncExternalStore(deskStatus.subscribe, deskStatus.get, deskStatus.server);
  return login ? (
    <a className="desk-status" href="/login">
      {text}
    </a>
  ) : (
    <span className="desk-status">{text}</span>
  );
}

export function EssayDesk({ today }: { today: WritingTask[] }) {
  const { ready, checked, list } = useSyncExternalStore(desk.subscribe, desk.get, desk.server);
  const open = useSearchParams().get("essay");
  useEffect(openDesk, []);

  const essay = open && list.find((e) => e.id === open);
  if (essay && !essay.done) return <EssayPaper key={essay.id} essay={essay} />;
  if (essay) return <EssayReader key={essay.id} essay={essay} others={list.filter((e) => e.done && e.id !== essay.id)} />;
  const looking = !ready || (!!open && !checked);
  return (
    <>
      <Scene title="Essay desk" sub={list.length ? summary(list) : "Write, watch the clock, get better."} />
      <main className="wrap">
        {looking ? (
          <p className="aside">Loading...</p>
        ) : (
          <>
            {open && <p className="aside">That essay isn’t here anymore.</p>}
            <Start today={today} list={list} />
            <Shelf list={list} />
            <p className="aside">
              <DeskStatus />
            </p>
          </>
        )}
      </main>
    </>
  );
}

function summary(list: Essay[]) {
  const done = list.filter((e) => e.done);
  const words = list.reduce((sum, e) => sum + wordsIn(e), 0).toLocaleString("en-US");
  return done.length ? `${done.length} ${done.length === 1 ? "essay" : "essays"}, ${words} words` : `${words} words so far`;
}

function Start({ today, list }: { today: WritingTask[]; list: Essay[] }) {
  const { day } = useDash();
  const start = (kind: Kind, topic?: string) => openEssay(newEssay(kind, day, topic));
  const planned = today.filter((t) => !t.done && !list.some((e) => e.day === day && e.kind === t.kind)); // already on the desk
  return (
    <div className="desk-start">
      {planned.map((t, i) => (
        <section className="panel" key={i} aria-labelledby={`plan${i}`}>
          <h2 id={`plan${i}`}>Today: {NAME[t.kind]}</h2>
          {t.topic && <p className="question">{t.topic}</p>}
          <button className="btn" onClick={() => start(t.kind, t.kind === "1" ? "" : t.topic)}>
            Open the paper
          </button>
        </section>
      ))}
      <section className="panel" aria-labelledby="freeH">
        <h2 id="freeH">{planned.length ? "Or write something else" : "Write one"}</h2>
        <div className="papers">
          {(["1", "2", "full"] as const).map((kind) => (
            <button key={kind} className="btn plain" onClick={() => start(kind)}>
              {NAME[kind]}, {LIMIT[kind] / 60} min
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function Shelf({ list }: { list: Essay[] }) {
  if (!list.length) return null;
  const newest = [...list].sort((a, b) => (a.id < b.id ? 1 : -1));
  const open = newest.filter((e) => !e.done);
  const done = newest.filter((e) => e.done);
  return (
    <>
      {open.length > 0 && (
        <section className="panel essays" aria-labelledby="openH">
          <h2 id="openH">Not finished</h2>
          <Rows list={open} />
        </section>
      )}
      {done.length > 0 && (
        <section className="panel essays" aria-labelledby="doneH">
          <h2 id="doneH">Your essays</h2>
          <Growth done={done} />
          <Rows list={done} />
        </section>
      )}
    </>
  );
}

// How far you got, in one sentence for each task you wrote at least twice.
function Growth({ done }: { done: Essay[] }) {
  const lines = (["1", "2"] as const).flatMap((task) => {
    const all = done.flatMap((e) => e.parts.filter((p) => p.id === task && p.text.trim()).map((p) => ({ e, words: countWords(p.text) })));
    if (all.length < 2) return [];
    const [newest, first] = [all[0], all[all.length - 1]];
    const band = first.e.band && newest.e.band && first.e.band !== newest.e.band ? `, and went from band ${first.e.band} to ${newest.e.band}` : "";
    return [`Your first Task ${task} had ${first.words} words. Your newest has ${newest.words}${band}.`];
  });
  return lines.map((l) => (
    <p className="sub" key={l}>
      {l}
    </p>
  ));
}

function Rows({ list }: { list: Essay[] }) {
  const go = (e: MouseEvent, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // a new tab still works
    e.preventDefault();
    openEssay(id);
  };
  return (
    <ul className="rows">
      {list.map((e) => (
        <li key={e.id}>
          <a href={address(e.id)} onClick={(click) => go(click, e.id)}>
            <b>{NAME[e.kind]}</b>
            <span className="topic">{e.parts.map((p) => p.topic).filter(Boolean).pop() || (isEmpty(e) ? "Nothing written yet" : e.parts.map((p) => p.text.trim()).find(Boolean))}</span>
            <span className="facts">
              {[dayName(e.day).split(", ")[1], `${wordsIn(e)} words`, e.done ? `${minutesUsed(e)} min` : "", e.band ? `band ${e.band}` : ""].filter(Boolean).join(", ")}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
