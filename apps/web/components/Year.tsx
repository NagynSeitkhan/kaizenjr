"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Cover } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { paint, PickMood } from "@/components/Mood";
import { forget, MOOD, moodOf, MOODS, pretendMoods, putBack, readMood, type Mood, type MoodSave } from "@/lib/mood";
import { useSave, type Saved } from "@/lib/useSave";
import { savePicture } from "@/lib/portrait";
import { toast } from "@/lib/stage";
import { moveDay } from "@/lib/walk";
import { CELL, dayAt, daysIn, daysOf, drawTile, drawYear, longDay, MONTHS, NOTE, photos, poster, pretend, SIDE, sizeOf, tileOf, type Paint, type Tile } from "@/lib/year";

const PHOTO = 1200; // enough for any crop
const CROP = SIDE * 16; // what the tile is made from

export function TilePicture({ p, label }: { p: string; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (g) drawTile(g, p, 0, 0, SIDE);
  }, [p]);
  return <canvas className="year-tile" ref={canvas} width={SIDE} height={SIDE} role="img" aria-label={label} />;
}

/* ---------- From a photo to a tile ---------- */
// The photo is opened and made small right here. Only the tile gets saved.
async function open(file: File): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    let [w, h] = [img.naturalWidth, img.naturalHeight];
    let from: CanvasImageSource = img;
    const goal = Math.min(1, PHOTO / Math.min(w, h));
    const [endW, endH] = [Math.round(w * goal), Math.round(h * goal)];
    // Half by half: in one step some browsers skip pixels, and that looks noisy.
    for (;;) {
      [w, h] = [Math.max(endW, Math.round(w / 2)), Math.max(endH, Math.round(h / 2))];
      const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
      const g = c.getContext("2d")!;
      g.imageSmoothingQuality = "high";
      g.drawImage(from, 0, 0, w, h);
      if (w === endW && h === endH) return c;
      from = c;
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
const inside = (n: number, most: number) => Math.min(most, Math.max(0, n));

function Maker({ photo, day, note: had, practice, close, done }: { photo: HTMLCanvasElement; day: string; note: string; practice: boolean; close: () => void; done: (t: Tile) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const crop = useRef<HTMLCanvasElement>(null);
  const whole = Math.min(photo.width, photo.height);
  const [view, setView] = useState({ zoom: 1, x: (photo.width - whole) / 2, y: (photo.height - whole) / 2 });
  const [tile, setTile] = useState("");
  const [note, setNote] = useState(had);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(false);
  const held = useRef<{ x: number; y: number } | null>(null);
  const size = whole / view.zoom;
  useEffect(() => dialog.current?.showModal(), []);
  useEffect(() => {
    const g = crop.current?.getContext("2d", { willReadFrequently: true });
    if (!g) return;
    g.imageSmoothingQuality = "high";
    g.fillStyle = "#fff"; // for pictures you can see through
    g.fillRect(0, 0, CROP, CROP);
    g.drawImage(photo, view.x, view.y, size, size, 0, 0, CROP, CROP);
    const t = setTimeout(() => setTile(tileOf(g.getImageData(0, 0, CROP, CROP).data, CROP)), 30);
    return () => clearTimeout(t);
  }, [photo, view, size]);
  const move = (dx: number, dy: number) => setView((v) => ({ ...v, x: inside(v.x + dx, photo.width - whole / v.zoom), y: inside(v.y + dy, photo.height - whole / v.zoom) }));
  const zoom = (z: number) =>
    setView((v) => {
      const [a, b] = [whole / v.zoom, whole / z];
      return { zoom: z, x: inside(v.x + (a - b) / 2, photo.width - b), y: inside(v.y + (a - b) / 2, photo.height - b) };
    });
  const drag = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!held.current) return;
    const k = size / e.currentTarget.getBoundingClientRect().width;
    move((held.current.x - e.clientX) * k, (held.current.y - e.clientY) * k);
    held.current = { x: e.clientX, y: e.clientY };
  };
  const keys = (e: KeyboardEvent) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!way) return;
    e.preventDefault();
    move((way[0] * size) / 20, (way[1] * size) / 20);
  };
  const save = async () => {
    if (practice) return dialog.current?.close();
    setBusy(true);
    setProblem(false);
    const text = note.trim();
    const ok = await fetch(`/api/year/${day}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ p: tile, note: text }) }).then((r) => r.ok && !r.redirected, () => false);
    setBusy(false);
    if (!ok) return setProblem(true);
    done({ p: tile, ...(text && { note: text }) });
    dialog.current?.close();
  };
  return (
    <dialog ref={dialog} className="tile-maker" aria-labelledby="makerH" onClose={close}>
      <h2 id="makerH">{practice ? "Just a practice" : longDay(day)}</h2>
      <div className="maker-both">
        <canvas
          ref={crop}
          width={CROP}
          height={CROP}
          tabIndex={0}
          role="application"
          aria-label="Your photo. Drag it, or move it with the arrow keys."
          onKeyDown={keys}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            held.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={drag}
          onPointerUp={() => (held.current = null)}
          onPointerCancel={() => (held.current = null)}
        />
        {tile ? <TilePicture p={tile} label="How it looks as a tile" /> : <span className="year-tile" />}
      </div>
      <label>
        Closer
        <input type="range" min="1" max="4" step="0.05" value={view.zoom} onChange={(e) => zoom(Number(e.target.value))} />
      </label>
      {practice ? (
        <p className="sub">Drag the photo until the tile looks good. This one isn’t saved, the real ones start on January 1.</p>
      ) : (
        <label>
          What is it? In December you won’t remember
          <input className="field" value={note} maxLength={NOTE} onChange={(e) => setNote(e.target.value)} />
        </label>
      )}
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <div className="row">
        <button type="button" className="btn" disabled={busy || !tile} onClick={() => void save()}>
          {practice ? "Nice" : busy ? "Saving…" : "Keep it"}
        </button>
        {!practice && (
          <button type="button" className="btn plain" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
        )}
      </div>
    </dialog>
  );
}

// A button that asks for a photo and then opens the maker.
export function PickPhoto({ day, note = "", practice = false, plain, children, done }: { day: string; note?: string; practice?: boolean; plain?: boolean; children: string; done: (t: Tile) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [busy, setBusy] = useState(false);
  const take = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      setPhoto(await open(file));
    } catch {
      toast("This browser can’t open that photo. Try a JPEG, or do it on your phone.");
    }
    setBusy(false);
  };
  return (
    <>
      <button ref={button} type="button" className={plain ? "btn plain" : "btn"} disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Opening…" : children}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          void take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {photo && (
        <Maker
          photo={photo}
          day={day}
          note={note}
          practice={practice}
          done={done}
          close={() => {
            setPhoto(null);
            button.current?.focus();
          }}
        />
      )}
    </>
  );
}

/* ---------- On Today ---------- */
export function PixelToday({ day, first }: { day: string; first: Tile | null }) {
  const [tile, setTile] = useState(first);
  const router = useRouter();
  const done = (t: Tile) => {
    setTile(t);
    router.refresh();
  };
  return (
    <section className="panel pixel-today" aria-labelledby="pixelH">
      <div className="panel-head">
        <h2 id="pixelH">Today’s pixel</h2>
        <Link href="/year">The whole year</Link>
      </div>
      <div className="panel-body">
        <Cover line what="Show it">
          {tile ? (
            <div className="pixel-kept">
              <TilePicture p={tile.p} label={tile.note ?? "Today’s photo as a tile"} />
              <div>
                <p className="verdict">{tile.note ?? "Got it. See you tomorrow!"}</p>
                <p className="row">
                  <PickPhoto plain day={day} note={tile.note} done={done}>
                    Change it
                  </PickPhoto>
                </p>
              </div>
            </div>
          ) : (
            <>
              <p>One photo from today. Food counts, the ceiling counts.</p>
              <p className="row">
                <PickPhoto day={day} done={done}>
                  Pick a photo
                </PickPhoto>
              </p>
            </>
          )}
        </Cover>
      </div>
    </section>
  );
}

/* ---------- The whole year ---------- */
function fake(year: number): Record<string, Tile> {
  const c = Object.assign(document.createElement("canvas"), { width: 96, height: 96 });
  const g = c.getContext("2d", { willReadFrequently: true })!;
  return Object.fromEntries(
    daysOf(year).map((day, i) => {
      pretend(g, i + 1);
      return [day, { p: tileOf(g.getImageData(0, 0, 96, 96).data, 96), note: "Made up" }];
    })
  );
}

type Map = "photos" | "moods";
// With "hole" an empty day is only a frame. In black and white a grey square would look like a mood.
const flat = (moods: Record<string, Mood>, color: (m: Mood) => string, hole?: string): Paint => (day) =>
  moods[day]
    ? (g, x, y) => {
        g.fillStyle = color(moods[day]);
        g.fillRect(x, y, CELL, CELL);
      }
    : hole
      ? (g, x, y) => {
          g.strokeStyle = hole;
          g.lineWidth = 5;
          g.strokeRect(x + 2.5, y + 2.5, CELL - 5, CELL - 5);
        }
      : undefined;

export function YearPage({ year, last, first, mood, map: asked }: { year: number; last: number; first: Record<string, Tile>; mood: Saved<MoodSave>; map: Map }) {
  const { day: today, brutal } = useDash();
  const [tiles, setTiles] = useState(first);
  const { value: moods, change, problem } = useSave(MOOD, readMood, mood);
  const [map, setMap] = useState<Map>(asked);
  const colors = map === "moods";
  const [unreal, setUnreal] = useState<{ tiles: Record<string, Tile>; moods: Record<string, Mood> } | null>(null);
  const [tall, setTall] = useState(false);
  const started = today >= `${year}-01-01`;
  const newest = today.startsWith(`${year}`) ? today : started ? `${year}-12-31` : `${year}-01-01`;
  const [on, setOn] = useState(newest);
  const canvas = useRef<HTMLCanvasElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const shown = unreal?.tiles ?? tiles;
  const felt = unreal?.moods ?? moods.days;
  const words = (d: string) => (colors ? felt[d] && [moodOf(felt[d].m).name, felt[d].note].filter(Boolean).join(", ") : shown[d] && (shown[d].note ?? "a photo"));
  const all = useMemo(() => daysOf(year), [year]);
  const kept = colors ? all.filter((d) => moods.days[d]).length : Object.keys(tiles).length;
  const can = (d: string) => !!unreal || (started && d <= today);

  useEffect(() => {
    const m = matchMedia("(max-width: 760px)");
    const set = () => setTall(m.matches);
    set();
    m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g) return;
    const { w, h } = sizeOf(tall);
    g.clearRect(0, 0, w, h);
    const css = getComputedStyle(canvas.current!);
    drawYear(g, year, colors ? flat(felt, ({ m }) => css.getPropertyValue(`--mood-${m}`) || moodOf(m).color, brutal ? css.getPropertyValue("--line") : undefined) : photos(shown), tall, css.getPropertyValue("--line") || "#ddd");
  }, [shown, felt, colors, tall, year, brutal]);

  const keys = (e: KeyboardEvent) => {
    const [m, d] = [Number(on.slice(5, 7)) - 1, Number(on.slice(8))];
    const month = (n: number) => (m + n < 0 || m + n > 11 ? on : dayAt(year, m + n, Math.min(d, daysIn(year, m + n))));
    const way: Record<string, string> = tall
      ? { ArrowUp: moveDay(on, -1), ArrowDown: moveDay(on, 1), ArrowLeft: month(-1), ArrowRight: month(1) }
      : { ArrowLeft: moveDay(on, -1), ArrowRight: moveDay(on, 1), ArrowUp: month(-1), ArrowDown: month(1) };
    const to = way[e.key];
    if (!to) return;
    e.preventDefault();
    if (!to.startsWith(`${year}`) || !can(to)) return;
    setOn(to);
    grid.current?.querySelector<HTMLElement>(`[data-day="${to}"]`)?.focus();
  };
  const remove = async () => {
    const gone = tiles[on];
    const day = on;
    const url = `/api/year/${day}`;
    const ok = await fetch(url, { method: "DELETE" }).then((r) => r.ok && !r.redirected, () => false);
    if (!ok) return toast("That didn’t work. Try again.");
    setTiles(({ [day]: _, ...rest }) => rest);
    toast("Removed.", () =>
      void fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(gone) }).then(
        (r) => (r.ok ? setTiles((t) => ({ ...t, [day]: gone })) : toast("That didn’t work. Try again.")),
        () => toast("That didn’t work. Try again.")
      )
    );
  };
  const keep = () =>
    poster(year, colors ? flat(felt, ({ m }) => moodOf(m).color) : photos(shown), colors ? `${year} in moods` : `${year} in pixels`).toBlob((b) => {
      if (!b) return toast("That didn’t work. Try again.");
      const file = new File([b], `${year}-in-${colors ? "moods" : "pixels"}.png`, { type: "image/png" });
      const url = URL.createObjectURL(b);
      savePicture(file, url, () => toast("That didn’t work. Try again."));
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    }, "image/png");
  const show = (to: Map) => {
    setMap(to);
    const u = new URL(location.href);
    u.searchParams.set("map", to);
    history.replaceState(null, "", u);
  };
  const forgetMood = () => {
    const [day, had] = [on, moods.days[on]];
    void change(forget(day));
    toast("Removed.", () => void change(putBack(day, had)));
  };
  const tile = shown[on];
  const wait = Math.round((Date.parse(`${year}-01-01`) - Date.parse(today)) / 864e5);
  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <section className="panel" aria-labelledby="yearH">
        <div className="panel-head">
          <h2 id="yearH">{unreal ? "How it could look" : started ? `${kept} of ${all.length} days` : wait === 1 ? "Starts tomorrow" : `Starts in ${wait} days`}</h2>
          <div className="year-maps" role="group" aria-label="Which map">
            {([["photos", "Photos"], ["moods", "Moods"]] as const).map(([m, name]) => (
              <button key={m} type="button" aria-pressed={map === m} onClick={() => show(m)}>
                {name}
              </button>
            ))}
          </div>
        </div>
        {!started && !unreal && <p className="sub">{colors ? "From January 1 you pick one color a day. It takes one tap, and in December you see the whole year at once." : "From January 1 you pick one photo a day. It becomes a tiny tile, and in December you have the whole year in one picture."}</p>}
        {colors && (
          <ul className="mood-key">
            {MOODS.map(({ m, name }) => (
              <li key={m} style={paint(m)}>
                <i aria-hidden="true" />
                {name}
              </li>
            ))}
          </ul>
        )}
        <div className="year-frame" data-tall={tall || undefined}>
          <ol className="year-months" aria-hidden="true">
            {MONTHS.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ol>
          <div className="year-map">
            <canvas ref={canvas} width={sizeOf(tall).w} height={sizeOf(tall).h} aria-hidden="true" />
            <div ref={grid} className="year-days" role="group" aria-label={`Days of ${year}. Move with the arrow keys.`} onKeyDown={keys}>
              {all.map((d) => {
                const [m, n] = [Number(d.slice(5, 7)), Number(d.slice(8))];
                return (
                  <button
                    key={d}
                    type="button"
                    data-day={d}
                    data-now={(d === today && !unreal) || undefined}
                    style={{ gridRow: tall ? n : m, gridColumn: tall ? m : n }}
                    tabIndex={d === on ? 0 : -1}
                    aria-pressed={d === on}
                    disabled={!can(d)}
                    onClick={() => setOn(d)}
                    aria-label={`${longDay(d)}${words(d) ? `: ${words(d)}` : ", empty"}`}
                    title={colors ? words(d) : undefined}
                  />
                );
              })}
            </div>
            {unreal && <p className="unreal">Made up</p>}
          </div>
        </div>
        <div className="row">
          {kept > 0 && !unreal && (
            <button type="button" className="btn plain" onClick={keep}>
              Save the picture
            </button>
          )}
          {!started && !unreal && !colors && (
            <PickPhoto day={newest} practice done={() => {}}>
              Try it with a photo
            </PickPhoto>
          )}
          {(kept < 30 || unreal) && (
            <button type="button" className="btn plain" aria-pressed={!!unreal} onClick={() => setUnreal(unreal ? null : { tiles: fake(year), moods: pretendMoods(all) })}>
              {unreal ? "Back to the real one" : "Show me December, made up"}
            </button>
          )}
        </div>
      </section>
      {(started || unreal) && (
        <section className="panel year-day" aria-labelledby="dayH">
          <h2 id="dayH">{longDay(on)}</h2>
          {colors ? (
            unreal ? (
              <p className="verdict" aria-live="polite">
                {moodOf(felt[on].m).name}, made up
              </p>
            ) : (
              <>
                <PickMood key={on} day={on} had={felt[on]} change={change} />
                {felt[on] && (
                  <button type="button" className="link" onClick={forgetMood}>
                    Remove it
                  </button>
                )}
              </>
            )
          ) : (
          <div className="pixel-kept">
            {tile ? <TilePicture p={tile.p} label={tile.note ?? "A photo as a tile"} /> : <span className="year-tile none" />}
            <div>
              <p className="verdict" aria-live="polite">
                {tile ? (tile.note ?? "No words, only pixels.") : on === today ? "Nothing yet today. Food counts, the ceiling counts." : "Empty. You can still add a photo from that day."}
              </p>
              {!unreal && (
                <div className="row">
                  <PickPhoto key={on} plain={!!tile} day={on} note={tile?.note} done={(t) => setTiles((s) => ({ ...s, [on]: t }))}>
                    {tile ? "Change it" : "Pick a photo"}
                  </PickPhoto>
                  {tile && (
                    <button type="button" className="btn plain" onClick={() => void remove()}>
                      Remove it
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
          )}
        </section>
      )}
      <p className="aside">
        {colors ? "Missed a day? Press it on the map and pick a color. Your words show up only here and on Today, never in Wrapped." : "Your photos stay on your phone or computer. Only the tile is saved, 24 by 24 pixels, and the words you write."}
        {last > 2027 && Array.from({ length: last - 2026 }, (_, i) => 2027 + i).filter((y) => y !== year).map((y) => (
          <span key={y}>
            {" "}
            <Link href={`/year?year=${y}${colors ? "&map=moods" : ""}`}>{y}</Link>
          </span>
        ))}
      </p>
    </>
  );
}
