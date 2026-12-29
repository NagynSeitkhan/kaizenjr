"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Cover, useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, memberOf, useMembers } from "@/components/Face";
import { HOME, money, readLine } from "@/lib/amounts";
import { kindFor } from "@/lib/spending";
import { toast } from "@/lib/stage";
import { useSave, type Saved } from "@/lib/useSave";
import { added, addWant, answered, decide, decided, dropWant, newWant, nightsLeft, NIGHTS, notSpent, oneMoreWeek, question, ready, readWants, setWant, waiting, WANTS, type Want, type Wants } from "@/lib/wants";

// The black and white look has no Bun in it.
function useBun() {
  const { brutal } = useDash();
  return (text: string) => (brutal ? "Saved." : `Bun says: ${text}`);
}
type Change = (edit: (s: Wants) => Wants) => Promise<boolean>;
const date = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });
const Problem = () => (
  <p className="problem" role="alert">
    That didn’t save. Check your internet and try again.
  </p>
);

// Bun asks about one that slept for a week.
function Question({ w, change }: { w: Want; change: Change }) {
  const { day } = useDash();
  const bun = memberOf(useMembers(), 5);
  const { brutal } = useDash();
  const says = useBun();
  const say = (is: "bought" | "skipped") => {
    void change(decide(w.id, is, day));
    toast(says(answered(w, is)), () => void change(setWant(w)));
  };
  return (
    <div className="want-asks">
      <p className="want-name">
        <b>{w.name}</b> {money(w.price)}
      </p>
      {!brutal && <Asks who={bun?.who}>{question(w, kindFor(w.name, []))}</Asks>}
      <div className="row">
        <button className="btn" onClick={() => say("bought")}>
          I still want it
        </button>
        <button className="btn plain" onClick={() => say("skipped")}>
          Not anymore
        </button>
        <button
          className="link"
          onClick={() => {
            void change(oneMoreWeek(w.id, day));
            toast("One more week, then.", () => void change(setWant(w)));
          }}
        >
          One more week
        </button>
      </div>
    </div>
  );
}

// On the front page only when Bun has a question.
export function WantsToday({ first }: { first: Saved<Wants> }) {
  const cold = useCold();
  const { day } = useDash();
  const { value, change, problem } = useSave(WANTS, readWants, first);
  const w = ready(value, day)[0];
  if (!w) return null;
  return (
    <section className="panel" aria-labelledby="wantsH">
      <div className="panel-head">
        <h2 id="wantsH">{cold("Do you still want it?")}</h2>
        <Link href="/wants">See the list</Link>
      </div>
      <div className="panel-body">
        {problem && <Problem />}
        <Cover line what="Show it">
          <Question key={w.id} w={w} change={change} />
        </Cover>
      </div>
    </section>
  );
}

export function WantsPage({ first }: { first: Saved<Wants> }) {
  const { value, change, problem } = useSave(WANTS, readWants, first);
  const { day, brutal } = useDash();
  const says = useBun();
  const asks = ready(value, day);
  const asleep = waiting(value).filter((w) => w.until > day);
  const done = decided(value);
  const free = notSpent(value);
  const skipped = done.filter((w) => w.is === "skipped").length;
  const early = (w: Want, is: "bought" | "skipped") => {
    void change(decide(w.id, is, day));
    toast(says(is === "bought" ? "you woke it up!! ok. enjoy" : answered(w, is)), () => void change(setWant(w)));
  };
  return (
    <>
      {problem && <Problem />}
      {asks.length > 0 && (
        <section className="panel" aria-labelledby="asksH">
          <h2 id="asksH">Do you still want it?</h2>
          {asks.map((w) => (
            <Question key={w.id} w={w} change={change} />
          ))}
        </section>
      )}
      <Add change={change} />
      <section className="panel" aria-labelledby="asleepH">
        <h2 id="asleepH">Sleeping</h2>
        {!asleep.length ? (
          <p className="sub">Nothing is sleeping right now.</p>
        ) : (
          <ul className="wants">
            {asleep.map((w) => {
              const left = nightsLeft(w, day);
              return (
                <li key={w.id}>
                  <p>
                    <b>{w.name}</b>
                    <span className="sub">
                      {left === 1 ? "One more night" : `${left} more nights`}, until {date(w.until)}
                    </span>
                  </p>
                  <span className="want-price">
                    {money(w.price)}
                    {w.was && <small>{w.was}</small>}
                  </span>
                  <span className="want-links">
                    <button className="link" onClick={() => early(w, "bought")} aria-label={`I bought ${w.name}`}>
                      I bought it
                    </button>
                    <button className="link" onClick={() => early(w, "skipped")} aria-label={`I don’t want ${w.name} anymore`}>
                      Don’t want it
                    </button>
                    <button
                      className="link"
                      onClick={() => {
                        void change(dropWant(w.id));
                        toast(`${w.name} removed.`, () => void change(addWant(w)));
                      }}
                      aria-label={`Remove ${w.name}`}
                    >
                      Remove
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {done.length > 0 && (
        <section className="panel" aria-labelledby="freeH">
          <h2 id="freeH">Money you didn’t spend</h2>
          <p className="big-sum">{money(free)}</p>
          <p>{skipped ? `${skipped === 1 ? "One thing" : `${skipped} things`} you didn’t want after all.` : "So far you still wanted everything. Good taste."}</p>
          <ul className="wants">
            {done.slice(0, 30).map((w) => (
              <li key={w.id}>
                <p>
                  <b>{w.name}</b>
                  <span className="sub">
                    {w.is === "bought" ? "Bought" : "Let go"} on {date(w.on!)}
                  </span>
                </p>
                <span className="want-price">{money(w.price)}</span>
                <span className="want-links">
                  <button className="link" onClick={() => void change(setWant({ ...w, is: undefined, on: undefined }))} aria-label={`Ask me again about ${w.name}`}>
                    Ask me again
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="aside">
        {brutal ? "The question comes" : "Bun asks"} after {NIGHTS} nights, and then it’s your call. When you buy something, it isn’t added to <Link href="/money">Money</Link> from here, because your bank’s message does that. This list isn’t in the weekly backup on Telegram, only in the file you download in Settings.
      </p>
    </>
  );
}

function Add({ change }: { change: Change }) {
  const { day } = useDash();
  const says = useBun();
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const line = readLine(text);
    if (!line?.name) return setWrong("Write what it is and how much, like: hoodie 25000");
    let price = line.amount;
    if (line.cur !== HOME) {
      // Another money becomes tenge with today's rate.
      setBusy(true);
      const one: number | undefined = await fetch(`/api/rates?days=${day}`, { redirect: "manual" })
        .then((r) => (r.ok ? (r.json() as Promise<Record<string, Record<string, number>>>) : {}) as Record<string, Record<string, number>>)
        .then((x) => x[day]?.[line.cur])
        .catch(() => undefined);
      setBusy(false);
      if (!one || one <= 0) return setWrong("The bank didn’t tell me today’s rate. Write it in tenge, please.");
      price *= one;
    }
    const w = newWant(line.name, price, day, line.cur !== HOME ? money(line.amount, line.cur) : undefined);
    setText("");
    setWrong("");
    void change(addWant(w)).then((ok) => ok && toast(says(added(w))));
  };
  return (
    <section className="panel" aria-labelledby="wantH">
      <h2 id="wantH">What do you want?</h2>
      <form className="new-note-end wheel-form" onSubmit={(e) => void save(e)}>
        <input id="wantText" className="field" value={text} onChange={(e) => (setText(e.target.value), setWrong(""))} maxLength={120} placeholder="Hoodie 25000" aria-label="What it is and how much" aria-describedby={wrong ? "wantWrong" : undefined} />
        <button className="btn" disabled={!text.trim() || busy}>
          Sleep on it
        </button>
      </form>
      {wrong && (
        <p id="wantWrong" className="not-yet" role="alert">
          {wrong}
        </p>
      )}
    </section>
  );
}
