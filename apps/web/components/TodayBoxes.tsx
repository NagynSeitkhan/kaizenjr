"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as Pointer, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { bandsOf, BOXES, cutsOf, FIXED, HIGH, inThree, LAYOUT, listOf, LOW, narrow, NARROW, NARROW3, put, putPhone, putWide, readLayout, setCuts, setHigh, show, SOMETIMES, START, within, type BoxId, type Col, type Layout, type Place, type Spot } from "@/lib/boxes";
import { Cold } from "@/components/Brutal";
import { toast } from "@/lib/stage";
import { useSave, type Saved } from "@/lib/useSave";
import { onToday, restore } from "@/lib/windows";

// The boxes of Today, the way you arranged them. What's inside doesn't know about it.
type Edit = (l: Layout) => Layout;
interface Line {
  left: number;
  top: number;
  width: number;
}
type Drop = { edit: Edit; line: Line } | null;
const GAP = 36; // between the columns, like in home.css
const PHONE = "(max-width: 760px)";
const WIDE = "(min-width: 1400px)"; // three columns, also in home.css
const COLS = "dash-cols"; // a cookie, so the page already comes with the right number (app/(home)/page.tsx)
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function TodayBoxes({ first, boxes, three }: { first: Saved<Layout>; boxes: { id: BoxId; node: ReactNode }[]; three: boolean }) {
  const { value, change, problem } = useSave(LAYOUT, readLayout, first);
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [phone, setPhone] = useState(false);
  const [cols, setCols] = useState(three ? 3 : 2);
  const [draft, setDraft] = useState<{ cuts?: number[]; id: BoxId; high?: number | null; hint?: string } | null>(null); // while you pull a corner
  const [line, setLine] = useState<Line | null>(null);
  const [said, setSaid] = useState("");
  const lists = useRef<HTMLDivElement>(null);
  const focus = useRef<string | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const choose = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const m = matchMedia(PHONE);
    const w = matchMedia(WIDE);
    const look = () => {
      stop.current?.();
      setPhone(m.matches);
      setCols(w.matches ? 3 : 2);
      document.cookie = `${COLS}=${w.matches ? 3 : 2}; path=/; max-age=31536000; samesite=lax`;
    };
    look();
    for (const q of [m, w]) q.addEventListener("change", look);
    return () => {
      for (const q of [m, w]) q.removeEventListener("change", look);
      stop.current?.();
    };
  }, []);
  // A moved box is a new one for the browser, so the button you pressed gets its focus back.
  useEffect(() => {
    if (!focus.current) return;
    document.querySelector<HTMLElement>(focus.current)?.focus();
    focus.current = null;
  }, [value]);

  const has = new Map(boxes.map((b) => [b.id, b.node]));
  const cuts = draft?.cuts ?? cutsOf(value, cols);
  const isHere = (id: BoxId) => has.has(id);
  const list = listOf(value, phone ? 2 : cols, isHere).map((p) => (draft && p.id === draft.id && draft.high !== undefined ? { ...p, high: draft.high ?? undefined } : p));
  const here = list.filter((p) => has.has(p.id) && !p.off);
  const bands = bandsOf(here, cols);
  const hidden = value.list.filter((p) => has.has(p.id) && p.off);

  /* ---------- What's where on the screen ---------- */
  const el = (id: BoxId) => lists.current?.querySelector<HTMLElement>(`[data-id="${id}"]`) ?? null;
  const idOf = (e: Element) => (e as HTMLElement).dataset.id as BoxId;
  // Without the one you're holding, and without empty ones.
  const inside = (box: Element, not: BoxId) =>
    [...box.querySelectorAll<HTMLElement>("[data-id]")].filter((e) => idOf(e) !== not && e.offsetHeight > 0).map((e) => ({ id: idOf(e), r: e.getBoundingClientRect() }));
  const middle = (r: DOMRect) => r.top + r.height / 2;
  // Every column's left side and width.
  function columns(all: DOMRect) {
    const room = all.width - GAP * (cols - 1);
    return [...cuts, 100].map((to, i) => ({ left: all.left + GAP * i + (room * (cuts[i - 1] ?? 0)) / 100, width: (room * (to - (cuts[i - 1] ?? 0))) / 100 }));
  }

  function dropAt(id: BoxId, x: number, y: number): Drop {
    const all = lists.current!.getBoundingClientRect();
    if (phone) {
      const order = inside(lists.current!, id).sort((a, b) => a.r.top - b.r.top);
      const next = order.find((b) => middle(b.r) > y);
      const by = next ?? order.at(-1);
      return by ? { edit: putPhone(id, by.id, !next), line: { left: all.left, width: all.width, top: next ? by.r.top - GAP / 2 : by.r.bottom + GAP / 2 } } : null;
    }
    const wide = !!list.find((p) => p.id === id)?.wide;
    const far = (r: DOMRect) => Math.max(r.top - y, y - r.bottom, 0);
    const band = [...lists.current!.querySelectorAll<HTMLElement>(".band")].filter((b) => b.offsetHeight > 0).sort((a, b) => far(a.getBoundingClientRect()) - far(b.getBoundingClientRect()))[0];
    if (!band) return null;
    const each = columns(all);
    const col = Math.max(0, each.findLastIndex((c) => x > c.left - GAP / 2)) as Col;
    const part = wide ? { left: all.left, width: all.width } : each[col];
    const spot = (by: BoxId | null, after: boolean, top: number): Drop => ({ edit: put(id, { by, after, col } satisfies Spot), line: { ...part, top } });
    if (band.classList.contains("wide")) {
      const [only] = inside(band, id);
      if (!only) return null; // itself
      const after = y > middle(only.r);
      return spot(only.id, after, after ? only.r.bottom + GAP / 2 : only.r.top - GAP / 2);
    }
    const others = inside(band, id);
    const top = band.getBoundingClientRect().top;
    if (wide) {
      const above = others.filter((b) => middle(b.r) < y);
      return { edit: putWide(id, others.map((b) => b.id), above.map((b) => b.id)), line: { ...part, top: above.length ? Math.max(...above.map((b) => b.r.bottom)) + GAP / 2 : top - GAP / 2 } };
    }
    const mine = inside(band.querySelectorAll(".column")[col], id);
    const next = mine.find((b) => middle(b.r) > y);
    if (next) return spot(next.id, false, next.r.top - GAP / 2);
    const last = mine.at(-1);
    return last ? spot(last.id, true, last.r.bottom + GAP / 2) : spot(others[0]?.id ?? null, false, top);
  }
  function widen(id: BoxId): Edit {
    const box = el(id);
    const band = box?.closest(".band");
    if (!box || !band) return (l) => l;
    const y = box.getBoundingClientRect().top + 1;
    const others = inside(band, id);
    return putWide(id, others.map((b) => b.id), others.filter((b) => middle(b.r) < y).map((b) => b.id));
  }

  // How it would look. Boxes that aren't here today don't count.
  const looks = (l: Layout) => {
    const on = (id: BoxId) => here.some((h) => h.id === id);
    return phone ? l.phone.filter(on) : bandsOf(listOf(l, cols, isHere).filter((p) => on(p.id)), cols).map((b) => ("wide" in b ? b.wide.id : b.cols.map((c) => c.map((p) => p.id))));
  };

  /* ---------- Changing ---------- */
  // The functions in lib/boxes.ts change "the list", and this says which one that is.
  const mine = (f: Edit): Edit => (cols === 3 && !phone ? inThree(f, isHere) : f);
  const save = (edit: Edit, text: string, everywhere = false) => {
    const f = everywhere ? edit : mine(edit);
    if (same(f(value), value)) return;
    void change(f);
    setSaid(text);
  };
  const turn = (id: BoxId, on: boolean) => save(show(id, on), `${BOXES[id]} is ${on ? "back" : "hidden"}.`, true);
  // The windows of the Y2K look can be closed too.
  useEffect(() => {
    onToday.show = (id, on) => turn(id as BoxId, on);
    return () => void (onToday.show = null);
  });
  const press = (p: Place, what: string, f: Edit, text: string) => {
    focus.current = `[data-id="${p.id}"] [data-do="${what}"]`;
    save(f, `${BOXES[p.id]}: ${text}`);
  };
  function step(p: Place, way: -1 | 1): Edit | null {
    if (phone) {
      const order = value.phone.filter((id) => here.some((h) => h.id === id) && (el(id)?.offsetHeight ?? 1) > 0);
      const by = order[order.indexOf(p.id) + way];
      return by ? putPhone(p.id, by, way > 0) : null;
    }
    if (p.wide) {
      const at = bands.findIndex((b) => "wide" in b && b.wide.id === p.id);
      const other = bands[at + way];
      if (!other) return null;
      const ids = here.filter((h) => ("wide" in other ? h === other.wide : other.cols.flat().includes(h))).map((h) => h.id);
      return put(p.id, { by: way < 0 ? ids[0] : ids[ids.length - 1], after: way > 0, col: p.col });
    }
    const order = here.filter((h) => h === p || ((h.wide || h.col === p.col) && (el(h.id)?.offsetHeight ?? 1) > 0));
    const by = order[order.indexOf(p) + way];
    return by ? put(p.id, { by: by.id, after: way > 0, col: p.col }) : null;
  }

  // Follows the mouse or finger until you let go. Escape puts it back.
  function follow(moved: (e: PointerEvent) => void, end: (ok: boolean) => void) {
    const done = (ok: boolean) => {
      removeEventListener("pointermove", moved);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      removeEventListener("keydown", key, true);
      stop.current = null;
      end(ok);
    };
    const up = () => done(true);
    const cancel = () => done(false);
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      done(false);
    };
    stop.current?.();
    stop.current = cancel;
    addEventListener("pointermove", moved);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
    addEventListener("keydown", key, true);
  }
  function drag(e: Pointer, id: BoxId) {
    const on = e.target as Element;
    if (e.button || on.closest("button, .pull") || (e.pointerType !== "mouse" && !on.closest(".grip"))) return;
    e.preventDefault();
    const box = el(id)!;
    const from = { x: e.clientX, y: e.clientY + scrollY };
    let at = { x: e.clientX, y: e.clientY };
    let moving = false;
    let frame = 0;
    let drop: Drop = null;
    const look = () => {
      box.style.translate = `${at.x - from.x}px ${at.y + scrollY - from.y}px`;
      drop = dropAt(id, at.x, at.y);
      if (drop && same(looks(mine(drop.edit)(value)), looks(value))) drop = null;
      const next = drop?.line ?? null;
      setLine((old) => (same(old, next) ? old : next));
    };
    // Near the edge of the screen the page moves along.
    const roll = () => {
      const edge = 90;
      const by = at.y < edge ? at.y - edge : at.y > innerHeight - edge ? at.y - innerHeight + edge : 0;
      if (by) {
        scrollBy({ top: by / 5, behavior: "instant" });
        look();
      }
      frame = requestAnimationFrame(roll);
    };
    follow(
      (m) => {
        at = { x: m.clientX, y: m.clientY };
        if (!moving && Math.hypot(at.x - from.x, at.y + scrollY - from.y) < 6) return;
        if (!moving) {
          moving = true;
          box.dataset.held = "";
          frame = requestAnimationFrame(roll);
        }
        look();
      },
      (ok) => {
        cancelAnimationFrame(frame);
        delete box.dataset.held;
        box.style.translate = "";
        setLine(null);
        if (ok && moving && drop) save(drop.edit, `${BOXES[id]} moved.`);
      }
    );
  }
  function pull(e: Pointer, p: Place) {
    if (e.button) return;
    e.preventDefault();
    e.stopPropagation();
    const box = el(p.id)!;
    const all = lists.current!.getBoundingClientRect();
    const start = box.getBoundingClientRect();
    const from = { x: e.clientX, y: e.clientY + scrollY };
    const way = !p.wide && p.col === cols - 1 ? -1 : 1;
    const cut = way < 0 ? cols - 2 : p.col; // the line between two columns that moves
    const before = cuts;
    const least = cols === 3 ? NARROW3 : NARROW;
    const kept = box.dataset.high;
    delete box.dataset.high;
    const natural = box.offsetHeight;
    if (kept !== undefined) box.dataset.high = kept;
    let result: { cuts?: number[]; high?: number | null; full?: boolean; half?: boolean } = {};
    let tall = false;
    let broad = false;
    follow(
      (m) => {
        const dx = (m.clientX - from.x) * way;
        const dy = m.clientY + scrollY - from.y;
        tall ||= Math.abs(dy) > 8;
        broad ||= Math.abs(dx) > 8;
        result = {};
        let hint = "";
        if (tall) {
          // From where its top is now: the boxes above change their height too when the
          // columns do, and the corner should stay under your finger.
          const high = within(m.clientY - box.getBoundingClientRect().top + start.bottom - e.clientY, LOW, HIGH);
          result.high = Math.abs(high - natural) < 14 ? null : high; // back to its own height
          hint = result.high === null ? "Fits what’s inside" : "";
        }
        if (broad) {
          const moved = (100 * dx) / (all.width - GAP * (cols - 1));
          const [low, high] = [before[cut - 1] ?? 0, before[cut + 1] ?? 100];
          const to = before[cut] + moved * way;
          if (p.wide) {
            if ((result.half = moved < -20)) hint = cols === 3 ? "Let go for one column" : "Let go for half width";
          } else if ((way > 0 ? high - to : to - low) < least / 2) {
            result.full = true;
            hint = "Let go for full width";
          } else {
            const even = (100 * (cut + 1)) / cols;
            const at = Math.abs(to - even) < 2 && even > low + least && even < high - least ? Math.round(even * 100) / 100 : within(to, low + least, high - least);
            result.cuts = before.map((c, i) => (i === cut ? at : c));
          }
        }
        setDraft({ id: p.id, cuts: result.cuts, high: result.high, hint });
      },
      (ok) => {
        setDraft(null);
        if (!ok || (!tall && !broad)) return;
        const { cuts: to, high, full, half } = result;
        const steps: Edit[] = [];
        if (high !== undefined) steps.push(setHigh(p.id, high ?? undefined));
        if (to) steps.push(setCuts(to));
        if (full) steps.push(widen(p.id));
        if (half) steps.push(narrow(p.id, 0));
        save((l) => steps.reduce((x, f) => f(x), l), `${BOXES[p.id]} resized.`);
      }
    );
  }

  /* ---------- Drawing ---------- */
  const tools = (p: Place) => {
    const up = step(p, -1);
    const down = step(p, 1);
    return (
      <div className="box-tools" role="group" aria-label={BOXES[p.id]} onPointerDown={(e) => drag(e, p.id)}>
        <div className="box-bar">
          <span className="grip" aria-hidden="true" />
          <b aria-hidden="true">{BOXES[p.id]}</b>
          <Tool name="Move up" act="up" off={!up} d="M8 3L14 10H10V14H6V10H2Z" go={() => up && press(p, "up", up, "moved up.")} />
          <Tool name="Move down" act="down" off={!down} d="M8 13L2 6H6V2H10V6H14Z" go={() => down && press(p, "down", down, "moved down.")} />
          {!phone && !p.wide && cols === 3 && (
            <>
              <Tool name="Move left" act="left" off={p.col === 0} d="M3 8L10 2V6H14V10H10V14Z" go={() => p.col > 0 && press(p, "left", narrow(p.id, (p.col - 1) as Col), "moved left.")} />
              <Tool name="Move right" act="right" off={p.col === 2} d="M13 8L6 2V6H2V10H6V14Z" go={() => p.col < 2 && press(p, "right", narrow(p.id, (p.col + 1) as Col), "moved right.")} />
            </>
          )}
          {!phone && !p.wide && cols === 2 && <Tool name="Move to the other side" act="side" d="M1 8L6 3V6H10V3L15 8L10 13V10H6V13Z" go={() => press(p, "side", narrow(p.id, p.col ? 0 : 1), "on the other side.")} />}
          {!phone && (
            <button data-do="wide" onClick={() => press(p, "wide", p.wide ? narrow(p.id, p.col) : widen(p.id), p.wide ? "narrow again." : "full width.")}>
              {p.wide ? (cols === 3 ? "One column" : "Half width") : "Full width"}
            </button>
          )}
          {!phone && p.high && (
            <button data-do="fit" onClick={() => press(p, "wide", setHigh(p.id, undefined), "its own height again.")}>
              Fit height
            </button>
          )}
          {p.id !== FIXED && (
            <button data-do="hide" onClick={() => ((focus.current = ".arrange .btn"), turn(p.id, false))}>
              Hide
            </button>
          )}
        </div>
        {draft?.id === p.id && draft.hint && <p className="pull-hint">{draft.hint}</p>}
        {!phone && <span className="pull" data-side={!p.wide && p.col === cols - 1 ? "left" : "right"} aria-hidden="true" title="Pull to resize" onPointerDown={(e) => pull(e, p)} />}
      </div>
    );
  };
  const draw = (p: Place) => (
    <div key={p.id} className="box" data-id={p.id} data-high={p.high ? "" : undefined} style={{ "--p": value.phone.indexOf(p.id), "--high": p.high ? `${p.high}px` : undefined } as CSSProperties}>
      <div className="box-in" ref={(e) => void (e && (e.inert = edit))}>
        {has.get(p.id)}
      </div>
      {edit && tools(p)}
    </div>
  );

  const failed = (
    <p className="problem" role="alert">
      That didn’t save. Check your internet and try again.
    </p>
  );
  return (
    <>
      <div className="arrange" data-on={edit || undefined}>
        {!edit ? (
          <>
            <button className="more" onClick={() => choose.current?.showModal()}>
              Choose the boxes
            </button>
            <button
              className="more"
              onClick={() => {
                router.refresh(); // a moved box starts again from what the page brought, so bring the newest
                setEdit(true);
              }}
            >
              Arrange the boxes
            </button>
          </>
        ) : (
          <>
            <p>
              {phone ? "Hold the dots to move a box. Your computer keeps its own order." : `Drag a box to move it. Pull its corner to resize it.${cols === 3 ? " Smaller windows keep their own order." : ""}`}
              {hidden.length > 0 && <span className="put-back">Hidden: </span>}
              {hidden.map((p) => (
                <button key={p.id} className="link" onClick={() => turn(p.id, true)} aria-label={`Show ${BOXES[p.id]}`}>
                  {BOXES[p.id]}
                </button>
              ))}
            </p>
            <div className="row">
              <button className="btn" onClick={() => (stop.current?.(), setEdit(false))}>
                Done
              </button>
              <button
                className="btn plain"
                disabled={same(value, START)}
                onClick={() => {
                  const old = value;
                  save(() => START, "Everything is where it started.", true);
                  toast("Everything is where it started.", () => void change(() => old));
                }}
              >
                Start over
              </button>
            </div>
          </>
        )}
        {problem && failed}
        <p className="sr" aria-live="polite">
          {said}
        </p>
      </div>
      <dialog ref={choose} className="choose" aria-labelledby="chooseH">
        <h2 id="chooseH">Boxes on Today</h2>
        <p className="sub">Untick what you don’t need. It stays off on all your devices until you tick it again, and nothing in it gets lost.</p>
        <ul>
          {(Object.keys(BOXES) as BoxId[])
            .filter((id) => id !== FIXED)
            .map((id) => (
              <li key={id}>
                <label className="check">
                  <input type="checkbox" checked={!value.list.find((p) => p.id === id)?.off} onChange={(e) => (e.target.checked && restore((g) => g.box === id), turn(id, e.target.checked))} />
                  <span>
                    <Cold>{BOXES[id]}</Cold>
                    {SOMETIMES[id] && !has.has(id) && <small> {SOMETIMES[id]}</small>}
                  </span>
                </label>
              </li>
            ))}
        </ul>
        <p className="sub">The one with your daily list always stays.</p>
        {problem && failed}
        <div className="row">
          <button className="btn" onClick={() => choose.current?.close()}>
            Done
          </button>
          <button className="btn plain" disabled={!value.list.some((p) => p.off)} onClick={() => (restore((g) => !!g.box), save((l) => l.list.filter((p) => p.off).reduce((x, p) => show(p.id, true)(x), l), "Every box is back.", true))}>
            Bring all back
          </button>
        </div>
      </dialog>
      <div className="lists" ref={lists} data-arranging={edit || undefined} style={{ "--cols": [...cuts, 100].map((to, i) => `minmax(0, ${(to - (cuts[i - 1] ?? 0)).toFixed(2)}fr)`).join(" ") } as CSSProperties}>
        {bands.map((b, i) =>
          "wide" in b ? (
            <div key={`w${b.wide.id}`} className="band wide">
              {draw(b.wide)}
            </div>
          ) : (
            <div key={`b${i}`} className="band">
              {b.cols.map((c, n) => (
                <div key={n} className="column">
                  {c.map(draw)}
                </div>
              ))}
            </div>
          )
        )}
      </div>
      {line && <div className="drop-line" style={line} />}
    </>
  );
}

const Tool = ({ name, act, off, d, go }: { name: string; act: string; off?: boolean; d: string; go: () => void }) => (
  <button data-do={act} aria-label={name} title={name} aria-disabled={off || undefined} onClick={go}>
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d={d} fill="currentColor" />
    </svg>
  </button>
);
