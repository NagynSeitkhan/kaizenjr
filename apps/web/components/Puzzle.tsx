"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Link from "next/link";
import { useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, Avatar, memberOf, useMembers, type Member } from "@/components/Face";
import { Pixels } from "@/components/Sprite";
import { nameOf } from "@/lib/chat";
import { GROUPS } from "@/lib/parties";
import { draw } from "@/lib/pixels";
import type { Art } from "@/lib/puzzle-art";
import {
  artOf, clues, dateOf, EMPTY, found, guess, hints, idolOf, inARow, lineDone, mineOf, missed, painted, pictures, press, PUZZLE, readPuzzle, scoreOf, scoreText, SIZE, solved, sunnySays, together, TRIES, turnOf, week, YOU,
  type PuzzleSave, type Turn,
} from "@/lib/puzzle";
import { play } from "@/lib/sound";
import { useSave, type Saved } from "@/lib/useSave";

const SUNNY = 1;
type Names = Record<string, string>;
type Change = (edit: (s: PuzzleSave) => PuzzleSave) => Promise<boolean>;

const Problem = () => (
  <p className="problem" role="alert">
    That didn’t save. Check your internet and try again.
  </p>
);
const blocks = (a: Art) => a.rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === "." ? [] : [`${c}${x},${y},1,1`]))).join(" ");
const Picture = ({ art }: { art: Art }) => <Pixels picture={draw(SIZE, SIZE, blocks(art))} />;

function verdict(t: Turn): string {
  if (t.k === "pixel") return `${artOf(t.is)!.name}! ${t.miss ? `${scoreText(t, t.miss)}.` : "Not one mistake."}`;
  const i = idolOf(t.is)!;
  return found(t) ? `Yes, ${i.name} from ${i.group}!` : `It was ${i.name} from ${i.group}.`;
}

export function PuzzleToday({ first }: { first: Saved<PuzzleSave> }) {
  const cold = useCold();
  const { day, brutal } = useDash();
  const { value } = useSave(PUZZLE, readPuzzle, first);
  const sunny = memberOf(useMembers(), SUNNY);
  const t = turnOf(value, day);
  const begun = t.k === "idol" ? t.tries.length > 0 : !!t.cells;
  return (
    <section className="panel puzzle-today" aria-labelledby="puzzleH">
      <div className="panel-head">
        <h2 id="puzzleH">{cold("Daily puzzle")}</h2>
        {t.done && <Link href="/puzzle">See the scores</Link>}
      </div>
      <div className="panel-body">
        {t.done ? (
          <>
            <p className="puzzle-line">{verdict(t)}</p>
            {!brutal && sunny && <Asks who={sunny.who}>{sunnySays(t, scoreOf(t, sunny.n, day), day)}</Asks>}
          </>
        ) : (
          <>
            <p className="puzzle-line">{t.k === "idol" ? "Someone from your six groups is hiding." : "There’s a tiny picture in these 100 squares."}</p>
            <p className="sub">{t.k === "idol" ? (begun ? `${TRIES - t.tries.length} of ${TRIES} tries left.` : `You have ${TRIES} tries.`) : "The numbers tell you where it is."}</p>
            <div className="row">
              <Link className="btn" href="/puzzle">
                {begun ? "Keep going" : t.k === "idol" ? "Who is it?" : "Find it"}
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export function PuzzlePage({ first, names }: { first: Saved<PuzzleSave>; names: Names }) {
  const { day } = useDash();
  const { value, change, problem } = useSave(PUZZLE, readPuzzle, first);
  const t = turnOf(value, day);
  const album = pictures(value);
  return (
    <>
      {problem && <Problem />}
      {t.k === "idol" ? <Who key={day} t={t} day={day} change={change} /> : <Find key={day} t={t} day={day} change={change} />}
      {t.done && <Scores t={t} day={day} value={value} names={names} />}
      {album.length > 0 && (
        <section className="panel" aria-labelledby="albumH">
          <h2 id="albumH">Pictures you found</h2>
          <ul className="found-pictures">
            {album.map((a) => (
              <li key={a.id}>
                <Picture art={a} />
                <span>{a.name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="aside">A new one comes at midnight: an idol one day, a picture the next. Everybody gets the same puzzle, but a day you skip costs you nothing.</p>
    </>
  );
}

/* ---------- Guess the idol ---------- */
function Who({ t, day, change }: { t: Extract<Turn, { k: "idol" }>; day: string; change: Change }) {
  const left = TRIES - t.tries.length;
  const top = useRef<HTMLHeadingElement>(null);
  const answer = idolOf(t.is)!;
  const pick = (name: string) => {
    play(name === t.is ? "party" : "flip");
    void change(guess(day, name));
    // The buttons are far below the answer on a phone.
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start" });
  };
  return (
    <section className="panel who" aria-labelledby="whoH">
      <h2 id="whoH" ref={top}>
        {t.done ? verdict(t) : "Who is it?"}
      </h2>
      <p role="status">
        {t.done
          ? `Born on ${dateOf(answer.born)}, debuted in ${answer.debut}. ${found(t) ? `You needed ${scoreText(t, t.tries.length)}.` : "Next time."}`
          : t.tries.length
            ? `${left} ${left === 1 ? "try" : "tries"} left.`
            : `One person from the six groups below. You have ${TRIES} tries, and every wrong one tells you something.`}
      </p>
      {t.tries.length > 0 && (
        <ol className="tries">
          {t.tries.map((name) => (
            <li key={name}>
              <b>{name}</b>
              <ul>
                {hints(name, t.is).map((h) => (
                  <li key={h.about} data-hit={h.hit || undefined}>
                    <span>{h.about}</span> {h.text}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
      {!t.done &&
        GROUPS.map((g) => (
          <div className="who-group" key={g.name} role="group" aria-label={g.name}>
            <h3>{g.name}</h3>
            <div>
              {g.members.map(([name]) => (
                <button key={name} type="button" disabled={t.tries.includes(name)} onClick={() => pick(name)}>
                  {name}
                </button>
              ))}
            </div>
          </div>
        ))}
    </section>
  );
}

/* ---------- Find the picture ---------- */
type How = "fill" | "cross";
const SAY: Record<string, string> = { ".": "not known", "#": "filled", x: "crossed out", "!": "empty, a mistake" };
function Find({ t, day, change }: { t: Extract<Turn, { k: "pixel" }>; day: string; change: Change }) {
  const id = t.is;
  const art = artOf(id)!;
  const [cells, setCells] = useState(t.cells ?? EMPTY);
  const [how, setHow] = useState<How>("fill");
  const [at, setAt] = useState(0); // where the arrow keys are
  const now = useRef(cells);
  const unsaved = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const brush = useRef<{ how: How | "clear"; last: number } | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const save = useCallback(() => {
    clearTimeout(timer.current);
    if (!unsaved.current) return;
    unsaved.current = false;
    void change(painted(day, id, now.current));
  }, [change, day, id]);
  // Not after every square, and always before you leave.
  useEffect(() => {
    const hidden = () => document.visibilityState === "hidden" && save();
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      save();
    };
  }, [save]);
  // Squares from another device.
  useEffect(() => {
    if (!t.cells || t.cells === now.current) return;
    now.current = together(now.current, t.cells);
    setCells(now.current);
  }, [t.cells]);

  const act = (i: number, with_: How | "clear"): boolean => {
    const next = press(id, now.current, i, with_);
    if (next === now.current) return true;
    const wrong = next[i] === "!";
    now.current = next;
    unsaved.current = true;
    setCells(next);
    if (solved(id, next)) {
      play("party");
      save();
      return false;
    }
    if (with_ === "fill") play(wrong ? "flip" : "nom");
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 1500);
    return !wrong; // a finger that slides stops at a mistake
  };
  const start = (i: number, right: boolean) => {
    const way = right || how === "cross" ? (now.current[i] === "x" ? "clear" : "cross") : "fill";
    setAt(i);
    brush.current = act(i, way) ? { how: way, last: i } : null;
  };
  const squareAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-i]");
    return el ? Number(el.dataset.i) : null;
  };
  const down = (e: PointerEvent) => {
    const i = squareAt(e.clientX, e.clientY);
    if (i === null || e.button > 2 || e.button === 1) return;
    start(i, e.button === 2);
  };
  const slide = (e: PointerEvent) => {
    if (!brush.current) return;
    const i = squareAt(e.clientX, e.clientY);
    if (i === null || i === brush.current.last) return;
    brush.current.last = i;
    if (!act(i, brush.current.how)) brush.current = null;
  };
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SIZE, ArrowDown: SIZE }[e.key];
    if (!step) return;
    e.preventDefault();
    const to = at + step;
    if (to < 0 || to >= SIZE * SIZE || (Math.abs(step) === 1 && Math.floor(to / SIZE) !== Math.floor(at / SIZE))) return;
    setAt(to);
    grid.current?.querySelector<HTMLElement>(`[data-i="${to}"]`)?.focus();
  };

  if (t.done)
    return (
      <section className="panel find" aria-labelledby="findH">
        <h2 id="findH" role="status">
          {verdict(t)}
        </h2>
        <div className="uncovered">
          <Picture art={art} />
        </div>
      </section>
    );
  const { rows, cols } = clues(id);
  const wrong = missed(cells);
  const clue = (line: number[], n: number, col: boolean) => (
    <span key={`${col}${n}`} className={col ? "clue down" : "clue"} data-done={lineDone(id, cells, n, col) || undefined} aria-label={`${col ? "Column" : "Row"} ${n + 1}: ${line.join(", ") || "nothing"}`} role="img">
      {(line.length ? line : [0]).map((x, k) => (
        <i key={k}>{x}</i>
      ))}
    </span>
  );
  return (
    <section className="panel find" aria-labelledby="findH">
      <h2 id="findH">What’s in the picture?</h2>
      <p>
        The numbers say how many squares are filled next to each other. <b>3 2</b> means three, a gap, then two.
      </p>
      <fieldset className="choice">
        <legend className="sr">What a press does</legend>
        {(["fill", "cross"] as const).map((w) => (
          <label key={w}>
            <input type="radio" name="how" checked={how === w} onChange={() => setHow(w)} />
            <span>{w === "fill" ? "Fill" : "Cross out"}</span>
          </label>
        ))}
      </fieldset>
      <div
        className="squares"
        ref={grid}
        role="group"
        aria-label="The picture, 10 by 10"
        onPointerDown={down}
        onPointerMove={slide}
        onPointerUp={() => (brush.current = null)}
        onPointerCancel={() => (brush.current = null)}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={keys}
      >
        <span />
        {cols.map((c, x) => clue(c, x, true))}
        {rows.map((r, y) => (
          <Fragment key={y}>
            {clue(r, y, false)}
            {Array.from({ length: SIZE }, (_, x) => {
              const i = y * SIZE + x;
              return (
                <button
                  key={i}
                  type="button"
                  data-i={i}
                  data-mid={x === 5 || undefined}
                  data-is={cells[i] === "." ? undefined : cells[i]}
                  tabIndex={i === at ? 0 : -1}
                  aria-label={`Row ${y + 1}, column ${x + 1}, ${SAY[cells[i]]}`}
                  // From the keyboard or a screen reader. Fingers and mice were already heard.
                  onClick={(e) => {
                    if (e.detail) return;
                    start(i, false);
                    brush.current = null;
                  }}
                />
              );
            })}
          </Fragment>
        ))}
      </div>
      <p className="sub" role="status">
        {wrong ? `${wrong} ${wrong === 1 ? "mistake" : "mistakes"} so far.` : "No mistakes so far."}
      </p>
      <p className="sub">Not sure? Cross out the squares that must be empty. You can slide over many at once.</p>
    </section>
  );
}

/* ---------- Everyone's scores ---------- */
function Scores({ t, day, value, names }: { t: Turn; day: string; value: PuzzleSave; names: Names }) {
  const { brutal } = useDash();
  const members = useMembers();
  const crew = brutal ? [] : members;
  const sunny = memberOf(members, SUNNY);
  const mine = mineOf(t);
  const row = inARow(value, day);
  const today = [{ n: YOU, score: mine }, ...crew.map((m) => ({ n: m.n, score: scoreOf(t, m.n, day) }))].sort((a, b) => a.score - b.score || a.n - b.n);
  const points = week(value, day, crew.map((m) => m.n));
  const who = (n: number) => (n === YOU ? "You" : nameOf({ names }, n));
  const face = (n: number) => crew.find((m: Member) => m.n === n);
  const best = Math.max(1, points[0]?.points ?? 1);
  if (brutal)
    return (
      <section className="panel" aria-labelledby="scoresH">
        <h2 id="scoresH">Result</h2>
        <p>
          {scoreText(t, mine)}. {points[0].points} points this week. {row} {row === 1 ? "day" : "days"} in a row.
        </p>
      </section>
    );
  return (
    <section className="panel" aria-labelledby="scoresH">
      <h2 id="scoresH">Everyone’s results</h2>
      {sunny && <Asks who={sunny.who}>{sunnySays(t, scoreOf(t, sunny.n, day), day)}</Asks>}
      <div className="score-lists">
        <div>
          <h3>Today</h3>
          <ul className="scores">
            {today.map(({ n, score }) => (
              <li key={n} data-you={n === YOU || undefined}>
                {n === YOU ? <span className="avatar you"><Picture art={artOf("heart")!} /></span> : <Avatar member={face(n)} />}
                <b>{who(n)}</b>
                <span>{scoreText(t, score)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>This week</h3>
          <ul className="scores">
            {points.map(({ n, points: p }) => (
              <li key={n} data-you={n === YOU || undefined}>
                {n === YOU ? <span className="avatar you"><Picture art={artOf("heart")!} /></span> : <Avatar member={face(n)} />}
                <b>{who(n)}</b>
                <span>
                  <i className="score-bar" style={{ width: `${(60 * p) / best}px` }} /> {p}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="sub">
        {row > 1 ? `You played ${row} days in a row. ` : ""}
        {t.k === "idol" ? "Points: 5 for one try, 1 for five." : "Points: 5 without mistakes, one less for each."} Only days you played count.
      </p>
    </section>
  );
}
