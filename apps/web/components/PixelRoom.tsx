"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import Link from "next/link";
import { useDash } from "@/components/Dash";
import { artReady } from "@/components/ArtPet";
import { useArt, usePet } from "@/components/Face";
import { Pixels, Sprite } from "@/components/Sprite";
import { smallGirl } from "@/lib/pixels";
import { RoomPhoto } from "@/components/RoomPhoto";
import { Note } from "@/components/Sounds";
import { depth, freeSpot, GLASS, hangPhoto, HEIGHT, inside, itemOf, ITEMS, readRoom, remember, ROOM, view, WALL, WIDTH, type Item, type Kind, type Placed, type Room } from "@/lib/room";
import { radio, useRadio, type OnAir } from "@/lib/sound";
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

export function PixelRoom({ first, fullDays, gifts, photo }: { first: Saved<Room>; fullDays: number; gifts: string[]; photo: string | null }) {
  useMemo(() => hangPhoto(photo), [photo]); // before anything here is drawn
  const { value: room, change: save, problem } = useSave(ROOM, readRoom, first);
  const month = useDash().day.slice(0, 7);
  const change = (edit: (r: Room) => Room) => save((r) => remember(month, edit(r))); // for the Memory shelf
  const dark = useDark();
  const air = useRadio();
  const [chosen, setChosen] = useState<string | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const picks = Math.max(0, fullDays - room.own.length);
  const has = (id: string) => room.own.includes(id) || gifts.includes(id) || !!itemOf(id)?.free;
  const at = room.placed.find((p) => p.id === chosen);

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
    <button className="btn plain" onClick={() => void radio(air ? "off" : "on")}>
      {air ? "Stop the music" : "Play music"}
    </button>
  );

  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <div className="room-top" ref={top} onKeyDown={nudge}>
        <Stage room={room} chosen={chosen} choose={setChosen} move={(p) => change(place(p))} />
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
              <RoomPhoto room={room} dark={dark} />
            </div>
            </>
          )}
        </div>
      </div>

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

function Stage({ room, chosen, choose, move }: { room: Room; chosen: string | null; choose: (id: string | null) => void; move: (p: Placed) => void }) {
  const { night, late, weather, fireworks } = useDash();
  const pet = usePet();
  const air = useRadio();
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
              style={{ ...where(p.x, p.y, i.w, i.h), zIndex: depth(p, placed), touchAction: chosen === p.id ? "none" : undefined }}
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
        {unit > 0 && <Residents asleep={asleep} air={asleep ? null : air} />}
        {dark && <div className="room-dark" />}
        {dark &&
          placed.map((p) => {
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

interface Spot {
  x: number;
  y: number;
  left: boolean; // looks to the left
  secs: number;
}
const TALL = 31;
const random = (low: number, high: number) => low + Math.random() * (high - low);

// Everyone who lives here. They walk around, dance to the radio, and stand still at night.
function Residents({ asleep, air }: { asleep: boolean; air: OnAir | null }) {
  const { party } = useDash();
  const pet = usePet();
  const art = useArt();
  const own = pet?.kind === "custom";
  const pictures = art.filter((c) => !c.off);
  const names = !pet ? [] : own ? pictures.map((c) => c.id) : pet.kind === "squad" ? pet.crew : ["pet"];
  const key = names.join();
  const [spots, setSpots] = useState<Record<string, Spot>>({});
  const [hop, setHop] = useState<{ who: string; n: number }>({ who: "", n: 0 });

  useEffect(() => {
    const list = key ? key.split(",") : [];
    // Next to each other at first, in two rows so nobody is hidden.
    setSpots(Object.fromEntries(list.map((who, i) => [who, { x: Math.round(14 + ((i + 0.5) * (WIDTH - 50)) / list.length), y: HEIGHT - (i % 2 ? 9 : 24), left: i % 2 > 0, secs: 0 }])));
  }, [key]);
  const music = !!air;
  useEffect(() => {
    const list = key ? key.split(",") : [];
    if (asleep || music || !list.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const who = list[Math.floor(Math.random() * list.length)];
      setSpots((s) => {
        const from = s[who];
        if (!from) return s;
        const x = Math.round(random(2, WIDTH - 26));
        const y = Math.round(random(WALL + 14, HEIGHT - 2));
        return { ...s, [who]: { x, y, left: x < from.x, secs: Math.hypot(x - from.x, y - from.y) / 16 } };
      });
    }, 2600);
    return () => clearInterval(timer);
  }, [key, asleep, music]);

  return names.map((who, n) => {
    const spot = spots[who];
    if (!spot) return null;
    const src = pictures.find((c) => c.id === who)?.src;
    return (
      <button
        key={who}
        className="resident"
        data-who={who}
        data-asleep={asleep ? "" : undefined}
        tabIndex={-1}
        aria-hidden="true"
        style={{ left: `calc(var(--u) * ${spot.x})`, top: `calc(var(--u) * ${spot.y - TALL})`, zIndex: spot.y * 2 + 10, transitionDuration: `${spot.secs}s` }}
        onClick={() => setHop({ who, n: hop.n + 1 })}
      >
        <span className={`${spot.left ? "flipped " : ""}${asleep ? "" : "walks"}`} key={`${spot.x},${spot.y}`} style={{ "--steps": Math.max(1, Math.round(spot.secs / 0.36)) * (spot.secs ? 1 : 0) } as CSSProperties}>
          <span className={hop.who === who ? "hops" : undefined} key={hop.who === who ? hop.n : 0}>
            <Dancer air={air} odd={n % 2 > 0} key={air?.start ?? 0}>
              {src ? <Mini src={src} who={who} party={party} /> : pet?.kind === "squad" ? <Girl who={who} asleep={asleep} party={party} /> : <svg viewBox="-130 -250 260 262" className="asker" dangerouslySetInnerHTML={{ __html: pet!.drawing }} />}
            </Dancer>
          </span>
        </span>
        {asleep && <b className="room-z">z</b>}
        {hop.who === who && !asleep && <b className="heart" key={hop.n} />}
      </button>
    );
  });
}
// Starts in the middle of its move, so everyone is on the beat no matter when they join.
function Dancer({ air, odd, children }: { air: OnAir | null; odd: boolean; children: ReactNode }) {
  const [late] = useState(() => (air ? ((performance.now() - air.start) / 1000 + (odd ? air.beat : 0)) % (air.beat * 2) : 0));
  return (
    <span className={`dancer${air ? " dances" : ""}`} style={air ? { animationDuration: `${air.beat * 2}s`, animationDelay: `${-late}s` } : undefined}>
      {children}
    </span>
  );
}
function Girl({ who, asleep, party }: { who: string; asleep: boolean; party: boolean }) {
  const picture = useMemo(() => smallGirl(who, asleep, party), [who, asleep, party]);
  return <Pixels picture={picture} />;
}

// Your own picture as pixel art: tiny, with hard edges, and shown big again.
function Mini({ src, who, party }: { src: string; who: string; party: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const part = useArt().find((c) => c.id === who);
  const latest = useRef(part);
  latest.current = part;
  useEffect(() => {
    let gone = false;
    const img = new Image();
    img.onload = async () => {
      // With a party hat the picture is 30% taller.
      const dressed = party && latest.current ? await artReady().then(() => window.PetArt?.dress(img, latest.current!, { party: true }), () => undefined) : undefined;
      const c = canvas.current;
      if (gone || !c) return;
      const from = dressed ?? img;
      const high = Math.round(TALL * 2 * (dressed ? 1.3 : 1));
      const wide = Math.max(1, Math.round((high * (dressed?.width ?? img.naturalWidth)) / (dressed?.height ?? img.naturalHeight)));
      if (dressed) c.dataset.hat = "";
      else delete c.dataset.hat;
      Object.assign(c, { width: wide, height: high });
      const g = c.getContext("2d")!;
      g.imageSmoothingQuality = "high";
      g.drawImage(from, 0, 0, wide, high);
      const dots = g.getImageData(0, 0, wide, high);
      for (let i = 0; i < dots.data.length; i += 4) {
        const a = dots.data[i + 3];
        dots.data[i + 3] = a > 110 ? 255 : 0;
      }
      g.putImageData(dots, 0, 0);
    };
    img.src = src;
    return () => void (gone = true);
  }, [src, party]);
  return <canvas ref={canvas} className="mini" />;
}
