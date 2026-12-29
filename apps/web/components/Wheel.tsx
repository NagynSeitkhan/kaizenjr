"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Asks, Avatar, memberOf, useMembers } from "@/components/Face";
import { COLORS, nameOf } from "@/lib/chat";
import { toast } from "@/lib/stage";
import { cheer, defenders, FEWEST, LONGEST, MOST, pitch, readOptions, spin, tease, turnTo } from "@/lib/wheel";

const KEPT = "wheel-options"; // on this device
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const LONG = 4200; // of the big turn, the same as in the styles
const PUSH = 700;

// One slice of a circle around 0, starting at the top.
function slice(i: number, n: number): string {
  const at = (k: number) => {
    const a = ((k / n) * 360 - 90) * (Math.PI / 180);
    return `${(100 * Math.cos(a)).toFixed(2)} ${(100 * Math.sin(a)).toFixed(2)}`;
  };
  return `M0 0L${at(i)}A100 100 0 ${n === 1 ? 1 : 0} 1 ${at(i + 1)}Z`;
}
const cut = (text: string, most: number) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text);

type Now = "still" | "turning" | "pushed" | "done";
export function WheelPage({ names }: { names: Record<string, string> }) {
  const members = useMembers();
  const [options, setOptions] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [now, setNow] = useState<Now>("still");
  const [turn, setTurn] = useState(0);
  const [won, setWon] = useState(0);
  const [said, setSaid] = useState(""); // about the one you didn't want
  const later = useRef<number[]>([]);
  useEffect(() => {
    try {
      const old = JSON.parse(localStorage.getItem(KEPT) ?? "[]");
      if (Array.isArray(old)) setOptions(readOptions(old.filter((x) => typeof x === "string").join("\n")).slice(0, MOST));
    } catch {}
    const timers = later.current;
    return () => timers.forEach(clearTimeout);
  }, []);
  const who = useMemo(() => defenders(options, members.filter((m) => m.n < 6).map((m) => m.n)), [options, members.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const busy = now === "turning" || now === "pushed";
  const n = options.length;

  const keep = (list: string[]) => {
    setOptions(list);
    setNow("still");
    try {
      localStorage.setItem(KEPT, JSON.stringify(list));
    } catch {}
  };
  const add = (e: FormEvent) => {
    e.preventDefault();
    const list = readOptions(text, options);
    if (list.length > MOST) toast(`Six is the most, one for everybody.`);
    keep(list.slice(0, MOST));
    setText("");
    setSaid("");
  };
  const go = (n: number) => {
    const s = spin(n);
    later.current.forEach(clearTimeout);
    setWon(s.at);
    setSaid("");
    if (calm()) {
      setTurn((t) => turnTo(t, s.at, s.off, n, 0));
      return setNow("done");
    }
    setTurn((t) => turnTo(t, s.first, s.off, n, 5));
    setNow("turning");
    const cheated = s.first !== s.at;
    later.current = cheated
      ? [window.setTimeout(() => (setNow("pushed"), setTurn((t) => turnTo(t, s.at, s.off, n, 0))), LONG + 650), window.setTimeout(() => setNow("done"), LONG + 650 + PUSH + 250)]
      : [window.setTimeout(() => setNow("done"), LONG + 150)];
  };
  const notThat = () => {
    const gone = options[won];
    const by = who[won];
    const list = options.filter((_, i) => i !== won);
    keep(list);
    setSaid(list.length === 1 ? `Then it’s ${list[0]}. ${tease(by)}` : `${gone} is out. ${tease(by)}`);
  };
  const face = (i: number) => memberOf(members, who[i] ?? 0);
  return (
    <>
      <section className="panel" aria-labelledby="wheelH">
        <h2 id="wheelH">What can’t you decide?</h2>
        <form className="new-note-end wheel-form" onSubmit={add}>
          <input className="field" value={text} onChange={(e) => setText(e.target.value)} maxLength={LONGEST * MOST} placeholder={n ? "Another one" : "Pizza, sushi, ramen"} aria-label="Options, with commas between them" disabled={busy} />
          <button className="btn" disabled={!text.trim() || busy}>
            Add
          </button>
        </form>
        {n > 0 && (
          <ul className="wheel-sides">
            {options.map((o, i) => (
              <li key={o} style={{ "--her": COLORS[(who[i] ?? i) % COLORS.length] } as CSSProperties} data-won={now === "done" && won === i ? "" : undefined}>
                <Avatar member={members.length ? face(i) : undefined} />
                <p>
                  <b>{o}</b>
                  {members.length > 0 && (
                    <span>
                      {nameOf({ names }, who[i])}: {pitch(who[i], o)}
                    </span>
                  )}
                </p>
                <button className="link" onClick={() => (setSaid(""), keep(options.filter((x) => x !== o)))} disabled={busy} aria-label={`Remove ${o}`}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        {said && <p className="wheel-said">{said}</p>}
        {n < FEWEST && !said && <p className="sub">Write at least two. Everyone in the squad picks one and defends it.</p>}
      </section>
      {n >= FEWEST && (
        <section className="panel wheel-panel" aria-labelledby="spinH">
          <h2 id="spinH">The wheel</h2>
          <div className="wheel">
            <svg viewBox="-108 -108 216 216" aria-hidden="true">
              <g className="wheel-disc" data-now={now} style={{ transform: `rotate(${turn}deg)` }}>
                {options.map((o, i) => {
                  const angle = ((i + 0.5) / n) * 360;
                  return (
                    <g key={o}>
                      <path d={slice(i, n)} fill={COLORS[(who[i] ?? i) % COLORS.length]} />
                      <text transform={`rotate(${angle - 90}) translate(92 0)`} textAnchor="end" dominantBaseline="central" data-light={who[i] === 0 || who[i] === 2 ? "" : undefined}>
                        {cut(o, 12)}
                      </text>
                    </g>
                  );
                })}
                <circle r="100" className="wheel-rim" />
              </g>
              <circle r="13" className="wheel-hub" />
              <path className="wheel-arrow" d="M-10 -108H10L0 -86Z" />
            </svg>
          </div>
          <div className="wheel-end" role="status">
            {now === "still" && <p className="sub">Ready when you are.</p>}
            {now === "turning" && <p className="sub">Nobody breathe…</p>}
            {now === "pushed" && <p className="sub">Hey! {nameOf({ names }, 5)}, paws off the wheel!</p>}
            {now === "done" && (
              <>
                <p className="big-sum">{options[won]}</p>
                <Asks who={face(won)?.who}>{cheer(who[won])}</Asks>
              </>
            )}
          </div>
          <div className="row">
            <button className="btn" onClick={() => go(n)} disabled={busy}>
              {now === "done" ? "Spin again" : "Spin"}
            </button>
            {now === "done" && (
              <button className="btn plain" onClick={notThat}>
                Not that one
              </button>
            )}
          </div>
        </section>
      )}
      <p className="aside">{nameOf({ names }, 5)} sometimes pushes the wheel, but the winner is picked before that, so every option has the same chance. Your last options stay in this browser.</p>
    </>
  );
}
