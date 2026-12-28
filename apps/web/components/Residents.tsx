"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { artReady } from "@/components/ArtPet";
import { useDash } from "@/components/Dash";
import { useArt, useMembers, usePet } from "@/components/Face";
import { Note } from "@/components/Sounds";
import { Pixels, Sprite } from "@/components/Sprite";
import { nameOf } from "@/lib/chat";
import { smallGirl } from "@/lib/pixels";
import { HEIGHT, itemOf, WALL, WIDTH, type Placed } from "@/lib/room";
import type { Hat } from "@/lib/parties";
import { BLANKET, isParty, placesIn, saysOf, TALL, type Place } from "@/lib/roomLife";
import type { OnAir } from "@/lib/sound";

interface Spot {
  x: number;
  y: number;
  left: boolean; // looks to the left
  secs: number;
  on?: string; // the place they go to, or are at
  there?: boolean;
  line?: number;
  free: number; // when they do something else
}
type Spots = Record<string, Spot>;
export interface Now {
  who: string;
  text: string;
}
const random = (low: number, high: number) => low + Math.random() * (high - low);
const any = <T,>(list: T[]): T | undefined => list[Math.floor(Math.random() * list.length)];
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const onFloor = (y: number) => Math.min(HEIGHT - 2, Math.max(WALL + 14, y));

// Everyone who lives here. They walk around, use the furniture, play and dance when
// there's music, and look for a place to sleep at night.
export function Residents({ asleep, air, placed, names, tell }: { asleep: boolean; air: OnAir | null; placed: Placed[]; names: Record<string, string>; tell: (now: Now | null) => void }) {
  const { party, cake, nauryz } = useDash();
  const hat: Hat = nauryz ? "nauryz" : party || cake ? "party" : null;
  const pet = usePet();
  const art = useArt();
  const members = useMembers();
  const pictures = art.filter((c) => !c.off);
  const list = members.map((m) => m.who);
  const key = list.join();
  const places = useMemo(() => placesIn(placed), [placed]);
  const [spots, setSpots] = useState<Spots>({});
  const [hop, setHop] = useState<{ who: string; n: number }>({ who: "", n: 0 });
  const music = !!air;
  const latest = useRef({ places, spots, asleep, quiet: 0 });
  Object.assign(latest.current, { places, spots, asleep });
  const said = useRef(tell);
  said.current = tell;
  const nameIn = useRef<(who: string) => string>(() => "");
  nameIn.current = (who) => {
    const m = members.find((x) => x.who === who);
    return who === "pet" || !m ? "Your pet" : nameOf({ names }, m.n);
  };

  const lineOf = (who: string, s: Spot | undefined, sleeps: boolean): Now => {
    const place = s?.there && latest.current.places.find((p) => p.key === s.on);
    return { who: nameIn.current(who), text: place ? saysOf(place, sleeps, s.line) : sleeps ? "is asleep, standing up. It’s a talent." : "is just walking around." };
  };
  const speak = useRef(lineOf);
  speak.current = lineOf;

  // The big moments: they come in, they go to bed, the music starts.
  const before = useRef({ key: "", asleep: false, music: false });
  useEffect(() => {
    const crew = key ? key.split(",") : [];
    if (!crew.length) return;
    const came = before.current.key !== key;
    const changed = before.current.asleep !== asleep || before.current.music !== music;
    before.current = { key, asleep, music };
    if (!came && !changed) return;
    setSpots((old) => {
      const open = latest.current.places;
      const now = Date.now();
      // Next to each other at first, in two rows so nobody is hidden.
      const next: Spots = came ? Object.fromEntries(crew.map((who, i) => [who, { x: Math.round(14 + ((i + 0.5) * (WIDTH - 50)) / crew.length), y: HEIGHT - (i % 2 ? 9 : 24), left: i % 2 > 0, secs: 0, free: now + random(0, 9000) }])) : { ...old };
      const taken = new Set<string>();
      const send = (who: string, place: Place) => {
        const from = next[who];
        taken.add(place.key);
        const secs = came || calm() || from.on === place.key ? 0 : Math.hypot(place.x - from.x, place.y - from.y) / 24;
        next[who] = { x: place.x, y: place.y, left: place.left, secs, on: place.key, there: !secs, line: Math.floor(Math.random() * 9), free: now + secs * 1000 + random(9000, 30000) };
      };
      const good = asleep ? open.filter((p) => p.seat.bed) : music ? open.filter((p) => p.seat.music) : came ? [...open].sort(() => Math.random() - 0.5).sort((a, b) => Number(isParty(b)) - Number(isParty(a))).slice(0, Math.ceil(crew.length / 2)) : null;
      if (!good) return next;
      // The bunny is the last one in the list, and always gets the bed.
      const order = asleep ? [...crew].reverse() : [...crew].sort(() => Math.random() - 0.5);
      good.slice(0, order.length).forEach((p, i) => send(order[i], p));
      if (!came)
        for (const who of crew) {
          const s = next[who];
          if (s?.on && !taken.has(s.on)) next[who] = { ...s, on: undefined, there: false, y: onFloor(s.y + 12), secs: calm() ? 0 : 0.6, free: now };
          else if (s?.on && !good.slice(0, order.length).some((p, i) => p.key === s.on && order[i] === who)) next[who] = { ...s, on: undefined, there: false, x: Math.round(random(10, WIDTH - 32)), y: Math.round(random(WALL + 24, HEIGHT - 2)), secs: calm() ? 0 : 2, free: now };
        }
      return next;
    });
  }, [key, asleep, music]);

  // Someone does something else now and then.
  useEffect(() => {
    const crew = key ? key.split(",") : [];
    if (asleep || music || !crew.length || calm()) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const now = Date.now();
      setSpots((s) => {
        const who = any(crew.filter((w) => s[w] && s[w].free <= now));
        if (!who) return s;
        const from = s[who];
        const used = new Set(crew.map((w) => s[w]?.on));
        const place = Math.random() < 0.7 ? any(latest.current.places.filter((p) => !used.has(p.key))) : undefined;
        const x = place?.x ?? Math.round(random(2, WIDTH - 26));
        const y = place?.y ?? Math.round(random(WALL + 14, HEIGHT - 2));
        const secs = Math.max(0.3, Math.hypot(x - from.x, y - from.y) / 16);
        return { ...s, [who]: { x, y, left: x < from.x, secs, on: place?.key, line: Math.floor(Math.random() * 9), free: now + secs * 1000 + (place ? random(14000, 34000) : random(1500, 6000)) } };
      });
    }, 2200);
    return () => clearInterval(timer);
  }, [key, asleep, music]);

  // They're there when the walk is over. A sentence says so.
  const walking = Object.entries(spots).filter(([, s]) => s.on && !s.there).map(([who, s]) => `${who} ${s.on} ${s.free}`).join("|");
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const all = timers.current;
    const wanted = new Set(walking ? walking.split("|") : []);
    for (const [id, t] of all) if (!wanted.has(id)) (clearTimeout(t), all.delete(id));
    for (const [who, s] of Object.entries(latest.current.spots)) {
      const id = `${who} ${s.on} ${s.free}`;
      if (!wanted.has(id) || all.has(id)) continue;
      all.set(id, setTimeout(() => {
        all.delete(id);
        const place = latest.current.places.find((p) => p.key === s.on);
        setSpots((now) => (now[who]?.on === s.on && now[who].free === s.free ? { ...now, [who]: place ? { ...now[who], x: place.x, y: place.y, left: place.left, secs: 0, there: true } : { ...now[who], on: undefined } } : now));
        if (place && Date.now() > latest.current.quiet) said.current(speak.current(who, { ...s, there: true }, latest.current.asleep));
      }, s.secs * 1000));
    }
  }, [walking]);
  useEffect(() => {
    const all = timers.current;
    return () => (all.forEach((t) => clearTimeout(t)), all.clear());
  }, []);

  // The first sentence. After that somebody arrives somewhere often enough.
  const here = Object.keys(spots).join();
  useEffect(() => {
    if (!here || here !== key) return;
    const there = Object.entries(latest.current.spots).filter(([, s]) => s.there);
    const sleeps = latest.current.asleep;
    const [who, s] = there.at(sleeps ? -1 : 0) ?? [];
    if (who) said.current(speak.current(who, s, sleeps));
  }, [here, key]);

  return members.map(({ who }, n) => {
    const spot = spots[who];
    if (!spot) return null;
    // Moved furniture takes them along, and when it's gone they stand on the floor.
    const place = spot.there ? places.find((p) => p.key === spot.on) : undefined;
    const { x, y, left } = place ?? { ...spot, y: spot.there ? onFloor(spot.y) : spot.y };
    const { pose, prop, cover, blanket, busy } = place?.seat ?? {};
    const eyes = asleep || prop === "z";
    const z = place?.z ?? y * 2 + 10;
    const src = pictures.find((c) => c.id === who)?.src;
    const item = place && placed.find((p) => p.id === place.item);
    const thing = item && itemOf(item.id)!;
    const dance = asleep || pose === "lie" ? null : air;
    return [
      <button
        key={who}
        className="resident"
        data-who={who}
        data-asleep={eyes ? "" : undefined}
        data-pose={pose}
        data-on={place?.key}
        tabIndex={-1}
        aria-hidden="true"
        style={{ left: `calc(var(--u) * ${x})`, top: `calc(var(--u) * ${y - TALL})`, zIndex: z, transitionDuration: place ? "0s" : `${spot.secs}s` }}
        onClick={() => {
          setHop({ who, n: hop.n + 1 });
          latest.current.quiet = Date.now() + 7000;
          tell(lineOf(who, spot, asleep));
        }}
      >
        <span className={`${left ? "flipped " : ""}${asleep || place ? "" : "walks"}`} key={place ? place.key : `${spot.x},${spot.y}`} style={{ "--steps": Math.max(1, Math.round(spot.secs / 0.36)) * (spot.secs ? 1 : 0) } as CSSProperties}>
          <span className={hop.who === who ? "hops" : busy && !asleep && !dance ? "busy-hands" : undefined} key={hop.who === who ? hop.n : 0}>
            <Dancer air={dance} odd={n % 2 > 0} key={dance?.start ?? 0}>
              {src ? <Mini src={src} who={who} hat={hat} /> : pet?.kind === "squad" ? <Girl who={who} asleep={eyes} hat={hat} /> : <svg viewBox="-130 -250 260 262" className="asker" dangerouslySetInnerHTML={{ __html: pet!.drawing }} />}
            </Dancer>
          </span>
          {!asleep && (prop === "boba" || prop === "books") && (
            <i className="in-hand" data-prop={prop}>
              <Sprite item={prop} />
            </i>
          )}
        </span>
        {eyes && <b className="room-z">z</b>}
        {!asleep && prop === "note" && (
          <i className="tunes">
            <Note />
            <Note />
          </i>
        )}
        {hop.who === who && !eyes && <b className="heart" key={hop.n} />}
      </button>,
      // The part of the thing that's in front of them.
      item && thing && (cover || blanket) && (
        <span
          key={`${who} cover`}
          className={`in-front${item.flip ? " flipped" : ""}`}
          aria-hidden="true"
          style={
            {
              ...(blanket
                ? { left: `calc(var(--u) * ${item.x + (item.flip ? thing.w - BLANKET.at[0] - BLANKET.picture.w : BLANKET.at[0]) - 1})`, top: `calc(var(--u) * ${item.y + BLANKET.at[1] - 1})`, width: `calc(var(--u) * ${BLANKET.picture.w + 2})`, height: `calc(var(--u) * ${BLANKET.picture.h + 2})` }
                : { left: `calc(var(--u) * ${item.x - 1})`, top: `calc(var(--u) * ${item.y - 1})`, width: `calc(var(--u) * ${thing.w + 2})`, height: `calc(var(--u) * ${thing.h + 2})`, clipPath: `inset(calc(var(--u) * ${cover! + 1}) 0 0 0)` }),
              zIndex: z + 1,
            } as CSSProperties
          }
        >
          {blanket ? <Pixels picture={BLANKET.picture} /> : <Sprite item={item.id} />}
        </span>
      ),
    ];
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
function Girl({ who, asleep, hat }: { who: string; asleep: boolean; hat: Hat }) {
  const picture = useMemo(() => smallGirl(who, asleep, hat), [who, asleep, hat]);
  return <Pixels picture={picture} />;
}

// Your own picture as pixel art: tiny, with hard edges, and shown big again.
function Mini({ src, who, hat }: { src: string; who: string; hat: Hat }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const all = useArt();
  const part = all.find((c) => c.id === who);
  const last = all.at(-1)?.id === who; // the bunny wears a takiya, not a saukele
  const latest = useRef(part);
  latest.current = part;
  useEffect(() => {
    let gone = false;
    const img = new Image();
    img.onload = async () => {
      // With a hat the picture is taller than without one.
      const wear = hat === "party" ? { party: true as const } : last ? { takiya: true as const, ornament: true as const } : { saukele: true as const, ornament: true as const };
      const dressed = hat && latest.current ? await artReady().then(() => window.PetArt?.dress(img, latest.current!, wear), () => undefined) : undefined;
      const c = canvas.current;
      if (gone || !c) return;
      const from = dressed ?? img;
      const more = dressed ? dressed.height / img.naturalHeight : 1;
      const high = Math.round(TALL * 2 * more);
      const wide = Math.max(1, Math.round((high * (dressed?.width ?? img.naturalWidth)) / (dressed?.height ?? img.naturalHeight)));
      if (dressed) c.dataset.hat = more.toFixed(3);
      else delete c.dataset.hat;
      c.style.height = dressed ? `${more * 100}%` : "";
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
  }, [src, hat, last]);
  return <canvas ref={canvas} className="mini" />;
}
