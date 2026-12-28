"use client";

import Link from "next/link";
import { Cover, useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, memberOf, useMembers } from "@/components/Face";
import { Sprite } from "@/components/Sprite";
import { asking, buried, decide, epitaph, plots, question, readShots, SHOTS, undecide, type Fate, type Plot, type Shots } from "@/lib/shots";
import { toast } from "@/lib/stage";
import { useSave, type Saved } from "@/lib/useSave";

const BUN = 5;
const date = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });
const many = (n: number) => `${n} screenshot${n === 1 ? "" : "s"}`;
const DONE: Record<Fate, string> = { keep: "Okay. Bun asks again in a month.", bury: "Buried. It was a nice ceremony.", seen: "You really looked. There’s a flower for that now." };

function useShots(first: Saved<Shots>) {
  const save = useSave(SHOTS, readShots, first);
  const { day } = useDash();
  const set = (p: Plot, is: Fate) => {
    void save.change(decide(p.week, is, day));
    toast(DONE[is], () => void save.change(p.is ? decide(p.week, p.is, day) : undecide(p.week)));
  };
  return { ...save, day, all: plots(save.value, day), set };
}
const Problem = () => (
  <p className="problem" role="alert">
    That didn’t save. Check your internet and try again.
  </p>
);

function Ask({ plot, set }: { plot: Plot; set: (p: Plot, is: Fate) => void }) {
  const { brutal } = useDash();
  const bun = memberOf(useMembers(), BUN);
  return (
    <>
      {brutal ? <p>{`${many(plot.n)} from the week of ${date(plot.week)}. ${plot.again ? "Reviewed?" : "Needed again?"}`}</p> : <Asks who={bun?.who}>{question(plot)}</Asks>}
      <div className="row">
        <button className="btn" onClick={() => set(plot, plot.again ? "seen" : "keep")}>
          {plot.again ? "Yes, I looked" : "Yes, I will"}
        </button>
        <button className="btn plain" onClick={() => set(plot, "bury")}>
          No, bury them
        </button>
      </div>
    </>
  );
}

// On the front page only while there's something to answer.
export function ShotsToday({ first }: { first: Saved<Shots> }) {
  const cold = useCold();
  const { all, set, problem } = useShots(first);
  const plot = asking(all);
  if (!plot) return null;
  return (
    <section className="panel" aria-labelledby="shotsH">
      <div className="panel-head">
        <h2 id="shotsH">{cold("Screenshot graveyard")}</h2>
        <Link href="/graveyard">{cold("Visit it")}</Link>
      </div>
      <div className="panel-body">
        {problem && <Problem />}
        <Cover line what="Show it">
          <Ask key={plot.week} plot={plot} set={set} />
        </Cover>
      </div>
    </section>
  );
}

const picture = (p: Plot) => (p.is === "seen" ? "flower" : p.is !== "bury" ? "shot" : p.n >= 40 ? "tomb" : p.n >= 15 ? "stone" : "pebble");
export function GraveyardPage({ first }: { first: Saved<Shots> }) {
  const { brutal } = useDash();
  const { value: s, day, all, set, problem } = useShots(first);
  const plot = asking(all);
  const dead = buried(all);
  if (!all.length)
    return (
      <section className="panel" aria-labelledby="noShotsH">
        <h2 id="noShotsH">Nobody lives here yet</h2>
        <p>Your iPhone can say when you take a screenshot. Only that it happened, never what’s on it.</p>
        <div className="row">
          <Link className="btn" href="/settings#phone">
            Set it up in Settings
          </Link>
        </div>
      </section>
    );
  return (
    <>
      {problem && <Problem />}
      {plot && (
        <section className="panel" aria-labelledby="askShotsH">
          <h2 id="askShotsH">{plot.again ? "You promised" : `The week of ${date(plot.week)}`}</h2>
          <Ask key={plot.week} plot={plot} set={set} />
        </section>
      )}
      <section className="panel" aria-labelledby="yardH">
        <h2 id="yardH">{dead ? `${many(dead)} rest here` : "The graveyard"}</h2>
        <p>
          {s.days[day] ? `${many(s.days[day])} today.` : "No screenshots today."} A new plot opens every Monday{brutal ? "." : ", and Bun brings the shovel."}
        </p>
        <ul className="yard">
          {all.map((p) => (
            <li key={p.week}>
              <span className="grave">
                <Sprite art={picture(p)} />
              </span>
              <b>{p.is === "bury" ? `Here lie ${many(p.n)}` : many(p.n)}</b>
              <span className="sub">
                {p.is === "bury" ? epitaph(p) : p.is === "seen" ? "You looked at them." : p.is === "keep" ? "You said you’ll look." : p.over ? "Still waiting." : "This week, still growing."}
              </span>
              <span className="sub">Week of {date(p.week)}</span>
              {p.over && p !== plot && (
                <button className="link" onClick={() => set(p, p.is === "bury" ? "keep" : p.is === "keep" ? "seen" : "bury")}>
                  {p.is === "bury" ? "Dig them up" : p.is === "keep" ? "I looked at them" : "Bury them"}
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
      <p className="aside">Burying here is only a ceremony. To really delete them, open Photos on your iPhone and find Screenshots under Media Types.</p>
    </>
  );
}
