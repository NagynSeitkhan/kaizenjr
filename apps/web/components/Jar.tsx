"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Cover, useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, memberOf, useMembers } from "@/components/Face";
import { A_DAY, bringer, BRINGS, dropIn, FULL, good, ideaOf, JAR, jarsOf, LONG, readJar, shake, starAt, takeOut, type Good, type JarSave } from "@/lib/jar";
import { play } from "@/lib/sound";
import { toast } from "@/lib/stage";
import { useSave, type Saved } from "@/lib/useSave";

const date = (day: string, today: string) => (day === today ? "Today" : new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric" }));
const many = (n: number) => `${n} good ${n === 1 ? "thing" : "things"}`;
const Problem = () => (
  <p className="problem" role="alert">
    That didn’t save. Check your internet and try again.
  </p>
);

/* ---------- The jar as a picture ---------- */
const STAR = "M3 0h1v1h1v1h2v1h-1v1h-1v1h1v1h-2v-1h-1v1h-2v-1h1v-1h-1v-1h-1v-1h2v-1h1z";
const FLOOR = 73;
const LEFT = 14;
function Glass({ list, fresh, small }: { list: Good[]; fresh?: string | null; small?: boolean }) {
  return (
    <svg className={small ? "jar jar-mini" : "jar"} viewBox="0 0 88 82" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M12 16H76V20H80V70H76V76H12V70H8V20H12Z" fill="#8fd3ff" opacity=".28" />
      {list.map((g, i) => {
        const s = starAt(g.id, i);
        return (
          <g key={g.id} transform={`translate(${LEFT + s.x} ${FLOOR - 6 - s.y})`}>
            <path className={g.id === fresh ? "jar-star falls" : "jar-star"} d={STAR} fill={s.color} stroke="#22124d" strokeWidth=".5" />
          </g>
        );
      })}
      <path d="M12 24H15V56H12ZM12 60H15V64H12Z" fill="#fff" opacity=".8" />
      <path d="M14 14H74V16H14ZM12 16H14V18H12ZM10 18H12V20H10ZM8 20H10V72H8ZM10 72H12V75H10ZM12 75H76V77H12ZM76 72H78V75H76ZM78 20H80V72H78ZM76 18H78V20H76ZM74 16H76V18H74Z" fill="#22124d" />
      <path d="M16 4H72V14H16Z" fill="#22124d" />
      <path d="M18 6H70V12H18Z" fill="#ff4f9e" />
      <path d="M18 6H70V8H18Z" fill="#ff9cc8" />
    </svg>
  );
}

// The jar with everything you can do to it, on the front page and on its own.
function useJar(first: Saved<JarSave>) {
  const save = useSave(JAR, readJar, first);
  const { day, brutal } = useDash();
  const [out, setOut] = useState<Good | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const lately = useRef<string[]>([]);
  const list = save.value.list;
  return {
    ...save, day, list, out, fresh, shaking,
    today: list.filter((g) => g.day === day),
    add: (g: Good) => {
      setFresh(g.id);
      setOut(null);
      play("nom");
      void save.change(dropIn(g));
    },
    shake: () => {
      if (shaking) return;
      const g = shake(save.value, day, lately.current);
      if (!g) return;
      const calm = brutal || matchMedia("(prefers-reduced-motion: reduce)").matches;
      lately.current = [...lately.current, g.id].slice(-10);
      setFresh(null);
      setOut(null);
      setShaking(true);
      play("flip");
      setTimeout(
        () => {
          setShaking(false);
          setOut(g);
        },
        calm ? 0 : 750
      );
    },
  };
}
type TheJar = ReturnType<typeof useJar>;

function Write({ jar, more }: { jar: TheJar; more?: boolean }) {
  const [text, setText] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const g = good(text, jar.day);
    if (!g) return;
    setText("");
    jar.add(g);
  };
  return (
    <form className="jar-form" onSubmit={submit}>
      <label>
        {more ? "One more?" : "One nice thing from today"}
        <input className="field" maxLength={LONG} autoComplete="off" placeholder={ideaOf(jar.day)} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button className="btn" disabled={!text.trim()}>
        Drop it in
      </button>
    </form>
  );
}

function Note({ g, today }: { g: Good; today: string }) {
  const { brutal } = useDash();
  const from = memberOf(useMembers(), bringer(g.id));
  return (
    <div className="jar-out" role="status">
      {!brutal && from && <Asks who={from.who}>{BRINGS[from.n % BRINGS.length]}</Asks>}
      <blockquote className="jar-note">
        <p>{g.text}</p>
        <footer>{date(g.day, today)}</footer>
      </blockquote>
    </div>
  );
}

function Inside({ jar, form }: { jar: TheJar; form: boolean }) {
  const { list, today, out } = jar;
  const from = (jarsOf(list.length) - 1) * FULL;
  return (
    <>
      <div className="jar-place">
        <button type="button" className="jar-button" onClick={jar.shake} disabled={!list.length} data-shaking={jar.shaking || undefined} aria-label="Shake the jar">
          <Glass list={list.slice(from)} fresh={jar.fresh} />
        </button>
        <div>
          <p className="jar-count">{list.length ? many(list.length) : "An empty jar, for now"}</p>
          <p className="sub">{list.length ? "Bad day? Shake it, and an old one falls out." : "Write one nice thing a day. It can be tiny."}</p>
          {list.length > 0 && (
            <button className="btn plain" onClick={jar.shake}>
              Shake the jar
            </button>
          )}
        </div>
      </div>
      {out && <Note key={out.id} g={out} today={jar.day} />}
      {form && (today.length < A_DAY ? <Write jar={jar} more={today.length > 0} /> : <p className="jar-form">Three in one day. What a day!</p>)}
    </>
  );
}

export function JarToday({ first }: { first: Saved<JarSave> }) {
  const cold = useCold();
  const jar = useJar(first);
  return (
    <section className="panel" aria-labelledby="jarH">
      <div className="panel-head">
        <h2 id="jarH">{cold("Good things jar")}</h2>
        {jar.list.length > 0 && <Link href="/jar">See them all</Link>}
      </div>
      <div className="panel-body">
        {jar.problem && <Problem />}
        <Cover line what="Show it">
          <Inside jar={jar} form={!jar.today.length} />
        </Cover>
      </div>
    </section>
  );
}

const FEW = 20;
export function JarPage({ first }: { first: Saved<JarSave> }) {
  const jar = useJar(first);
  const [all, setAll] = useState(false);
  const { list, day } = jar;
  const rows = [...list].reverse();
  const old = Array.from({ length: jarsOf(list.length) - 1 }, (_, i) => list.slice(i * FULL, (i + 1) * FULL));
  const drop = (g: Good) => {
    void jar.change(takeOut(g.id));
    toast("Taken out of the jar.", () => void jar.change(dropIn(g)));
  };
  return (
    <>
      {jar.problem && <Problem />}
      <section className="panel" aria-labelledby="jarH">
        <h2 id="jarH">Your jar</h2>
        <Inside jar={jar} form />
      </section>
      {old.length > 0 && (
        <section className="panel" aria-labelledby="fullH">
          <h2 id="fullH">Full jars</h2>
          <ul className="full-jars">
            {old.map((l, i) => (
              <li key={l[0].id}>
                <Glass list={l} small />
                <b>Jar {i + 1}</b>
                <span className="sub">
                  {date(l[0].day, day)} to {date(l.at(-1)!.day, day)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {rows.length > 0 && (
        <section className="panel" aria-labelledby="goodH">
          <h2 id="goodH">{many(rows.length)}</h2>
          <ul className="goods">
            {(all ? rows : rows.slice(0, FEW)).map((g) => (
              <li key={g.id}>
                <span className="sub">{date(g.day, day)}</span>
                <p>{g.text}</p>
                <button className="link" onClick={() => drop(g)} aria-label={`Remove “${g.text}”`}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
          {rows.length > FEW && !all && (
            <button className="link" onClick={() => setAll(true)}>
              Show all {rows.length}
            </button>
          )}
        </section>
      )}
      <p className="aside">Up to {A_DAY} a day, and days without one are fine too. A jar holds {FULL}, then a new one starts.</p>
    </>
  );
}
