"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useDash } from "@/components/Dash";
import { useArt, useBias, useFace, useMembers, usePet, type Member } from "@/components/Face";
import { COLORS, nameOf } from "@/lib/chat";
import { BEATS, BPM, drawFancam, type Star } from "@/lib/fancam";
import { loadSounds, startSong, stopSong } from "@/lib/sound";
import { toast, type Character } from "@/lib/stage";

const SONG = 2; // Candy shop
const SEED = 33;
const LONG = (BEATS * 60_000) / BPM;

const load = (src: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const i = new Image();
    i.onload = () => done(i);
    i.onerror = () => fail(new Error("no picture"));
    i.src = src;
  });
// Your own picture, or a drawn one made into a picture.
async function pictureOf(member: Member, art: Character | undefined, face: string | undefined): Promise<Pick<Star, "picture" | "w" | "h" | "eyes" | "far">> {
  if (art) {
    const picture = await load(art.src);
    const [a, b] = art.eyes ?? [];
    return {
      picture,
      w: picture.naturalWidth,
      h: picture.naturalHeight,
      eyes: a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : { x: 0.5, y: 0.3 },
      far: a && b ? Math.max(0.12, Math.abs(b.x - a.x)) : 0.3,
    };
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -248 240 262" width="960" height="1048">${face ?? ""}</svg>`;
  return { picture: await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`), w: 960, h: 1048, eyes: { x: 0.5, y: 0.61 }, far: 0.26 };
}

export function Fancam({ names }: { names: Record<string, string> }) {
  const members = useMembers();
  const bias = useBias();
  const pet = usePet();
  const art = useArt();
  const { day } = useDash();
  const [chosen, setChosen] = useState<number | null>(null);
  const [star, setStar] = useState<Star | null>(null);
  const [from, setFrom] = useState(0);
  const member = members.find((m) => m.n === (chosen ?? bias?.n));
  const name = (m: Member) => (members.length > 1 ? nameOf({ names }, m.n) : (pet?.name ?? ""));

  useEffect(() => {
    void loadSounds();
    const n = Number(location.hash.slice(1));
    if (location.hash) setChosen(n);
    return stopSong;
  }, []);

  const play = async (music: boolean) => {
    if (!member) return;
    try {
      const own = art.find((c) => c.id === member.who);
      const font = `${getComputedStyle(document.querySelector(".dash")!).getPropertyValue("--f-han") || "Impact"}, "Arial Black", sans-serif`;
      const [picture] = await Promise.all([pictureOf(member, own, pet?.faces[member.who]), document.fonts.load(`400 40px ${font}`).catch(() => undefined)]);
      const { start } = await startSong(SONG, music, SEED);
      setFrom(start);
      setStar({ ...picture, font, name: name(member), color: COLORS[member.n % COLORS.length], date: day.slice(2).replaceAll("-", "") });
    } catch {
      toast("The picture didn’t load. Try again.");
    }
  };

  return (
    <>
      <section className="panel" aria-labelledby="focusH">
        <h2 id="focusH">Who’s the focus today?</h2>
        <ul className="focus">
          {members.map((m) => (
            <li key={m.who}>
              <Pick member={m} name={name(m)} on={m === member} pick={() => setChosen(m.n)} />
            </li>
          ))}
        </ul>
        <div className="row">
          <button className="btn" disabled={!member} onClick={() => void play(true)}>
            Play with music
          </button>
          <button className="btn plain" disabled={!member} onClick={() => void play(false)}>
            Play quietly
          </button>
        </div>
        <p className="sub">There are soft lights and fast zooms. If your device is set to reduce motion, you get a calm version.</p>
      </section>
      {star && (
        <Show
          star={star}
          from={from}
          close={() => {
            stopSong();
            setStar(null);
          }}
        />
      )}
    </>
  );
}

function Pick({ member, name, on, pick }: { member: Member; name: string; on: boolean; pick: () => void }) {
  return (
    <button aria-pressed={on} onClick={pick} style={{ "--her": COLORS[member.n % COLORS.length] } as CSSProperties}>
      <span className="spot">{useFace(member.who)}</span>
      <b>{name}</b>
    </button>
  );
}

const TYPES = ["video/mp4", "video/webm;codecs=vp9", "video/webm"];
const typeFor = () => (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream ? undefined : TYPES.find((t) => MediaRecorder.isTypeSupported(t)));

function Show({ star, from, close }: { star: Star; from: number; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [bars, setBars] = useState(true); // the buttons
  const [saving, setSaving] = useState<number | null>(null);
  const [video, setVideo] = useState<{ url: string; file: File } | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const [type] = useState(typeFor);

  useEffect(() => {
    box.current?.showModal();
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fit = () => {
      const k = Math.min(1.5, devicePixelRatio || 1);
      c.width = Math.round(innerWidth * k);
      c.height = Math.round(innerHeight * k);
    };
    fit();
    addEventListener("resize", fit);
    let frame = requestAnimationFrame(function loop() {
      drawFancam(g, c.width, c.height, Math.max(0, (performance.now() - from) / 60_000) * BPM, star, calm);
      frame = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", fit);
      stop.current?.();
    };
  }, [star, from]);
  useEffect(() => () => void (video && URL.revokeObjectURL(video.url)), [video]);

  // The buttons go away when you just watch.
  const hide = useRef(0);
  const show = () => {
    setBars(true);
    clearTimeout(hide.current);
    hide.current = window.setTimeout(() => setBars(false), 3500);
  };
  useEffect(() => {
    show();
    return () => clearTimeout(hide.current);
  }, []);

  // One whole round, made in real time on a second canvas like a phone screen.
  const record = () => {
    if (!type || saving !== null) return;
    const c = Object.assign(document.createElement("canvas"), { width: 720, height: 1280 });
    const g = c.getContext("2d")!;
    drawFancam(g, 720, 1280, 0, star, false);
    const recorder = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 6_000_000 });
    const parts: Blob[] = [];
    let good = false;
    const start = performance.now();
    recorder.ondataavailable = (e) => e.data.size && parts.push(e.data);
    recorder.onstop = () => {
      stop.current = null;
      setSaving(null);
      if (!good) return;
      const file = new File(parts, `${star.name}-fancam-${star.date}.${type.includes("mp4") ? "mp4" : "webm"}`, { type: type.split(";")[0] });
      setVideo({ file, url: URL.createObjectURL(file) });
    };
    recorder.start(1000);
    setSaving(0);
    const timer = setInterval(() => {
      const t = performance.now() - start;
      if (t >= LONG) {
        good = true;
        stop.current?.();
        return;
      }
      drawFancam(g, 720, 1280, (t / 60_000) * BPM, star, false);
      setSaving(Math.floor((t / LONG) * 100));
    }, 1000 / 30);
    stop.current = () => {
      clearInterval(timer);
      if (recorder.state !== "inactive") recorder.stop();
    };
  };
  const save = () => {
    if (!video) return;
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [video.file] })) {
      void navigator.share({ files: [video.file] }).catch((e: Error) => e.name !== "AbortError" && toast("That didn’t work. Try once more."));
      return;
    }
    Object.assign(document.createElement("a"), { href: video.url, download: video.file.name }).click();
  };

  return (
    <dialog ref={box} className="whole fancam" aria-label={`Fancam of ${star.name}`} onClose={close} onPointerMove={show} onPointerDown={show} onFocus={show}>
      <canvas ref={canvas} role="img" aria-label={`${star.name} on stage`} />
      <div className="fancam-bar" data-hidden={bars || saving !== null || video ? undefined : ""}>
        {video ? (
          <button className="btn" onClick={save}>
            Save the video
          </button>
        ) : (
          type && (
            <button className="btn" disabled={saving !== null} onClick={record}>
              {saving === null ? "Make a video" : `Making it, ${saving}%`}
            </button>
          )
        )}
        <button className="btn" onClick={() => box.current?.close()}>
          Close
        </button>
      </div>
    </dialog>
  );
}
