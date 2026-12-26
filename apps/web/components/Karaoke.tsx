"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useDash } from "@/components/Dash";
import { Asks, useBias } from "@/components/Face";
import { Sprite } from "@/components/Sprite";
import { PLAY, readPlay, sang, type PlaySave } from "@/lib/play";
import { loadSounds, startSong, stopSong } from "@/lib/sound";
import { useSave, type Saved } from "@/lib/useSave";
import { around, wordOf, WORDS, type Word } from "@/lib/words";

const SONG = 0; // Homework club
const BEAT = 60_000 / 76;
const LINES = 10;
const BEATS = 12; // to answer, and then four to look at the right one

interface Line {
  word: Word;
  options: Word[];
}
const mix = <T,>(list: T[]) => list.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
// Half of them are words you've already learned, when there are enough.
function setlist(mine: string[]): Line[] {
  const known = mix(mine).slice(0, LINES / 2).map(wordOf);
  const words = mix([...known, ...mix(WORDS.filter((w) => !known.includes(w))).slice(0, LINES - known.length)]);
  return words.map((word) => {
    const others = mix(WORDS.filter((w) => w !== word && w.means !== word.means)).sort((a, b) => Number(b.kind === word.kind) - Number(a.kind === word.kind));
    return { word, options: mix([word, others[0], others[1]]) };
  });
}
type Now = { step: "start" | "count" | "sing" | "answer" | "end"; n: number; at: number };

export function Karaoke({ first, mine }: { first: Saved<PlaySave>; mine: string[] }) {
  const { value, change, problem } = useSave(PLAY, readPlay, first);
  const { day } = useDash();
  const bias = useBias();
  const [lines, setLines] = useState<Line[]>([]);
  const [now, setNow] = useState<Now>({ step: "start", n: 0, at: 0 });
  const [picked, setPicked] = useState<(string | null)[]>([]);
  const [points, setPoints] = useState({ score: 0, combo: 0, plus: 0 });
  const [before, setBefore] = useState({ best: 0, coin: false });
  const clock = useRef(0);
  const line = lines[now.n];

  useEffect(() => {
    void loadSounds();
    return stopSong;
  }, []);

  const begin = async (music: boolean) => {
    const { start } = await startSong(SONG, music);
    clock.current = start;
    setLines(setlist(mine));
    setPicked([]);
    setPoints({ score: 0, combo: 0, plus: 0 });
    setBefore({ best: value.karaoke.best, coin: !value.karaoke.days.includes(day) });
    setNow({ step: "count", n: 0, at: start });
  };
  const quit = () => {
    stopSong();
    setNow({ step: "start", n: 0, at: 0 });
  };

  // "null" is when the line is over and nothing was picked.
  const pick = useCallback(
    (id: string | null) => {
      if (now.step !== "sing") return;
      const right = id === line.word.id;
      const left = Math.max(0, 1 - (performance.now() - now.at) / (BEATS * BEAT));
      setPoints((p) => {
        const combo = right ? p.combo + 1 : 0;
        const plus = right ? Math.round((100 + 100 * left) * (combo >= 5 ? 2 : combo >= 3 ? 1.5 : 1)) : 0;
        return { score: p.score + plus, combo, plus };
      });
      setPicked((list) => [...list, id]);
      setNow({ step: "answer", n: now.n, at: performance.now() });
    },
    [now, line]
  );

  // The next step comes with the music. A new line starts with a new bar.
  useEffect(() => {
    if (now.step === "start" || now.step === "end") return;
    const bar = BEAT * 4;
    const next = (ms: number) => clock.current + Math.ceil((ms - clock.current) / bar - 0.01) * bar;
    const at = now.step === "count" ? clock.current + bar : now.step === "sing" ? now.at + BEATS * BEAT : next(now.at + 2100);
    const t = setTimeout(() => {
      if (now.step === "count") setNow({ step: "sing", n: 0, at });
      else if (now.step === "sing") pick(null);
      else if (now.n + 1 < LINES) setNow({ step: "sing", n: now.n + 1, at });
      else {
        stopSong();
        setNow({ step: "end", n: now.n, at });
      }
    }, at - performance.now());
    return () => clearTimeout(t);
  }, [now, pick]);

  const ended = now.step === "end";
  const total = points.score;
  useEffect(() => {
    if (ended) void change(sang(total, day));
  }, [ended]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (now.step !== "sing") return;
    const key = (e: KeyboardEvent) => {
      const o = line.options[Number(e.key) - 1];
      if (o && !e.repeat) pick(o.id);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [now, line, pick]);

  const trouble = problem && (
    <p className="problem" role="alert">
      That didn’t save. Check your internet and try again.
    </p>
  );
  if (now.step === "start")
    return (
      <>
        {trouble}
        <section className="panel karaoke-start" aria-labelledby="karaokeH">
          <h2 id="karaokeH">Ready to sing?</h2>
          <Asks who={bias?.who}>Ten lines. Catch what the bright word means before the line is over.</Asks>
          <p>Quick answers and a few right in a row give more points. The first round of a day is a coin for the claw machine.</p>
          {value.karaoke.best > 0 && (
            <p className="best">
              Your best: <b>{value.karaoke.best.toLocaleString("en-US")}</b>
            </p>
          )}
          <div className="row">
            <button className="btn" onClick={() => void begin(true)}>
              Start with music
            </button>
            <button className="btn plain" onClick={() => void begin(false)}>
              Start quietly
            </button>
          </div>
        </section>
      </>
    );

  if (ended) {
    const missed = lines.filter((l, i) => picked[i] !== l.word.id);
    const right = LINES - missed.length;
    return (
      <>
        {trouble}
        <section className="panel karaoke-start" aria-labelledby="karaokeH">
          <h2 id="karaokeH">{right === LINES ? "A perfect song!" : right > 6 ? "Encore! Encore!" : "Good first take"}</h2>
          <p className="big-score">{total.toLocaleString("en-US")}</p>
          <p>
            {`${right} of ${LINES} words.`} {total > before.best ? "That’s your new best!" : `Your best is ${before.best.toLocaleString("en-US")}.`}
          </p>
          {before.coin && (
            <p className="got-coin">
              <Sprite art="coin" /> You got a coin for the <Link href="/claw">claw machine</Link>.
            </p>
          )}
          <div className="row">
            <button className="btn" onClick={() => void begin(true)}>
              Again with music
            </button>
            <button className="btn plain" onClick={() => void begin(false)}>
              Again, quietly
            </button>
          </div>
        </section>
        {missed.length > 0 && (
          <section className="panel" aria-labelledby="missedH">
            <h2 id="missedH">Words to look at again</h2>
            <dl className="missed">
              {missed.map(({ word }) => (
                <div key={word.id}>
                  <dt>{word.id}</dt>
                  <dd>
                    {word.means}. <span className="sub">{word.example}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </>
    );
  }

  const count = now.step === "count";
  const [start, hit, end] = line ? around(line.word, line.word.example) : ["", "", ""];
  const pieces = [...start.split(" ").map((t) => [t, false] as const), [hit + end.split(" ")[0], true] as const, ...end.split(" ").slice(1).map((t) => [t, false] as const)].filter(([t]) => t);
  const answer = picked[now.n];
  return (
    <>
      {trouble}
      <section className="panel stage-screen" aria-labelledby="lineH" style={{ "--beat": `${BEAT}ms` } as CSSProperties}>
        <div className="panel-head">
          <h2 id="lineH">{count ? "Get ready" : `Line ${now.n + 1} of ${LINES}`}</h2>
          <button className="link" onClick={quit}>
            Stop
          </button>
        </div>
        <p className="tally">
          <b>{points.score.toLocaleString("en-US")}</b>
          <span>{points.combo > 1 ? `${points.combo} in a row` : ""}</span>
        </p>
        <div className="lyrics">
          {count ? (
            <p className="lyric count">
              {[1, 2, 3, 4].map((n) => (
                <span key={n} style={{ animationDelay: `${clock.current - performance.now() + (n - 1) * BEAT}ms` }}>
                  {n}
                </span>
              ))}
            </p>
          ) : (
            <p className="lyric" key={now.n} data-still={now.step === "answer" ? "" : undefined}>
              {pieces.map(([text, bright], i) => (
                <span key={i}>
                  <span className={bright ? "word" : undefined} style={{ animationDelay: `${(i * (BEATS - 2) * BEAT) / pieces.length}ms` }}>
                    {text}
                  </span>{" "}
                </span>
              ))}
            </p>
          )}
        </div>
        {!count && (
          <div className="meanings" key={now.n}>
            {line.options.map((o, i) => (
              <button key={o.id} disabled={now.step === "answer"} data-right={now.step === "answer" && o === line.word ? "" : undefined} data-wrong={now.step === "answer" && o.id === answer && o !== line.word ? "" : undefined} onClick={() => pick(o.id)}>
                <kbd>{i + 1}</kbd>
                {o.means}
              </button>
            ))}
          </div>
        )}
        <p className="verdict" aria-live="polite">
          {now.step === "answer" && (answer === line.word.id ? `Yes! ${points.plus} points` : `${answer ? "Not this time" : "Too slow"}. “${line.word.id}” means ${line.word.means}.`)}
        </p>
      </section>
    </>
  );
}
