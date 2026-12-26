"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Asks, useBias } from "@/components/Face";
import { Sprite } from "@/components/Sprite";
import { caught, coinsOf, GOLD, grab, inMachine, insert, PLAY, PLUSHIES, readPlay, type PlaySave } from "@/lib/play";
import { itemOf, pictureOf } from "@/lib/room";
import { play as sound } from "@/lib/sound";
import { useSave, type Saved } from "@/lib/useSave";

// Everything is in machine pixels. The hole is on the left.
const W = 140;
const H = 116;
const FLOOR = 108;
const TOP = 20; // how high the claw hangs
const HOLE = 15;
const LOW = 34;
const HIGH = W - 12;

type Phase = "free" | "down" | "close" | "up" | "home" | "open" | "wait";
interface Toy {
  id: string;
  x: number; // its middle
  y: number; // its top
  way: number; // the golden one walks
  gone: boolean;
}
const SAYS = {
  ready: ["Left a little. No, your other left.", "I believe in you and in this claw.", "Don’t rush, the plushies have time."],
  miss: ["So close!", "The claw blinked. I saw it.", "That one is just shy."],
  slip: ["It SLIPPED?!", "Butter fingers. Butter claw.", "Rude. Do it again."],
  over: ["That was the last try. The machine is lucky today."],
};

export function ClawMachine({ first, earned, today }: { first: Saved<PlaySave>; earned: number; today: string }) {
  const { value, change, problem } = useSave(PLAY, readPlay, first);
  const bias = useBias();
  const coins = coinsOf(value, earned);
  const playing = value.tries > 0;
  const [won, setWon] = useState<string | null>(null);
  const [says, setSays] = useState(SAYS.ready[0]);
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  // The same plushies until you win one.
  const inside = inMachine(value, today).join();
  const toys = useRef<Toy[]>([]);
  const ids = useMemo(() => (inside ? inside.split(",") : []), [inside]);
  const drawn = useRef(new Map<string, SVGGElement>());
  const claw = useRef<SVGGElement>(null);
  const rope = useRef<SVGRectElement>(null);
  const left = useRef<SVGPathElement>(null);
  const right = useRef<SVGPathElement>(null);
  const steer = useRef(0);
  const now = useRef({ phase: "free" as Phase, x: 60, y: TOP, speed: 0, open: 1, since: 0, held: null as Toy | null, slips: false });

  useEffect(() => {
    const step = (HIGH - LOW) / Math.max(1, ids.length);
    toys.current = ids.map((id, i) => ({ id, x: LOW + step * (i + 0.5) + ((i * 7) % 5) - 2, y: FLOOR - itemOf(id)!.h, way: 1, gone: false }));
  }, [ids]);

  const finish = useCallback(
    (toy: Toy | null, slipped: boolean) => {
      setBusy(false);
      if (toy) {
        void change(caught(toy.id, today));
        setWon(toy.id);
        sound("party");
        return;
      }
      const list = !value.tries ? SAYS.over : slipped ? SAYS.slip : SAYS.miss;
      setSays(list[Math.floor(Math.random() * list.length)]);
    },
    [change, today, value.tries]
  );
  const done = useRef(finish);
  done.current = finish;

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const c = now.current;
      c.since += dt;
      const next = (phase: Phase) => {
        c.phase = phase;
        c.since = 0;
      };
      for (const toy of toys.current) {
        if (toy === c.held || toy.gone) continue;
        const floor = FLOOR - itemOf(toy.id)!.h;
        if (toy.y < floor) toy.y = Math.min(floor, toy.y + 150 * dt);
        else if (toy.id === GOLD && c.phase !== "wait") {
          toy.x += toy.way * 13 * dt;
          if (toy.x > HIGH - 6) toy.way = -1;
          if (toy.x < LOW + 6) toy.way = 1;
        }
      }
      if (c.phase === "free") {
        // It takes a moment to start and to stop.
        const want = steer.current * 46;
        c.speed += Math.sign(want - c.speed) * Math.min(Math.abs(want - c.speed), 130 * dt);
        c.x += c.speed * dt;
        if (c.x < LOW || c.x > HIGH) {
          c.x = Math.min(HIGH, Math.max(LOW, c.x));
          c.speed = 0;
        }
      } else if (c.phase === "down") {
        c.y += 55 * dt;
        if (c.y >= FLOOR - 24) next("close");
      } else if (c.phase === "close") {
        c.open = Math.max(0, 1 - c.since * 3);
        if (c.since > 0.45) {
          const near = toys.current.filter((x) => !x.gone).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0];
          const off = near ? Math.abs(near.x - c.x) : Infinity;
          const gold = near?.id === GOLD;
          c.held = off <= (gold ? 4 : 7) ? near : null;
          c.slips = !!c.held && (gold ? off > 2.5 || Math.random() < 0.2 : off > 4.5 && Math.random() < 0.7);
          next("up");
        }
      } else if (c.phase === "up") {
        c.y -= 42 * dt;
        if (c.held && c.slips && c.y < 58) {
          c.held = null;
          c.open = 0.6;
        }
        if (c.y <= TOP) {
          c.y = TOP;
          if (c.held) next("home");
          else {
            c.open = 1;
            next("free");
            done.current(null, c.slips);
          }
        }
      } else if (c.phase === "home") {
        c.x = Math.max(HOLE, c.x - 46 * dt);
        if (c.x <= HOLE) next("open");
      } else if (c.phase === "open") {
        c.open = Math.min(1, c.since * 4);
        if (c.held && c.since > 0.15) c.held.y += 150 * dt;
        if (c.since > 0.9) {
          const toy = c.held;
          if (toy) toy.gone = true;
          c.held = null;
          next("wait");
          done.current(toy, false);
        }
      } else if (c.phase === "wait") {
        c.x = Math.min(60, c.x + 46 * dt);
        if (c.x >= 60) next("free");
      }
      if (c.held && c.phase !== "open") {
        c.held.x = c.x;
        c.held.y = c.y + 15;
      }

      claw.current?.setAttribute("transform", `translate(${Math.round(c.x * 2) / 2} ${Math.round(c.y * 2) / 2})`);
      rope.current?.setAttribute("height", String(Math.max(0, c.y - 8)));
      rope.current?.setAttribute("x", String(Math.round(c.x * 2) / 2 - 0.5));
      left.current?.setAttribute("transform", `rotate(${c.open * 26} -3 5)`);
      right.current?.setAttribute("transform", `rotate(${c.open * -26} 3 5)`);
      for (const toy of toys.current) {
        const g = drawn.current.get(toy.id);
        const i = itemOf(toy.id)!;
        const hop = toy.id === GOLD && toy !== c.held && toy.y >= FLOOR - i.h ? Math.abs(Math.sin(t / 160)) * 2 : 0;
        g?.setAttribute("transform", `translate(${Math.round((toy.x - i.w / 2) * 2) / 2} ${Math.round((toy.y - hop) * 2) / 2})`);
        g?.setAttribute("visibility", toy.gone ? "hidden" : "visible");
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  const drop = useCallback(() => {
    if (!playing || now.current.phase !== "free") return;
    steer.current = 0;
    Object.assign(now.current, { phase: "down", since: 0, speed: 0 });
    setBusy(true);
    void change(grab);
  }, [playing, change]);

  useEffect(() => {
    if (!playing) return;
    const key = (e: KeyboardEvent) => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if ((!way && e.key !== "ArrowDown") || (e.target as HTMLElement).closest?.("input, textarea, dialog")) return;
      e.preventDefault();
      if (way) steer.current = e.type === "keydown" ? way : steer.current === way ? 0 : steer.current;
      else if (e.type === "keydown" && !e.repeat) drop();
    };
    const stop = () => (steer.current = 0);
    addEventListener("keydown", key);
    addEventListener("keyup", key);
    addEventListener("blur", stop);
    return () => {
      stop();
      removeEventListener("keydown", key);
      removeEventListener("keyup", key);
      removeEventListener("blur", stop);
    };
  }, [playing, drop]);

  useEffect(() => {
    if (won) dialog.current?.showModal();
  }, [won]);

  const hold = (way: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      steer.current = way;
    },
    onPointerUp: () => (steer.current = 0),
    onPointerCancel: () => (steer.current = 0),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <div className="claw">
        <div className="machine">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The claw machine">
            <rect width={W} height={H} fill="#22124d" />
            <rect x="3" y="3" width={W - 6} height={H - 6} fill="#ffd3ea" />
            {[...Array(9)].map((_, i) => (
              <rect key={i} x={8 + i * 15} y={i % 2 ? 26 : 38} width="4" height="4" fill="#fff" />
            ))}
            <rect x="3" y="3" width={W - 6} height="6" fill="#ff4f9e" />
            {[...Array(14)].map((_, i) => (
              <rect key={i} x={6 + i * 9.5} y="5" width="2" height="2" fill={i % 2 ? "#fff" : "#ffd45c"} />
            ))}
            <rect x="3" y={FLOOR} width={W - 6} height={H - FLOOR - 3} fill="#c3aaf5" />
            <rect ref={rope} y="9" width="1" height="11" fill="#22124d" />
            {ids.map((id) => (
              <g
                key={id}
                ref={(g) => {
                  if (g) drawn.current.set(id, g);
                  else drawn.current.delete(id);
                }}
                shapeRendering="crispEdges"
              >
                {pictureOf(itemOf(id)!).paths.map(({ color, d }) => (
                  <path key={color} fill={color} d={d} />
                ))}
              </g>
            ))}
            <g ref={claw} stroke="#22124d" strokeWidth="1">
              <path ref={left} d="M-4 5H-2V9L-6 13V17L-3 20L-4 21.500L-8 18V12L-4 8Z" fill="#cfc8e6" />
              <path ref={right} d="M4 5H2V9L6 13V17L3 20L4 21.500L8 18V12L4 8Z" fill="#cfc8e6" />
              <rect x="-6" y="0" width="12" height="7" fill="#ffd45c" />
            </g>
            <g>
              <path d={`M3 ${FLOOR - 26}H27V${FLOOR}H3Z`} fill="#8fd3ff" opacity=".55" />
              <path d={`M26 ${FLOOR - 27}H29V${FLOOR}H26Z`} fill="#22124d" />
              <path d={`M3 ${FLOOR}H28V${H - 3}H3Z`} fill="#22124d" />
              <path d={`M11 ${FLOOR + 1}H19V${FLOOR + 3}H17V${FLOOR + 4}H13V${FLOOR + 3}H11Z`} fill="#ffd45c" />
            </g>
          </svg>
          <div className="controls">
            {playing || busy ? (
              <>
                <button className="btn" disabled={busy} aria-label="Left" {...hold(-1)}>
                  <Arrow />
                </button>
                <button className="btn grab" disabled={busy} onClick={drop}>
                  Grab
                </button>
                <button className="btn" disabled={busy} aria-label="Right" {...hold(1)}>
                  <Arrow flip />
                </button>
              </>
            ) : ids.length ? (
              <button className="btn" disabled={!coins} onClick={() => (setSays(SAYS.ready[value.used % SAYS.ready.length]), void change(insert(earned)))}>
                Put in a coin
              </button>
            ) : (
              <p>
                <b>The machine is empty. You caught them all!</b>
              </p>
            )}
          </div>
        </div>
        <div className="claw-side">
          <section className="panel" aria-labelledby="coinH">
            <h2 id="coinH">Coins</h2>
            <p className="coins">
              <Sprite art="coin" />
              <b>{coins}</b>
            </p>
            <p aria-live="polite">
              {playing || busy ? (value.tries ? `${value.tries} ${value.tries === 1 ? "try" : "tries"} left for this coin.` : "Last try!") : coins ? "One coin is three tries, or until you catch something." : "No coins right now."}
            </p>
            <Asks who={bias?.who}>{says}</Asks>
          </section>
          <section className="panel" aria-labelledby="earnH">
            <h2 id="earnH">Get more coins</h2>
            <ul className="earn">
              <li>Finish your whole list for a day</li>
              <li>
                Do <Link href="/chat">the bias’s mission</Link>
              </li>
              <li>
                Sing <Link href="/karaoke">word karaoke</Link>, once a day
              </li>
            </ul>
            <p className="sub">The golden bunny visits every three days. She walks around, and she’s slippery.</p>
          </section>
        </div>
      </div>
      <section className="panel" aria-labelledby="plushH">
        <div className="panel-head">
          <h2 id="plushH">{`Your plushies, ${value.plush.length} of ${PLUSHIES.length}`}</h2>
          <Link href="/room">Open the pixel room</Link>
        </div>
        <ul className="plushies">
          {PLUSHIES.map((id) => {
            const mine = value.plush.some((p) => p.id === id);
            return (
              <li key={id} data-mine={mine ? "" : undefined}>
                <Sprite item={id} />
                <span>{mine ? itemOf(id)!.name : "?"}</span>
              </li>
            );
          })}
        </ul>
      </section>
      <dialog ref={dialog} className="won" aria-labelledby="wonH" onClose={() => (setWon(null), setSays("Again? Again."))}>
        {won && (
          <>
            <h2 id="wonH">{won === GOLD ? "THE GOLDEN BUNNY!" : `You got the ${itemOf(won)!.name.toLowerCase()}!`}</h2>
            <Sprite item={won} />
            <p>It’s waiting for you in the pixel room, and the group chat already knows.</p>
            <div className="row">
              <button className="btn" onClick={() => dialog.current?.close()}>
                Yay
              </button>
              <Link className="btn plain" href="/room">
                Put it in the room
              </Link>
              <Link className="btn plain" href="/chat">
                See the chat
              </Link>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
const Arrow = ({ flip = false }) => (
  <svg viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true" style={flip ? { scale: "-1 1" } : undefined}>
    <path d="M3 0h1v2h3v3h-3v2h-1v-1h-1v-1h-1v-1h-1v-1h1v-1h1v-1h1z" />
  </svg>
);
