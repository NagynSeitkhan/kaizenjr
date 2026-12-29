"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useDash } from "@/components/Dash";
import { memberOf, useFace, useMembers } from "@/components/Face";
import { Sprite } from "@/components/Sprite";
import { FIXED } from "@/lib/boxes";
import { toast } from "@/lib/stage";
import { goneStore, onToday, restore } from "@/lib/windows";

// The Y2K look is a real little computer. The buttons in the title bars are only a
// drawing (home.css), so this looks where you clicked. Windows are hidden with a
// style, because React owns the boxes. Nothing is saved: a reload brings all back. Only
// closing a box on Today is real, because that's how you'd take it off (lib/windows.ts).
const useGone = () => useSyncExternalStore(goneStore.subscribe, goneStore.get, goneStore.server);
let counter = 0;

const PLACES = [
  ["/", "Today"],
  ["/week", "Week"],
  ["/notes", "Notes"],
  ["/chat", "Squad chat"],
  ["/fun", "Fun"],
];
const BAR = { top: 3, high: 28, from: 70 }; // the title bar, and where its buttons start from the right

export function Desktop() {
  const path = usePathname();
  const gone = useGone();
  const [big, setBig] = useState<{ path: string; css: string } | null>(null);
  const [menu, setMenu] = useState(false);
  const [trash, setTrash] = useState(false);
  const [off, setOff] = useState(false);
  const [errors, setErrors] = useState<number[]>([]);
  const [pink, setPink] = useState(false);
  const thrown = useRef(0);
  const start = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenu(false);
    setTrash(false);
    setBig(null);
  }, [path]);

  const more = useCallback((n: number) => setErrors((all) => [...all, ...Array.from({ length: n }, (_, i) => (all.at(-1) ?? 0) + i + 1)]), []);
  // Too many and the whole computer gives up.
  useEffect(() => {
    if (errors.length < 8) return;
    const t = setTimeout(() => {
      setErrors([]);
      setPink(true);
    }, 700);
    return () => clearTimeout(t);
  }, [errors.length]);

  useEffect(() => {
    const dash = document.querySelector<HTMLElement>(".dash")!;
    // Which button of which window is here.
    const find = (e: MouseEvent) => {
      const at = e.target as Element;
      if (at.closest?.("a, button, input, select, textarea, label, .stuck")) return null;
      const box = at.closest?.<HTMLElement>(".panel:not(a), dialog");
      if (!box || !dash.contains(box)) return null;
      const r = box.getBoundingClientRect();
      const y = e.clientY - r.top + box.scrollTop - BAR.top;
      const x = e.clientX - (r.right - BAR.from);
      if (y < 0 || y > BAR.high || x < -2 || x > 64) return null;
      return { box, button: x < 19.5 ? "small" : x < 41.5 ? "big" : "close" };
    };
    const cssOf = (box: HTMLElement) => {
      const label = box.getAttribute("aria-labelledby");
      if (label) return `[aria-labelledby="${CSS.escape(label)}"]`;
      box.dataset.box ??= String(++counter);
      return `[data-box="${box.dataset.box}"]`;
    };
    const click = (e: MouseEvent) => {
      const hit = find(e);
      if (!hit) return;
      const { box, button } = hit;
      if (box instanceof HTMLDialogElement) {
        if (button === "close") box.close();
        return;
      }
      if (box.dataset.own !== undefined) {
        if (button === "close") box.querySelector<HTMLButtonElement>("[data-close]")?.click();
        return;
      }
      const css = cssOf(box);
      if (button === "big") {
        setBig((b) => (b?.css === css ? null : { path, css }));
        return;
      }
      const name = (box.querySelector("h2, h3")?.textContent || box.getAttribute("aria-label") || "Window").trim().slice(0, 40);
      setBig(null);
      const own = button === "close" && onToday.show ? box.closest<HTMLElement>(".box[data-id]")?.dataset.id : undefined;
      const off = own === FIXED ? undefined : own;
      const id = String(++counter);
      goneStore.set([...goneStore.get().filter((g) => g.path !== path || g.css !== css), { id, path, css, name, how: button === "small" ? "small" : "trash", box: off }]);
      if (off) {
        onToday.show!(off, false);
        toast(`“${name}” is off Today now. “Choose the boxes” brings it back.`, () => restore((g) => g.id === id));
      }
      // Someone gets worried.
      if (button === "close" && ++thrown.current === 3) more(1);
    };
    const over = (e: MouseEvent) => dash.toggleAttribute("data-hot", !!find(e));
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setBig(null);
      setMenu(false);
      setTrash(false);
      setErrors([]);
    };
    const outside = (e: PointerEvent) => !start.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener("click", click);
    document.addEventListener("mousemove", over, { passive: true });
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      dash.removeAttribute("data-hot");
      document.removeEventListener("click", click);
      document.removeEventListener("mousemove", over);
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, [path, more]);

  const here = gone.filter((g) => g.path === path);
  const small = here.filter((g) => g.how === "small");
  // The boxes of Today can only come back while you're there.
  const thrownAway = gone.filter((g) => g.how === "trash" && (!g.box || g.path === path));
  const style = here.filter((g) => !g.box).map((g) => `.dash main ${g.css}{display:none!important}`).join("") + (big?.path === path ? `.dash main ${big.css}{position:fixed!important;inset:10px 10px 56px!important;z-index:17;overflow:auto;margin:0!important;max-width:none!important;width:auto!important;height:auto!important}` : "");

  return (
    <>
      <style>{style}</style>
      <div className="taskbar" role="region" aria-label="Taskbar">
        <div className="start" ref={start}>
          <button className="btn" aria-expanded={menu} onClick={() => setMenu(!menu)}>
            <svg viewBox="0 0 9 8" shapeRendering="crispEdges" aria-hidden="true">
              <path d="M1 0h3v1h1V0h3v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z" fill="#ff4f9e" />
            </svg>
            Start
          </button>
          {menu && (
            <div className="start-menu">
              <p>Kaizen 2000</p>
              <ul>
                {PLACES.map(([href, name]) => (
                  <li key={href}>
                    <Link href={href} onClick={() => setMenu(false)}>
                      {name}
                    </Link>
                  </li>
                ))}
                <li className="line">
                  <button onClick={() => (setMenu(false), more(1))}>carrot.exe</button>
                </li>
                <li>
                  <button disabled={!gone.some((g) => !g.box || g.path === path)} onClick={() => (setMenu(false), restore((g) => !g.box || g.path === path))}>
                    Bring every window back
                  </button>
                </li>
                <li className="line">
                  <button onClick={() => (setMenu(false), setOff(true))}>Shut down</button>
                </li>
              </ul>
            </div>
          )}
        </div>
        <div className="tasks">
          {small.map((g) => (
            <button key={g.id} className="btn" onClick={() => restore((x) => x.id === g.id)} aria-label={`Open ${g.name}`}>
              {g.name}
            </button>
          ))}
        </div>
        <button className="bin" onClick={() => setTrash(!trash)} aria-label={`Trash, ${thrownAway.length} windows`} title="Trash">
          <svg viewBox="0 0 16 18" shapeRendering="crispEdges" aria-hidden="true">
            <path d="M6 0h4v2h5v3h-1v13H2V5H1V2h5z" fill="#1d1650" />
            <path d="M7 1h2v1H7zM2 3h12v1H2zM3 6h10v11H3z" fill="#e9e6fa" />
            <path d="M5 7h1v9H5zM7.500 7h1v9h-1zM10 7h1v9h-1z" fill="#5b45d8" />
            {thrownAway.length > 0 && <path d="M4 0h3v3H4zM9 -1h3v4H9z" fill="#ff9ad0" />}
          </svg>
          {thrownAway.length > 0 && <b>{thrownAway.length}</b>}
        </button>
        <Clock />
      </div>

      {trash && (
        <section className="panel floating trash-window" data-own="" aria-labelledby="binH">
          <h2 id="binH">Trash</h2>
          {thrownAway.length ? (
            <>
              <ul>
                {thrownAway.map((g) => (
                  <li key={g.id}>
                    <span>{g.name}</span>
                    <button className="btn" onClick={() => restore((x) => x.id === g.id)} aria-label={`Put back ${g.name}`}>
                      Put back
                    </button>
                  </li>
                ))}
              </ul>
              <p className="sub">Nothing is really deleted. {thrownAway.some((g) => g.box) ? "Boxes from Today stay off until you put them back. The others come back when you reload." : "They also come back when you reload."}</p>
            </>
          ) : (
            <p>Empty. So clean, much wow.</p>
          )}
          <button className="btn" data-close="" onClick={() => setTrash(false)}>
            Close
          </button>
        </section>
      )}

      {errors.map((n) => (
        <CarrotError
          key={n}
          n={n}
          worried={thrown.current >= 3 && n === 1}
          ok={() => {
            setErrors((all) => all.filter((x) => x !== n));
            more(2);
          }}
          feed={() => {
            setErrors([]);
            toast("The bunny is full. Thank you!");
          }}
        />
      ))}
      {pink && (
        <FullScreen
          className="pink-screen"
          close={() => {
            setPink(false);
            toast("Everything is fixed. It was the carrot.");
          }}
        >
          <Sprite item="plush-bun" />
          <h2>Your computer ran out of carrots</h2>
          <p>A problem has been found and everything stopped to protect your snacks.</p>
          <p>CARROT_NOT_FOUND_IN_FRIDGE</p>
          <p>If this is the first time you see this screen, give the bunny a carrot. If it’s not the first time, you know what you did.</p>
          <p>
            <b>Press any key, or tap, to give her a carrot.</b>
          </p>
        </FullScreen>
      )}
      {off && (
        <FullScreen className="off-screen" close={() => setOff(false)}>
          <p>It’s now safe to go to sleep.</p>
        </FullScreen>
      )}
    </>
  );
}

function Clock() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () => setNow(new Date().toLocaleTimeString("en-US", { timeZone: "Asia/Almaty", hour: "numeric", minute: "2-digit" }));
    tick();
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, []);
  return <time>{now}</time>;
}

const ERRORS = [
  "carrot.exe stopped working because it ate the carrot.",
  "There was an error showing the last error.",
  "The bunny is under the desk. Please don’t look under the desk.",
  "Your keyboard has crumbs in it. They were delicious.",
  "Are you sure you want to be sure?",
  "Snack memory is full. Please eat something.",
  "Error 404: carrot not found. Error 405: still looking.",
  "This window is also an error.",
];
function CarrotError({ n, worried, ok, feed }: { n: number; worried: boolean; ok: () => void; feed: () => void }) {
  const bunny = useFace(memberOf(useMembers(), 5)?.who);
  return (
    <section className="panel floating carrot" data-own="" role="alertdialog" aria-labelledby={`carrot${n}`} style={{ left: `calc(${8 + ((n * 17) % 46)}% - ${((n * 17) % 46) / 4}px)`, top: `${10 + ((n * 23) % 45)}%` }}>
      <h2 id={`carrot${n}`}>{worried ? "Excuse me" : "carrot.exe"}</h2>
      <div className="carrot-says">
        {bunny}
        <p>{worried ? "Why are you closing everything? I live here." : ERRORS[(n - 1) % ERRORS.length]}</p>
      </div>
      <div className="row">
        <button className="btn" data-close="" onClick={ok}>
          {worried ? "No reason" : "OK"}
        </button>
        <button className="btn" onClick={feed}>
          Give a carrot
        </button>
      </div>
    </section>
  );
}

function FullScreen({ className, close, children }: { className: string; close: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  const done = useRef(close);
  done.current = close;
  useEffect(() => {
    box.current?.showModal();
    const key = () => done.current();
    // Not the click or key that opened it.
    const t = setTimeout(() => addEventListener("keydown", key), 300);
    return () => {
      clearTimeout(t);
      removeEventListener("keydown", key);
    };
  }, []);
  return (
    <dialog ref={box} className={`whole ${className}`} onClick={() => done.current()} onClose={() => done.current()}>
      <div>{children}</div>
    </dialog>
  );
}
