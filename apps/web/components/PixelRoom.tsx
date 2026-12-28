"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import Link from "next/link";
import { useDash } from "@/components/Dash";
import { usePet } from "@/components/Face";
import { Residents, type Now } from "@/components/Residents";
import { RoomPhoto } from "@/components/RoomPhoto";
import { Sprite } from "@/components/Sprite";
import { Note } from "@/components/Sounds";
import { depth, freeSpot, GLASS, hangPhoto, HEIGHT, inside, itemOf, ITEMS, readRoom, remember, ROOM, view, WALL, WIDTH, type Item, type Kind, type Placed, type Room } from "@/lib/room";
import { guests } from "@/lib/parties";
import { WorldRadio } from "@/components/WorldRadio";
import { stopLive, useLive, useMusic } from "@/lib/liveRadio";
import { radio, useRadio } from "@/lib/sound";
import { toast } from "@/lib/stage";
import { useSave, type Saved } from "@/lib/useSave";

const GROUPS: { name: string; has: (i: Item) => boolean }[] = [
  { name: "Lights", has: (i) => !!i.glow && !i.gift && !i.prize && ["lamp", "neon", "strings", "disco", "lava", "lantern"].includes(i.id) },
  { name: "Furniture", has: (i) => i.kind === "floor" && !i.gift && i.id !== "lamp" },
  { name: "Walls", has: (i) => i.kind === "wall" && !i.glow && !i.free },
  { name: "Little things", has: (i) => i.kind === "small" && !i.gift && !i.prize && !i.glow && !i.free },
  { name: "Rugs", has: (i) => i.kind === "rug" },
  { name: "Wallpapers and floors", has: (i) => i.kind === "paper" || i.kind === "ground" },
];
const many = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;
const isSurface = (k: Kind): k is "paper" | "ground" => k === "paper" || k === "ground";
const place = (p: Placed) => (r: Room): Room => ({ ...r, placed: [...r.placed.filter((q) => q.id !== p.id), p] });
const putAway = (id: string) => (r: Room): Room => ({ ...r, placed: r.placed.filter((q) => q.id !== id) });

export function PixelRoom({ first, fullDays, gifts, photo, names }: { first: Saved<Room>; fullDays: number; gifts: string[]; photo: string | null; names: Record<string, string> }) {
  useMemo(() => hangPhoto(photo), [photo]); // before anything here is drawn
  const { value: room, change: save, problem } = useSave(ROOM, readRoom, first);
  const { day, cake, nauryz } = useDash();
  const month = day.slice(0, 7);
  const change = (edit: (r: Room) => Room) => save((r) => remember(month, edit(r))); // for the Memory shelf
  const dark = useDark();
  const air = useRadio();
  const live = useLive();
  const [dial, setDial] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [now, setNow] = useState<Now | null>(null); // what someone in the room is doing
  const bar = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const picks = Math.max(0, fullDays - room.own.length);
  const has = (id: string) => room.own.includes(id) || gifts.includes(id) || !!itemOf(id)?.free;
  const at = room.placed.find((p) => p.id === chosen);
  // A cake or a table full of baursak, only on such a day.
  const extra = useMemo(() => guests(room.placed, { cake: !!cake, nauryz }), [room.placed, cake, nauryz]);

  // Puts it in the room (or on the wall, or all over it).
  const use = (i: Item) => {
    if (isSurface(i.kind)) {
      const kind = i.kind;
      return change((r) => ({ ...r, [kind]: r[kind] === i.id ? "" : i.id }));
    }
    if (room.placed.some((p) => p.id === i.id)) {
      setChosen(null);
      return change(putAway(i.id));
    }
    setChosen(i.id);
    top.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    return change((r) => place({ id: i.id, ...freeSpot(i, r.placed), flip: false })(r));
  };
  const pick = (i: Item) => {
    if (!picks) return;
    change((r) => (r.own.includes(i.id) || r.own.length >= fullDays ? r : { ...r, own: [...r.own, i.id] }));
    use(i);
    toast(`${i.name} is yours`, () => {
      setChosen(null);
      change((r) => ({ ...putAway(i.id)(r), own: r.own.filter((id) => id !== i.id), paper: r.paper === i.id ? "" : r.paper, ground: r.ground === i.id ? "" : r.ground }));
    });
  };
  const nudge = (e: KeyboardEvent) => {
    const step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (!at || !step) return;
    e.preventDefault();
    change(place({ ...at, ...inside(itemOf(at.id)!, at.x + step[0], at.y + step[1]) }));
  };

  const music = (
    <>
      <button className="btn plain" onClick={() => (live ? stopLive() : void radio(air ? "off" : "on"))}>
        {air || live ? "Stop the music" : "Play music"}
      </button>
      <button className="btn plain" aria-expanded={dial} onClick={() => setDial(!dial)}>
        World radio
      </button>
    </>
  );

  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <div className="room-top" ref={top} onKeyDown={nudge}>
        <Stage room={room} extra={extra} names={names} tell={setNow} chosen={chosen} choose={setChosen} move={(p) => change(place(p))} />
        <p className="room-now">
          {now && (
            <span key={`${now.who}${now.text}`}>
              <b>{now.who}</b> {now.text}
            </span>
          )}
        </p>
        <div className="room-bar" ref={bar}>
          {at ? (
            <>
              <p>
                <b>{itemOf(at.id)!.name}</b>
                <span className="sub"> Drag it, or use the arrow keys.</span>
              </p>
              <div className="row">
                {at.id === "radio" && music}
                {at.id === "poster-space" && (
                  <Link className="btn plain" href="/space#photoH">
                    Read about it
                  </Link>
                )}
                <button className="btn plain" onClick={() => change(place({ ...at, flip: !at.flip }))}>
                  Flip
                </button>
                <button className="btn plain" onClick={() => (setChosen(null), change(putAway(at.id)))}>
                  Put away
                </button>
                <button className="btn" onClick={() => setChosen(null)}>
                  Done
                </button>
              </div>
            </>
          ) : (
            <>
            <p>
              {picks ? <b>{`You have ${many(picks, "pick")}. Choose something below!`}</b> : <b>Finish everything on your list for a day to pick something new.</b>}
              <span className="sub">{` ${many(fullDays, "full day")} so far.`}</span>
            </p>
            <div className="row">
              {music}
              <RoomPhoto room={{ ...room, placed: [...room.placed, ...extra] }} dark={dark} />
            </div>
            </>
          )}
        </div>
      </div>
      {dial && <WorldRadio />}

      {[{ name: "Gifts from letters", has: (i: Item) => !!i.gift }, { name: "Plushies from the claw machine", has: (i: Item) => !!i.prize }, { name: "Came with the room", has: (i: Item) => !!i.free }, ...GROUPS].map((g) => (
        <section key={g.name} className="panel" aria-labelledby={`shop-${g.name.split(" ")[0]}`}>
          <h2 id={`shop-${g.name.split(" ")[0]}`}>{g.name}</h2>
          <ul className="shop">
            {ITEMS.filter(g.has).map((i) => {
              const mine = has(i.id);
              const inUse = room.placed.some((p) => p.id === i.id) || room.paper === i.id || room.ground === i.id;
              const text = mine ? (inUse ? "Put away" : "Use") : i.gift ? i.gift : i.prize ? "Not caught yet" : picks ? "Pick" : "";
              return (
                <li key={i.id} data-mine={mine ? "" : undefined}>
                  <div className="thing" style={{ "--w": i.w + 2 } as CSSProperties}>
                    {isSurface(i.kind) ? <i className="swatch" style={{ background: i.art }} /> : <Sprite item={i.id} />}
                  </div>
                  <b>{i.name}</b>
                  {mine || (!i.gift && !i.prize && picks) ? (
                    <button className={`btn${mine ? " plain" : ""}`} onClick={() => (mine ? use(i) : pick(i))} aria-label={`${text}: ${i.name}`}>
                      {text}
                    </button>
                  ) : (
                    text && <span className="sub">{text}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

const useDark = () => {
  const { late } = useDash();
  return !!usePet()?.bed?.tucked || late;
};

function Stage({ room, extra, names, tell, chosen, choose, move }: { room: Room; extra: Placed[]; names: Record<string, string>; tell: (now: Now | null) => void; chosen: string | null; choose: (id: string | null) => void; move: (p: Placed) => void }) {
  const { night, late, weather, fireworks } = useDash();
  const pet = usePet();
  const air = useMusic();
  const box = useRef<HTMLDivElement>(null);
  const [unit, setUnit] = useState(0); // screen pixels in one room pixel, always whole
  const [held, setHeld] = useState<Placed | null>(null);
  const grab = useRef<{ x: number; y: number; from: Placed; to: Placed; moved: boolean; scroll: number } | null>(null);
  const roll = useRef(0);
  const dark = useDark();
  // The same rule as in Scene: a bedtime decides, or the dark when there's none. Music
  // and New Year's Eve keep them up, but not when you've gone to sleep.
  const asleep = !!pet && (pet.bed?.tucked || (!air && !fireworks && (pet.bed ? pet.bed.phase === "asleep" : late)));

  useEffect(() => {
    const outer = box.current!.parentElement!;
    const fit = () => setUnit(Math.max(2, Math.min(6, Math.floor(outer.clientWidth / WIDTH))));
    const watch = new ResizeObserver(fit);
    watch.observe(outer);
    fit();
    return () => watch.disconnect();
  }, []);

  // A phone sees a part of the room, first the middle.
  const middle = useRef(false);
  useEffect(() => {
    if (!unit || middle.current) return;
    middle.current = true;
    const outer = box.current!.parentElement!;
    outer.scrollLeft = (outer.scrollWidth - outer.clientWidth) / 2;
  }, [unit]);
  // The chosen one can be out of sight there.
  useEffect(() => {
    const outer = box.current?.parentElement;
    const el = chosen && outer?.querySelector<HTMLElement>(`.in-room[data-id="${chosen}"]`);
    if (!outer || !el || grab.current) return;
    const [a, b] = [outer.getBoundingClientRect(), el.getBoundingClientRect()];
    if (b.left < a.left || b.right > a.right) outer.scrollBy({ left: (b.left + b.right - a.left - a.right) / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [chosen, room]);
  useEffect(() => () => cancelAnimationFrame(roll.current), []);

  const placed = held ? room.placed.map((p) => (p.id === held.id ? held : p)) : room.placed;
  const all = useMemo(() => [...placed, ...extra], [placed, extra]);
  const dragged = useRef(false); // the click that ends a drag doesn't count
  const down = (e: PointerEvent) => {
    dragged.current = false;
    // Also when someone is standing in front of it.
    const id = document.elementsFromPoint(e.clientX, e.clientY).map((el) => el.closest<HTMLElement>(".in-room")?.dataset.id).find(Boolean);
    const p = placed.find((q) => q.id === id);
    // A finger can only drag what's chosen, so the page still scrolls.
    if (!p || e.button || (e.pointerType !== "mouse" && chosen !== p.id)) return;
    grab.current = { x: e.clientX, y: e.clientY, from: p, to: p, moved: false, scroll: box.current!.parentElement!.scrollLeft };
  };
  const drag = (e: PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const outer = box.current!.parentElement!;
    const dx = (e.clientX - g.x + outer.scrollLeft - g.scroll) / unit;
    const dy = (e.clientY - g.y) / unit;
    if (!g.moved && Math.hypot(dx, dy) * unit < 5) return;
    if (!g.moved) {
      choose(g.from.id);
      box.current!.setPointerCapture(e.pointerId);
    }
    g.moved = dragged.current = true;
    g.to = { ...g.from, ...inside(itemOf(g.from.id)!, g.from.x + dx, g.from.y + dy) };
    setHeld(g.to);
    // Near the edge the room moves along.
    cancelAnimationFrame(roll.current);
    const { left, right } = outer.getBoundingClientRect();
    const x = e.clientX;
    const by = x < left + 40 ? -4 : x > right - 40 ? 4 : 0;
    const step = () => {
      const was = outer.scrollLeft;
      outer.scrollLeft += by;
      if (grab.current !== g || outer.scrollLeft === was) return;
      g.to = { ...g.to, ...inside(itemOf(g.from.id)!, g.from.x + (x - g.x + outer.scrollLeft - g.scroll) / unit, g.to.y) };
      setHeld(g.to);
      roll.current = requestAnimationFrame(step);
    };
    if (by) roll.current = requestAnimationFrame(step);
  };
  const drop = () => {
    cancelAnimationFrame(roll.current);
    if (grab.current?.moved) move(grab.current.to);
    grab.current = null;
    setHeld(null);
  };
  const where = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: `calc(var(--u) * ${x - 1})`, top: `calc(var(--u) * ${y - 1})`, width: `calc(var(--u) * ${w + 2})`, height: `calc(var(--u) * ${h + 2})` });

  return (
    <div className="room-box">
      <div ref={box} className="room" data-dark={dark ? "" : undefined} data-chosen={chosen ? "" : undefined} style={{ "--u": `${unit}px`, "--wide": WIDTH, "--high": HEIGHT, "--wall": WALL, visibility: unit ? undefined : "hidden" } as CSSProperties} onPointerDown={down} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop} onClick={(e) => e.target === e.currentTarget && !dragged.current && choose(null)}>
        <div className="room-wall" style={{ background: room.paper ? itemOf(room.paper)!.art : undefined }} />
        <div className="room-floor" style={{ background: room.ground ? itemOf(room.ground)!.art : undefined }} />
        <Window night={night} falls={weather?.falls ?? null} fireworks={fireworks} />
        {placed.map((p) => {
          const i = itemOf(p.id)!;
          return (
            <button
              key={p.id}
              className="in-room"
              data-id={p.id}
              aria-pressed={chosen === p.id}
              aria-label={i.name}
              style={{ ...where(p.x, p.y, i.w, i.h), zIndex: depth(p, all), touchAction: chosen === p.id ? "none" : undefined }}
              onClick={() => choose(p.id)}
            >
              <span className={p.flip ? "flipped" : undefined}>
                <Sprite item={p.id} />
              </span>
              {p.id === "radio" && air && (
                <i className="tunes" key={air.start} style={{ "--beat": `${air.beat}s` } as CSSProperties}>
                  <Note />
                  <Note />
                </i>
              )}
            </button>
          );
        })}
        {extra.map((p) => (
          <div key={p.id} className="in-room" role="img" aria-label={itemOf(p.id)!.name} data-guest={p.id} style={{ ...where(p.x, p.y, itemOf(p.id)!.w, itemOf(p.id)!.h), zIndex: depth(p, all), pointerEvents: "none" }}>
            <span>
              <Sprite item={p.id} />
            </span>
          </div>
        ))}
        {unit > 0 && <Residents asleep={asleep} air={asleep ? null : air} placed={all} names={names} tell={tell} />}
        {dark && <div className="room-dark" />}
        {dark &&
          all.map((p) => {
            const glow = itemOf(p.id)!.glow;
            if (!glow) return null;
            const [color, gx, gy, size, high = size] = glow;
            const x = p.flip ? itemOf(p.id)!.w - gx : gx;
            return <i key={p.id} className="lamp-glow" style={{ ...where(p.x + x - size, p.y + gy - high, size * 2, high * 2), background: `radial-gradient(closest-side, ${color}, ${color}66 38%, transparent)` }} />;
          })}
      </div>
    </div>
  );
}

// Shows the real sky. Snow and rain move, and fireworks go off one by one.
function Window({ night, falls, fireworks }: { night: boolean; falls: "snow" | "rain" | null; fireworks: boolean }) {
  return (
    <svg className="room-window" style={{ left: `calc(var(--u) * ${GLASS.x})`, top: `calc(var(--u) * ${GLASS.y})` }} viewBox="0 0 34 30" shapeRendering="crispEdges" aria-hidden="true">
      {view({ night, falls, fireworks }).map(({ color, d, moves }, i) => (
        <path key={i} fill={color} d={d} className={moves} style={moves === "room-pop" ? { animationDelay: `${i * -0.9}s` } : undefined} />
      ))}
    </svg>
  );
}
