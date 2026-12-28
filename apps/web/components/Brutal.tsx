"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useDash } from "@/components/Dash";
import { useMembers, usePet } from "@/components/Face";
import { cold } from "@/lib/brutal";
import type { Look } from "@/lib/look";
import { petStore, store, toast } from "@/lib/stage";
import { weatherWords } from "@/lib/weather";

// Everything only the brutal look has: the moving lines, the cold words, the covers
// over private things, and the surprise when someone holds the header for 2 seconds.
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useCold() {
  const { brutal } = useDash();
  return (text: string) => (brutal ? cold(text) : text);
}

// For words in pages the server makes.
export function Cold({ children }: { children: string }) {
  return <>{useCold()(children)}</>;
}

/* ---------- Private things ---------- */
export function Cover({ what, line, empty, children }: { what: string; line?: boolean; empty?: boolean; children: ReactNode }) {
  const { cover } = useDash();
  const [open, setOpen] = useState(false);
  if (!cover || open || empty) return <>{children}</>;
  if (line)
    return (
      <p className="covered-line">
        <i aria-hidden="true" />
        <button type="button" className="link" onClick={() => setOpen(true)}>
          {what}
        </button>
      </p>
    );
  return (
    <section className="panel covered" aria-label="Covered">
      <div aria-hidden="true">
        {[92, 71, 84, 40, 96, 63].map((w) => (
          <i key={w} style={{ width: `${w}%` }} />
        ))}
      </div>
      <p>{what}</p>
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        Open file
      </button>
    </section>
  );
}
// One title under a black bar.
export function Hide({ children }: { children: string }) {
  const { cover } = useDash();
  const [open, setOpen] = useState(false);
  if (!cover || open) return <>{children}</>;
  return <button type="button" className="redacted" style={{ width: `${Math.max(6, Math.min(26, children.length * 0.8))}ch` }} onClick={() => setOpen(true)} aria-label="Covered, press to read" />;
}

/* ---------- The header ---------- */
const holdStore = store(0); // 0 to 1 while someone holds the header
const LINES = 26;
// One line is red. It starts at the bottom and climbs with everything you finish today.
export function Lines() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pet = useSyncExternalStore(petStore.subscribe, petStore.get, petStore.server);
  const share = useRef(0);
  share.current = pet?.total ? pet.done / pet.total : 0;
  const redraw = useRef(() => {});
  useEffect(() => redraw.current(), [pet?.done, pet?.total]);
  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext("2d");
    if (!g) return;
    const still = calm();
    const start = performance.now();
    const mouse = { x: 0, on: 0, to: 0 };
    let [w, h, frame, seen, red] = [0, 0, 0, true, -1];
    const draw = (ms: number) => {
      const t = (still ? 9000 : ms - start + 9000) / 1000;
      const held = holdStore.get();
      mouse.on += (mouse.to - mouse.on) * 0.06;
      const goal = (LINES - 1) * (1 - share.current);
      red = red < 0 || still ? goal : red + (goal - red) * 0.05;
      const top = h * 0.36;
      const high = h * (h < 300 ? 0.2 : 0.27) * (1 + held * 1.6);
      const middle = w * (w < 760 ? 0.62 : 0.7);
      const wide = Math.max(150, w * 0.17) * (1 + held * 2.2);
      const step = Math.max(4, w / 300);
      g.fillStyle = "#0a0a0a";
      g.fillRect(0, 0, w, h);
      g.lineJoin = "round";
      for (let i = 0; i < LINES; i++) {
        const y = top + ((h - top) * (i + 0.6)) / LINES;
        g.beginPath();
        for (let x = -step; x <= w + step; x += step) {
          const near = Math.exp(-(((x - middle) / wide) ** 2));
          const hand = mouse.on * 0.75 * Math.exp(-(((x - mouse.x) / 90) ** 2));
          const wave = Math.abs(Math.sin(x * 0.019 + i * 1.7 + t * 0.55)) * 0.5 + Math.abs(Math.sin(x * 0.043 - i * 2.3 + t * 0.9)) * 0.32 + Math.abs(Math.sin(x * 0.101 + i * 5.1 - t * 1.4)) * 0.18;
          const noise = held && !still ? (Math.random() - 0.5) * held * 16 : 0;
          g.lineTo(x, y - (near + hand) * wave ** 1.7 * high - Math.abs(Math.sin(x * 0.07 + i * 9 + t)) * 1.2 + noise);
        }
        g.lineTo(w + step, h + 9);
        g.lineTo(-step, h + 9);
        g.fill();
        const hot = i === Math.round(red) || i > LINES * (1 - held);
        g.strokeStyle = hot ? "#ff2a1f" : "#fff";
        g.lineWidth = hot ? 3 : 1.25;
        g.stroke();
      }
    };
    const loop = (ms: number) => {
      draw(ms);
      frame = seen && !document.hidden && !still ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    redraw.current = wake;
    const size = new ResizeObserver(() => {
      const k = Math.min(2, window.devicePixelRatio || 1);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * k;
      c.height = h * k;
      g.setTransform(k, 0, 0, k, 0, 0);
      draw(performance.now());
      wake();
    });
    size.observe(c);
    const eye = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) wake();
    });
    eye.observe(c);
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      mouse.to = e.clientY < r.bottom && e.clientY > r.top ? 1 : 0;
      mouse.x = e.clientX - r.left;
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      eye.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);
  return <canvas ref={canvas} className="lines" aria-hidden="true" />;
}

// The clock runs, seconds too. It starts empty because the server's second is already over.
export function Clock({ timeZone = "Asia/Almaty" }: { timeZone?: string }) {
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () => setNow(new Date().toLocaleTimeString("en-GB", { timeZone }));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [timeZone]);
  return <time className="ticks">{now || "00:00:00"}</time>;
}

export function Ticker() {
  const { weather, night, sun, day } = useDash();
  const pet = usePet();
  const start = Date.parse(`${day.slice(0, 4)}-01-01`);
  const number = Math.round((Date.parse(day) - start) / 864e5) + 1;
  const total = Math.round((Date.parse(`${Number(day.slice(0, 4)) + 1}-01-01`) - start) / 864e5);
  const facts = [
    weather && `Astana ${weatherWords(weather, night)}`,
    weather && `Wind ${Math.round(weather.wind)} km/h`,
    weather?.air != null && `Air index ${weather.air}`,
    `Sun ${String(Math.round(sun.up)).replace("-", "−")}°`,
    `Day ${number} of ${total}`,
    `Year ${Math.floor((100 * number) / total)}% complete`,
    pet && pet.total > 0 && `Orders ${pet.done} of ${pet.total}`,
    pet?.facts,
  ].filter(Boolean);
  return (
    <div className="ticker">
      <p>{facts.map((f) => <span key={String(f)}>{f}</span>)}</p>
      <p aria-hidden="true">{facts.map((f) => <span key={String(f)}>{f}</span>)}</p>
      <p aria-hidden="true">{facts.map((f) => <span key={String(f)}>{f}</span>)}</p>
    </div>
  );
}

/* ---------- The surprise ---------- */
const HOLD = 2000;
export const TADA = "dash-tada"; // everyone jumps, see Scene.tsx
export async function setLook(look: Look) {
  const res = await fetch("/api/settings/look", { method: "POST", body: new URLSearchParams({ look }), redirect: "manual" });
  if (res.type !== "opaqueredirect" && !res.ok) throw new Error();
}
const HEART = "M0 30C-34 8-44-8-44-22C-44-38-32-46-21-46C-10-46-3-39 0-31C3-39 10-46 21-46C32-46 44-38 44-22C44-8 34 8 0 30Z";

export function Reveal() {
  const { look, before } = useDash();
  const router = useRouter();
  const members = useMembers();
  const [stage, setStage] = useState<"" | "break" | "open">("");
  const [line, setLine] = useState(0);
  const now = useRef(look);
  now.current = look;
  const hole = useRef<SVGPathElement>(null);
  const edge = useRef<SVGPathElement>(null);
  const running = useRef(false);
  const words = ["Signal lost.", `Unknown objects: ${members.length || 6}.`, "One of them has long ears.", "They are cute."];

  const go = useRef(async () => {});
  go.current = async () => {
    if (running.current) return;
    running.current = true;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    try {
      setLine(0);
      setStage("break");
      const saved = setLook(before);
      saved.catch(() => undefined); // it's waited for below
      for (let i = 0; i < words.length; i++) {
        setLine(i);
        await wait(i === words.length - 1 ? 900 : 620);
      }
      await saved;
      router.refresh();
      for (let i = 0; now.current === "brutal"; i++) {
        if (i > 80) throw new Error();
        await wait(100);
      }
      await wait(350); // so the new page is painted when the heart opens
      setStage("open");
      window.dispatchEvent(new Event(TADA));
      const from = performance.now();
      const long = calm() ? 1 : 1100;
      await new Promise<void>((done) => {
        const grow = (ms: number) => {
          const k = Math.min(1, Math.max(0, ms - from) / long);
          const size = `translate(50 52) scale(${(k ** 2.6 * 3.4).toFixed(3)})`;
          hole.current?.setAttribute("transform", size);
          edge.current?.setAttribute("transform", size);
          if (k < 1) requestAnimationFrame(grow);
          else done();
        };
        requestAnimationFrame(grow);
      });
      setStage("");
      toast("Surprise! It was us the whole time.", () => void setLook("brutal").then(() => router.refresh()));
    } catch {
      setStage("");
      toast("That didn’t work. Check your internet and hold again.");
    }
    holdStore.set(0);
    running.current = false;
  };

  useEffect(() => {
    if (look !== "brutal") return;
    let [frame, from, x, y] = [0, 0, 0, 0];
    const dash = document.querySelector<HTMLElement>(".dash");
    const show = (k: number) => {
      holdStore.set(k);
      dash?.style.setProperty("--hold", k.toFixed(3));
      dash?.toggleAttribute("data-holding", k > 0.12);
    };
    const stop = () => {
      if (!from) return;
      cancelAnimationFrame(frame);
      from = 0;
      if (!running.current) show(0);
      else dash?.removeAttribute("data-holding");
    };
    const down = (e: PointerEvent) => {
      const on = e.target as Element;
      if (e.button || running.current || !on.closest(".scene, [data-hold]") || on.closest(".scene :is(a, button, input)")) return;
      [from, x, y] = [performance.now(), e.clientX, e.clientY];
      const step = (ms: number) => {
        const k = Math.min(1, Math.max(0, ms - from) / HOLD);
        show(k);
        if (k < 1) return void (frame = requestAnimationFrame(step));
        void go.current();
        stop();
      };
      frame = requestAnimationFrame(step);
    };
    const move = (e: PointerEvent) => from && Math.hypot(e.clientX - x, e.clientY - y) > 40 && stop();
    const menu = (e: Event) => from && e.preventDefault(); // a long press on a phone opens one
    document.addEventListener("pointerdown", down);
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("contextmenu", menu);
    for (const e of ["pointerup", "pointercancel", "blur"]) window.addEventListener(e, stop);
    return () => {
      stop();
      show(0);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("contextmenu", menu);
      for (const e of ["pointerup", "pointercancel", "blur"]) window.removeEventListener(e, stop);
    };
  }, [look]);

  if (!stage) return null;
  if (stage === "break")
    return (
      <div className="breaking" role="status" data-line={line}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <i key={i} aria-hidden="true" />
        ))}
        <p key={line}>{words[line]}</p>
      </div>
    );
  return (
    <svg className="opening" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <mask id="heart-hole">
        <rect x="-200" y="-200" width="500" height="500" fill="#fff" />
        <path ref={hole} d={HEART} fill="#000" transform="scale(0)" />
      </mask>
      <rect x="-200" y="-200" width="500" height="500" fill="#0a0a0a" mask="url(#heart-hole)" />
      <path ref={edge} d={HEART} fill="none" stroke="#ff7db8" strokeWidth="3" transform="scale(0)" />
    </svg>
  );
}

/* ---------- Settings ---------- */
export function BrutalPanel() {
  const { look } = useDash();
  const { cover } = useDash();
  if (look !== "brutal") return null;
  return (
    <section className="panel brutal-panel" aria-labelledby="brutalH">
      <h2 id="brutalH">Showing it to someone?</h2>
      <p className="sub">Hold the black header for 2 seconds, on any page, and your other look comes back with everyone in it.{cover && " What’s covered stays covered until you reload the page."}</p>
      <p className="sub">{cover ? "Money, sleep, phone time, notes and titles of your tasks are covered. Press one to read it." : "Nothing is covered right now. Everyone who looks can read everything."}</p>
      <form method="POST" action="/api/settings/look" className="row">
        <button className="btn" name="cover" value={cover ? "off" : "on"}>
          {cover ? "Stop covering private things" : "Cover private things"}
        </button>
      </form>
    </section>
  );
}
