"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from "react";
import { usePathname } from "next/navigation";
import { useArt, usePet } from "@/components/Face";
import { store, toast } from "@/lib/stage";
import { ART, MOST, readStickers, SHEETS, SQUAD, STICKERS, WORDS, type Sticker, type Stuck } from "@/lib/stickers";
import { useSave, type Saved } from "@/lib/useSave";

const openStore = store(false);
const useOpen = () => useSyncExternalStore(openStore.subscribe, openStore.get, openStore.server);
const KEPT = "dash-stickers"; // the last ones, so they're there before the answer comes

export function StickerButton() {
  const open = useOpen();
  return (
    <button className="sticker-button" aria-pressed={open} aria-label="Stickers" title="Stickers" onClick={() => openStore.set(!open)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 2H20Q22 2 22 4V14L14 22H4Q2 22 2 20V4Q2 2 4 2Z" fill="#fff" stroke="#22124d" strokeWidth="2" strokeLinejoin="round" />
        <path d="M12 17C7 13 5.500 11 6.500 8.500C7.500 6 11 6.500 12 9C13 6.500 16.500 6 17.500 8.500C18.500 11 17 13 12 17Z" fill="#ff4f9e" />
        <path d="M22 14H16Q14 14 14 16V22Z" fill="#ffd45c" stroke="#22124d" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

export function Stickers() {
  const [first, setFirst] = useState<Saved<Stuck> | null>(null);
  useEffect(() => {
    try {
      const kept = JSON.parse(localStorage.getItem(KEPT) ?? "null");
      if (kept) setFirst({ version: -1, value: readStickers(kept) });
    } catch {}
    fetch(`/api/fun/${STICKERS}`, { cache: "no-store", redirect: "manual" })
      .then(async (r) => {
        if (!r.ok) return;
        const { version, value } = await r.json();
        setFirst({ version, value: readStickers(value) });
      })
      .catch(() => undefined);
  }, []);
  const path = usePathname();
  useEffect(() => openStore.set(false), [path]);
  if (!first) return null;
  return first.version < 0 ? <Layer list={first.value.list} /> : <Book first={first} />;
}

function Book({ first }: { first: Saved<Stuck> }) {
  const { value, change, problem } = useSave(STICKERS, readStickers, first);
  const open = useOpen();
  useEffect(() => {
    try {
      localStorage.setItem(KEPT, JSON.stringify(value));
    } catch {}
  }, [value]);
  const edit = (f: (list: Sticker[]) => Sticker[]) => void change((x) => ({ ...x, list: f(x.list) }));
  return (
    <>
      <Layer list={value.list} edit={open ? edit : undefined} />
      {open && <Tray count={value.list.length} problem={problem} edit={edit} />}
    </>
  );
}

/* ---------- Where they are ---------- */
const root = () => document.querySelector<HTMLElement>(".dash");
const nameOf = (box: Element) => (box.classList.contains("scene") ? "scene" : box.getAttribute("aria-labelledby")!);
const boxes = () => [...document.querySelectorAll<HTMLElement>(".dash > .scene, .dash main section[aria-labelledby]")];
function boxOf(on: string): HTMLElement | null {
  return on === "page" ? root() : boxes().find((b) => nameOf(b) === on) ?? null;
}
interface Spot {
  x: number; // on the whole page
  y: number;
}
function spotOf(s: Sticker): Spot | null {
  const box = boxOf(s.on)?.getBoundingClientRect();
  const page = root()?.getBoundingClientRect();
  if (!box || !page || !box.width) return null;
  // On a narrow screen a sticker near the edge stays on the page.
  const x = Math.min(page.width - 18, Math.max(18, box.left - page.left + s.x * box.width));
  return { x, y: box.top - page.top + (s.low ? box.height - s.y : s.y) };
}
// The smallest box under this place, so the sticker moves along with it.
function stickTo({ x, y }: Spot): Pick<Sticker, "on" | "x" | "y" | "low"> {
  const page = root()!.getBoundingClientRect();
  const under = boxes()
    .map((b) => ({ b, r: b.getBoundingClientRect() }))
    .filter(({ r }) => x >= r.left - page.left && x <= r.right - page.left && y >= r.top - page.top && y <= r.bottom - page.top)
    .sort((a, b) => a.r.width * a.r.height - b.r.width * b.r.height)[0];
  const r = under?.r ?? page;
  const top = y - (r.top - page.top);
  const low = !!under && top > r.height / 2;
  return { on: under ? nameOf(under.b) : "page", x: +((x - (r.left - page.left)) / r.width).toFixed(4), y: Math.round(low ? r.height - top : top), low };
}

type Edit = (f: (list: Sticker[]) => Sticker[]) => void;
function Layer({ list, edit }: { list: Sticker[]; edit?: Edit }) {
  const path = usePathname();
  const mine = list.filter((s) => s.page === path);
  const key = JSON.stringify(mine);
  const [spots, setSpots] = useState<Record<string, Spot>>({});
  const [chosen, setChosen] = useState<string | null>(null);
  const [held, setHeld] = useState<(Spot & { id: string; turn: number; size: number }) | null>(null);
  const grab = useRef<{ how: "move" | "turn"; x: number; y: number; start: Spot & { id: string; turn: number; size: number }; now: Spot & { id: string; turn: number; size: number } } | null>(null);
  const latest = useRef(mine);
  latest.current = mine;

  // The boxes can grow, move or come later, for example when a list loads.
  useLayoutEffect(() => {
    let frame = 0;
    const place = () => {
      frame = 0;
      const next: Record<string, Spot> = {};
      for (const s of latest.current) {
        const at = spotOf(s);
        if (at) next[s.id] = { x: Math.round(at.x), y: Math.round(at.y) };
      }
      setSpots((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    const soon = () => (frame ||= requestAnimationFrame(place));
    place();
    const sizes = new ResizeObserver(soon);
    const watch = () => {
      if (root()) sizes.observe(root()!);
      boxes().forEach((b) => sizes.observe(b));
    };
    watch();
    const changes = new MutationObserver((all) => {
      if (all.every((m) => (m.target as Element).closest?.(".stickers, .bubble, .habits"))) return;
      watch();
      soon();
    });
    if (mine.length && root()) changes.observe(root()!, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      changes.disconnect();
    };
  }, [key, path]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!edit) setChosen(null);
  }, [edit]);
  useEffect(() => {
    if (edit) fresh.pick = setChosen;
    return () => void (fresh.pick = null);
  }, [edit]);

  function down(e: PointerEvent, s: Sticker, how: "move" | "turn") {
    if (!edit || !spots[s.id] || e.button) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const start = { ...spots[s.id], id: s.id, turn: s.turn, size: s.size };
    grab.current = { how, x: e.pageX, y: e.pageY, start, now: start };
    setChosen(s.id);
  }
  function move(e: PointerEvent) {
    const g = grab.current;
    if (!g) return;
    const [dx, dy] = [e.pageX - g.x, e.pageY - g.y];
    if (g.how === "move") g.now = { ...g.start, x: g.start.x + dx, y: g.start.y + dy };
    else {
      // The handle sits in the bottom right corner: going around turns it, going out makes it bigger.
      const page = root()!.getBoundingClientRect();
      const [cx, cy] = [g.start.x + page.left + scrollX, g.start.y + page.top + scrollY];
      const angle = (x: number, y: number) => (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
      const far = Math.hypot(e.pageX - cx, e.pageY - cy) / Math.max(12, Math.hypot(g.x - cx, g.y - cy));
      let turn = Math.round(g.start.turn + angle(e.pageX, e.pageY) - angle(g.x, g.y));
      if (Math.abs(((turn % 90) + 90) % 90) < 4) turn = Math.round(turn / 90) * 90;
      g.now = { ...g.start, turn, size: +Math.min(3, Math.max(0.5, g.start.size * far)).toFixed(2) };
    }
    setHeld(g.now);
  }
  function up() {
    const g = grab.current;
    grab.current = null;
    setHeld(null);
    if (!g || g.now === g.start) return;
    put(g.now);
  }
  function put(now: Spot & { id: string; turn: number; size: number }) {
    setSpots((all) => ({ ...all, [now.id]: { x: now.x, y: now.y } }));
    const to = stickTo(now);
    // The one you touched last lies on top.
    edit?.((all) => {
      const s = all.find((q) => q.id === now.id);
      return s ? [...all.filter((q) => q !== s), { ...s, ...to, turn: now.turn, size: now.size }] : all;
    });
  }
  function peel(s: Sticker) {
    setChosen(null);
    edit?.((all) => all.filter((q) => q.id !== s.id));
    toast("Peeled off.", () => edit?.((all) => [...all, s]));
  }
  function keys(e: KeyboardEvent, s: Sticker) {
    const at = spots[s.id];
    if (!at) return;
    const now = { ...at, id: s.id, turn: s.turn, size: s.size };
    const step = e.shiftKey ? 30 : 8;
    if (e.key === "ArrowLeft") now.x -= step;
    else if (e.key === "ArrowRight") now.x += step;
    else if (e.key === "ArrowUp") now.y -= step;
    else if (e.key === "ArrowDown") now.y += step;
    else if (e.key === "[") now.turn -= 10;
    else if (e.key === "]") now.turn += 10;
    else if (e.key === "+" || e.key === "=") now.size = Math.min(3, +(now.size + 0.1).toFixed(2));
    else if (e.key === "-") now.size = Math.max(0.5, +(now.size - 0.1).toFixed(2));
    else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      return peel(s);
    } else return;
    e.preventDefault();
    put(now);
  }

  return (
    <div className="stickers" data-edit={edit ? "" : undefined} aria-hidden={edit ? undefined : true}>
      {mine.map((s) => {
        const at = held?.id === s.id ? held : spots[s.id] && { ...spots[s.id], turn: s.turn, size: s.size };
        if (!at) return null;
        const on = !!edit && chosen === s.id;
        return (
          <div key={s.id} className="stuck" data-chosen={on ? "" : undefined} data-id={s.id} style={{ left: at.x, top: at.y, transform: `translate(-50%, -50%) rotate(${at.turn}deg)`, fontSize: `${at.size * 64}px` }}>
            {edit ? (
              <button
                className={`peel-in${fresh.id === s.id ? " slap" : ""}`}
                aria-label={`${label(s.what)}. Move it with the arrow keys, turn it with [ and ], and peel it off with Delete`}
                aria-pressed={on}
                onPointerDown={(e) => down(e, s, "move")}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
                onFocus={() => setChosen(s.id)}
                onKeyDown={(e) => keys(e, s)}
              >
                <Picture what={s.what} />
              </button>
            ) : (
              <Picture what={s.what} />
            )}
            {on && (
              <>
                <button className="peel" aria-label="Peel off" title="Peel off" onClick={() => peel(s)}>
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M2 2L10 10M10 2L2 10" />
                  </svg>
                </button>
                <span className="turn" title="Turn and resize" onPointerDown={(e) => down(e, s, "turn")} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M10 6A4 4 0 1 1 8 2.500M8 0.500V3.200H5.200" />
                  </svg>
                </span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
// The one that was just put on the page, so it lands with a little slap and is chosen.
const fresh: { id: string; pick: ((id: string) => void) | null } = { id: "", pick: null };

const label = (what: string) => (WORDS[what] ? WORDS[what][0] : what.startsWith("me-") ? "One of the squad" : `Sticker: ${what === "stick" ? "lightstick" : what === "cup" ? "trophy" : what === "tape" ? "cassette" : what}`);

function Picture({ what }: { what: string }) {
  const art = useArt();
  const pet = usePet();
  if (WORDS[what])
    return (
      <span className="sticker words-on" data-color={WORDS[what][1]}>
        {WORDS[what][0]}
      </span>
    );
  if (ART[what]) return <svg className="sticker" viewBox="0 0 64 64" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ART[what] }} />;
  const who = what.slice(3);
  const src = art.find((c) => c.id === who)?.src;
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img className="sticker one" src={src} alt="" draggable={false} />;
  if (pet?.faces[who]) return <svg className="sticker one asker" viewBox="-120 -248 240 262" aria-hidden="true" dangerouslySetInnerHTML={{ __html: pet.faces[who] }} />;
  return null;
}

/* ---------- The sheets ---------- */
function Tray({ count, problem, edit }: { count: number; problem: boolean; edit: Edit }) {
  const path = usePathname();
  const pet = usePet();
  const art = useArt();
  const days = pet?.closet?.days ?? 0;
  const squad = pet?.kind === "custom" ? art.map((c) => `me-${c.id}`) : pet?.kind === "squad" ? pet.crew.map((w) => `me-${w}`) : [];
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const leave = (e: globalThis.KeyboardEvent) => e.key === "Escape" && openStore.set(false);
    addEventListener("keydown", leave);
    return () => removeEventListener("keydown", leave);
  }, []);

  function add(what: string) {
    if (count >= MOST) return toast(`That’s ${MOST} stickers! Peel one off first.`);
    // In the middle of what you see above this tray, never two in the same place.
    const page = root()!.getBoundingClientRect();
    const room = Math.max(120, box.current!.getBoundingClientRect().top);
    const x = page.width / 2 + (Math.random() - 0.5) * Math.min(260, page.width * 0.5);
    const y = -page.top + room * (0.35 + Math.random() * 0.35);
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    fresh.id = id;
    edit((list) => [...list, { id, what, page: path, ...stickTo({ x, y }), turn: Math.round(Math.random() * 24 - 12), size: 1 }]);
    fresh.pick?.(id);
  }

  return (
    <aside ref={box} className="tray" aria-labelledby="trayH">
      <div className="tray-top">
        <div>
          <h2 id="trayH">Stickers</h2>
          <p>{problem ? "The last change isn’t saved. Check your internet." : "Tap one to stick it on this page, then drag it anywhere."}</p>
        </div>
        <button className="btn" onClick={() => openStore.set(false)}>
          Done
        </button>
      </div>
      <div className="sheets">
        {SHEETS.map((sheet) => {
          const open = days >= sheet.days;
          const has = sheet.has.flatMap((w) => (w === SQUAD ? squad : [w]));
          if (!has.length) return null;
          return (
            <section key={sheet.name} className="sheet" data-locked={open ? undefined : ""} aria-label={sheet.name}>
              <h3>
                {sheet.name}
                {!open && <span>{sheet.days - days === 1 ? "1 more full day" : `${sheet.days - days} more full days`}</span>}
              </h3>
              <div>
                {has.map((w) => (
                  <button key={w} disabled={!open} aria-label={open ? label(w) : `Locked: ${label(w)}`} onClick={() => add(w)}>
                    <Picture what={w} />
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </aside>
  );
}
