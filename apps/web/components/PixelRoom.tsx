"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useDash } from "@/components/Dash";
import { useArt, usePet } from "@/components/Face";
import { Pixels, Sprite } from "@/components/Sprite";
import { smallGirl } from "@/lib/pixels";
import { depth, HEIGHT, inside, itemOf, ITEMS, readRoom, ROOM, WALL, WIDTH, type Item, type Kind, type Placed, type Room } from "@/lib/room";
import { toast } from "@/lib/stage";
import { useSave, type Saved } from "@/lib/useSave";

const GROUPS: { name: string; has: (i: Item) => boolean }[] = [
  { name: "Lights", has: (i) => !!i.glow && !i.gift && ["lamp", "neon", "strings", "disco", "lava", "lantern"].includes(i.id) },
  { name: "Furniture", has: (i) => i.kind === "floor" && !i.gift && i.id !== "lamp" },
  { name: "Walls", has: (i) => i.kind === "wall" && !i.glow },
  { name: "Little things", has: (i) => i.kind === "small" && !i.gift && !i.glow },
  { name: "Rugs", has: (i) => i.kind === "rug" },
  { name: "Wallpapers and floors", has: (i) => i.kind === "paper" || i.kind === "ground" },
];
const many = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;
const isSurface = (k: Kind): k is "paper" | "ground" => k === "paper" || k === "ground";
const place = (p: Placed) => (r: Room): Room => ({ ...r, placed: [...r.placed.filter((q) => q.id !== p.id), p] });
const putAway = (id: string) => (r: Room): Room => ({ ...r, placed: r.placed.filter((q) => q.id !== id) });

export function PixelRoom({ first, fullDays, gifts }: { first: Saved<Room>; fullDays: number; gifts: string[] }) {
  const { value: room, change, problem } = useSave(ROOM, readRoom, first);
  const [chosen, setChosen] = useState<string | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const picks = Math.max(0, fullDays - room.own.length);
  const has = (id: string) => room.own.includes(id) || gifts.includes(id);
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
    return change(place({ id: i.id, ...inside(i, ...i.at), flip: false }));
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
            <p>
              {picks ? <b>{`You have ${many(picks, "pick")}. Choose something below!`}</b> : <b>Finish everything on your list for a day to pick something new.</b>}
              <span className="sub">{` ${many(fullDays, "full day")} so far.`}</span>
            </p>
          )}
        </div>
      </div>

      {[{ name: "Gifts from letters", has: (i: Item) => !!i.gift }, ...GROUPS].map((g) => (
        <section key={g.name} className="panel" aria-labelledby={`shop-${g.name.split(" ")[0]}`}>
          <h2 id={`shop-${g.name.split(" ")[0]}`}>{g.name}</h2>
          <ul className="shop">
            {ITEMS.filter(g.has).map((i) => {
              const mine = has(i.id);
              const inUse = room.placed.some((p) => p.id === i.id) || room.paper === i.id || room.ground === i.id;
              const text = mine ? (inUse ? "Put away" : "Use") : i.gift ? i.gift : picks ? "Pick" : "";
              return (
                <li key={i.id} data-mine={mine ? "" : undefined}>
                  <div className="thing" style={{ "--w": i.w + 2 } as CSSProperties}>
                    {isSurface(i.kind) ? <i className="swatch" style={{ background: i.art }} /> : <Sprite item={i.id} />}
                  </div>
                  <b>{i.name}</b>
                  {mine || (!i.gift && picks) ? (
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

function Stage({ room, chosen, choose, move }: { room: Room; chosen: string | null; choose: (id: string | null) => void; move: (p: Placed) => void }) {
  const { night, weather } = useDash();
  const pet = usePet();
  const box = useRef<HTMLDivElement>(null);
  const [unit, setUnit] = useState(0); // screen pixels in one room pixel, always whole
  const [held, setHeld] = useState<Placed | null>(null);
  const grab = useRef<{ x: number; y: number; from: Placed; to: Placed; moved: boolean } | null>(null);
  const dark = night || !!pet?.bed?.tucked;
  // The same rule as in Scene: a bedtime decides, or the dark when there's none.
  const asleep = !!pet && (pet.bed ? pet.bed.tucked || pet.bed.phase === "asleep" : night);

  useEffect(() => {
    const outer = box.current!.parentElement!;
    const fit = () => setUnit(Math.max(1, Math.min(6, Math.floor(outer.clientWidth / WIDTH))));
    const watch = new ResizeObserver(fit);
    watch.observe(outer);
    fit();
    return () => watch.disconnect();
  }, []);

  const placed = held ? room.placed.map((p) => (p.id === held.id ? held : p)) : room.placed;
  const dragged = useRef(false); // the click that ends a drag doesn't count
  const down = (e: PointerEvent) => {
    dragged.current = false;
    // Also when someone is standing in front of it.
    const id = document.elementsFromPoint(e.clientX, e.clientY).map((el) => el.closest<HTMLElement>(".in-room")?.dataset.id).find(Boolean);
    const p = placed.find((q) => q.id === id);
    // A finger can only drag what's chosen, so the page still scrolls.
    if (!p || e.button || (e.pointerType !== "mouse" && chosen !== p.id)) return;
    grab.current = { x: e.clientX, y: e.clientY, from: p, to: p, moved: false };
  };
  const drag = (e: PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const dx = (e.clientX - g.x) / unit;
    const dy = (e.clientY - g.y) / unit;
    if (!g.moved && Math.hypot(dx, dy) * unit < 5) return;
    if (!g.moved) {
      choose(g.from.id);
      box.current!.setPointerCapture(e.pointerId);
    }
    g.moved = dragged.current = true;
    g.to = { ...g.from, ...inside(itemOf(g.from.id)!, g.from.x + dx, g.from.y + dy) };
    setHeld(g.to);
  };
  const drop = () => {
    if (grab.current?.moved) move(grab.current.to);
    grab.current = null;
    setHeld(null);
  };
  const where = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: `calc(var(--u) * ${x - 1})`, top: `calc(var(--u) * ${y - 1})`, width: `calc(var(--u) * ${w + 2})`, height: `calc(var(--u) * ${h + 2})` });

  return (
    <div className="room-box">
      <div ref={box} className="room" data-dark={dark ? "" : undefined} data-chosen={chosen ? "" : undefined} style={{ "--u": `${unit}px`, visibility: unit ? undefined : "hidden" } as CSSProperties} onPointerDown={down} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop} onClick={(e) => e.target === e.currentTarget && !dragged.current && choose(null)}>
        <div className="room-wall" style={{ background: room.paper ? itemOf(room.paper)!.art : undefined }} />
        <div className="room-floor" style={{ background: room.ground ? itemOf(room.ground)!.art : undefined }} />
        <Window night={night} falls={weather?.falls ?? null} />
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
            </button>
          );
        })}
        {unit > 0 && <Residents asleep={asleep} />}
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

// Shows the real sky: day or night, rain or snow.
function Window({ night, falls }: { night: boolean; falls: "snow" | "rain" | null }) {
  return (
    <svg className="room-window" viewBox="0 0 34 30" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#22124d" d="M0 0h34v30h-34z" />
      <path fill="#fff" d="M1 1h32v26h-32z" />
      <path fill={night ? "#2a1c6b" : falls ? "#b9c9e6" : "#8fdcff"} d="M3 3h13v22h-13zM18 3h13v22h-13z" />
      {night ? <path fill="#ffe9a8" d="M23 6h4v1h1v4h-1v1h-4v-1h2v-1h1v-2h-1v-1h-2zM6 8h1v1h-1zM12 5h1v1h-1zM9 13h1v1h-1zM20 15h1v1h-1z" /> : !falls && <path fill="#fff" d="M5 9h6v2h-6zM6 8h3v1h-3zM21 13h7v2h-7zM23 12h3v1h-3z" />}
      <path fill={night ? "#1b1147" : "#8ea2d8"} d="M3 19h4v6h-4zM8 16h4v9h-4zM13 21h3v4h-3zM18 18h5v7h-5zM24 20h3v5h-3zM28 15h3v10h-3z" />
      {falls && (
        <g className={falls} fill={falls === "snow" ? "#fff" : "#4f7fd0"}>
          {[...Array(14)].map((_, i) => (
            <rect key={i} x={3 + ((i * 11) % 27) + (3 + ((i * 11) % 27) > 14 ? 2 : 0)} y={3 + ((i * 7) % 20)} width="1" height={falls === "snow" ? 1 : 2} />
          ))}
        </g>
      )}
      <path fill="#fff" d="M0 27h34v2h-34z" />
      <path fill="#22124d" d="M0 29h34v1h-34z" />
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

// Everyone who lives here. They walk around, and stand still at night.
function Residents({ asleep }: { asleep: boolean }) {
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
    setSpots(Object.fromEntries(list.map((who, i) => [who, { x: Math.round(12 + ((i + 0.5) * 112) / list.length), y: i % 2 ? 95 : 84, left: i % 2 > 0, secs: 0 }])));
    if (asleep || !list.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const who = list[Math.floor(Math.random() * list.length)];
      setSpots((s) => {
        const from = s[who];
        if (!from) return s;
        const x = Math.round(random(2, WIDTH - 26));
        const y = Math.round(random(WALL + 14, HEIGHT - 2));
        return { ...s, [who]: { x, y, left: x < from.x, secs: Math.hypot(x - from.x, y - from.y) / 14 } };
      });
    }, 2600);
    return () => clearInterval(timer);
  }, [key, asleep]);

  return names.map((who) => {
    const spot = spots[who];
    if (!spot) return null;
    const src = pictures.find((c) => c.id === who)?.src;
    return (
      <button
        key={who}
        className="resident"
        tabIndex={-1}
        aria-hidden="true"
        style={{ left: `calc(var(--u) * ${spot.x})`, top: `calc(var(--u) * ${spot.y - TALL})`, zIndex: spot.y * 2 + 10, transitionDuration: `${spot.secs}s` }}
        onClick={() => setHop({ who, n: hop.n + 1 })}
      >
        <span className={`${spot.left ? "flipped " : ""}${asleep ? "" : "walks"}`} key={`${spot.x},${spot.y}`} style={{ "--steps": Math.max(1, Math.round(spot.secs / 0.36)) * (spot.secs ? 1 : 0) } as CSSProperties}>
          <span className={hop.who === who ? "hops" : undefined} key={hop.who === who ? hop.n : 0}>
            {src ? <Mini src={src} /> : pet?.kind === "squad" ? <Girl who={who} asleep={asleep} /> : <svg viewBox="-130 -250 260 262" className="asker" dangerouslySetInnerHTML={{ __html: pet!.drawing }} />}
          </span>
        </span>
        {asleep && <b className="room-z">z</b>}
        {hop.who === who && !asleep && <b className="heart" key={hop.n} />}
      </button>
    );
  });
}
function Girl({ who, asleep }: { who: string; asleep: boolean }) {
  const picture = useMemo(() => smallGirl(who, asleep), [who, asleep]);
  return <Pixels picture={picture} />;
}

// Your own picture as pixel art: tiny, with hard edges, and shown big again.
function Mini({ src }: { src: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let gone = false;
    const img = new Image();
    img.onload = () => {
      const c = canvas.current;
      if (gone || !c) return;
      const high = TALL * 2;
      const wide = Math.max(1, Math.round((high * img.naturalWidth) / img.naturalHeight));
      Object.assign(c, { width: wide, height: high });
      const g = c.getContext("2d")!;
      g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, wide, high);
      const dots = g.getImageData(0, 0, wide, high);
      for (let i = 0; i < dots.data.length; i += 4) {
        const a = dots.data[i + 3];
        dots.data[i + 3] = a > 110 ? 255 : 0;
      }
      g.putImageData(dots, 0, 0);
    };
    img.src = src;
    return () => void (gone = true);
  }, [src]);
  return <canvas ref={canvas} className="mini" />;
}
