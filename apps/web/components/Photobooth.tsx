"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { artReady } from "@/components/ArtPet";
import { useBadges } from "@/components/Badges";
import { useDash } from "@/components/Dash";
import { useArt, useFace, useMembers, usePet, type Member } from "@/components/Face";
import { drawShot, drawStrip, FRAMES, POSES, SHOT, type Guest } from "@/lib/booth";
import { COLORS, nameOf } from "@/lib/chat";
import { pictureOf, savePicture } from "@/lib/portrait";
import { toast, type Wear } from "@/lib/stage";

const PROPS: { name: string; wear: Wear }[] = [
  { name: "Nothing", wear: {} },
  { name: "Star glasses", wear: { stars: true } },
  { name: "Bows", wear: { bow: true } },
  { name: "Crowns", wear: { crown: true } },
  { name: "Party hats", wear: { party: true } },
];
const COUNT = 3; // seconds before every flash
const MOST = 6;
const LONGEST = 18;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Shot {
  pose: number;
  guests: Guest[];
}

export function Photobooth({ names }: { names: Record<string, string> }) {
  const members = useMembers();
  const pet = usePet();
  const art = useArt();
  const { day } = useDash();
  const findBadges = useBadges();
  const [out, setOut] = useState<number[]>([]); // who waits outside
  const [prop, setProp] = useState(0);
  const [pose, setPose] = useState(0);
  const [frame, setFrame] = useState(0);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [left, setLeft] = useState<number | null>(null); // seconds, null when nothing is running
  const [shots, setShots] = useState<Shot[]>([]);
  const [flash, setFlash] = useState(false);
  const screen = useRef<HTMLCanvasElement>(null);
  const own = pet?.kind === "custom";
  const inside = members.filter((m) => !out.includes(m.n)).slice(0, MOST);
  const name = (m: Member) => (members.length > 1 ? nameOf({ names }, m.n) : (pet?.name ?? ""));

  // Everyone gets ready.
  const who = JSON.stringify([inside.map((m) => m.who), art.map((c) => [c.id, c.src.length]), prop, own, !!pet]);
  useEffect(() => {
    let gone = false;
    void (async () => {
      const wear = PROPS[own ? prop : 0].wear;
      if (own && prop) await artReady();
      const all = await Promise.all(
        inside.map(async (m): Promise<Guest> => {
          const part = art.find((c) => c.id === m.who);
          const p = await pictureOf(m, part, pet?.faces[m.who]);
          const dressed = part && prop && window.PetArt ? window.PetArt.dress(p.picture, part, wear) : null;
          // The dressed one has room around for what they wear (SIDE and OVER in pet-art.js).
          return dressed ? { ...p, picture: dressed, pad: 0.32, over: 0.3 } : { ...p, pad: 0, over: 0 };
        })
      );
      if (!gone) setGuests(all);
    })().catch(() => !gone && toast("The pictures didn’t load. Try again."));
    return () => {
      gone = true;
    };
  }, [who]); // eslint-disable-line react-hooks/exhaustive-deps

  // The screen of the booth.
  useEffect(() => {
    const g = screen.current?.getContext("2d");
    if (!g || shots.length === 4) return;
    let frameId = 0;
    const still = calm();
    const paint = (ms: number) => {
      drawShot(g, 0, 0, FRAMES[frame], guests, pose, still ? 0 : ms / 1000);
      if (!still) frameId = requestAnimationFrame(paint);
    };
    paint(0);
    return () => cancelAnimationFrame(frameId);
  }, [guests, pose, frame, shots.length]);

  // Three, two, one.
  const now = useRef({ pose, guests });
  now.current = { pose, guests };
  useEffect(() => {
    if (left === null) return;
    if (left > 0) {
      const t = setTimeout(() => setLeft(left - 1), 1000);
      return () => clearTimeout(t);
    }
    const last = shots.length === 3;
    setShots([...shots, { ...now.current }]);
    setFlash(true);
    const off = setTimeout(() => setFlash(false), 260);
    const next = setTimeout(() => {
      if (last) {
        setLeft(null);
        void findBadges("booth");
        return;
      }
      const used = [...shots.map((s) => s.pose), now.current.pose];
      const fresh = POSES.map((_, i) => i).filter((i) => !used.includes(i));
      setPose(fresh[Math.floor(Math.random() * fresh.length)]);
      setLeft(COUNT);
    }, 700);
    return () => {
      clearTimeout(off);
      clearTimeout(next);
    };
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  const running = left !== null;
  if (shots.length === 4 && !running) return <Result shots={shots} frame={frame} setFrame={setFrame} day={day} alone={inside.length === 1 ? name(inside[0]) : ""} again={() => setShots([])} />;
  return (
    <section className="panel booth" aria-labelledby="boothH">
      <h2 id="boothH">{running ? `Picture ${Math.min(4, shots.length + (left === 0 ? 0 : 1))} of 4` : "Who’s coming in?"}</h2>
      <div className="booth-in">
        <div className="booth-screen">
          <canvas ref={screen} width={SHOT.w} height={SHOT.h} role="img" aria-label={`${inside.map(name).join(", ")}: ${POSES[pose]}`} />
          {running && left > 0 && <span className="booth-count" key={`${shots.length}${left}`} aria-live="assertive">{left}</span>}
          {flash && <span className="booth-flash" />}
          <ol className="booth-lights" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} data-on={i < shots.length || undefined} />
            ))}
          </ol>
        </div>
        <div className="booth-side">
          {!running && members.length > 1 && (
            <ul className="booth-who">
              {members.map((m) => (
                <li key={m.who}>
                  <Guests member={m} name={name(m)} on={inside.includes(m)} flip={() => setOut((o) => (o.includes(m.n) ? o.filter((n) => n !== m.n) : inside.length > 1 ? [...o, m.n] : o))} />
                </li>
              ))}
            </ul>
          )}
          <Choice title="Pose" options={[...POSES]} value={pose} set={setPose} />
          {own && <Choice title="Props" options={PROPS.map((p) => p.name)} value={prop} set={setProp} />}
          {!running && (
            <div className="row">
              <button className="btn" disabled={!guests.length} onClick={() => setLeft(COUNT)}>
                Take four pictures
              </button>
            </div>
          )}
          {running && <p className="sub">Quick, pick another pose before the flash!</p>}
        </div>
      </div>
    </section>
  );
}

function Guests({ member, name, on, flip }: { member: Member; name: string; on: boolean; flip: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={flip} style={{ "--her": COLORS[member.n % COLORS.length] } as CSSProperties}>
      <span className="avatar">{useFace(member.who)}</span>
      {name}
    </button>
  );
}

function Choice({ title, options, value, set }: { title: string; options: string[]; value: number; set: (n: number) => void }) {
  return (
    <div className="booth-choice" role="group" aria-label={title}>
      <b>{title}</b>
      {options.map((o, i) => (
        <button type="button" key={o} aria-pressed={i === value} onClick={() => set(i)}>
          {o}
        </button>
      ))}
    </div>
  );
}

function Result({ shots, frame, setFrame, day, alone, again }: { shots: Shot[]; frame: number; setFrame: (n: number) => void; day: string; alone: string; again: () => void }) {
  const [text, setText] = useState(alone || "best day ever");
  const [stick, setStick] = useState(true);
  const [photo, setPhoto] = useState<{ url: string; file: File } | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus(), []);
  useEffect(() => {
    let gone = false;
    let url = "";
    const wait = setTimeout(async () => {
      const style = getComputedStyle(document.querySelector(".dash")!);
      const font = `${style.getPropertyValue("--f-han") || "Impact"}, "Arial Black", sans-serif`;
      await document.fonts.load(`400 40px ${font}`).catch(() => undefined);
      const canvas = document.createElement("canvas");
      drawStrip(canvas, { frame: FRAMES[frame], poses: shots.map((s) => s.pose), guests: shots.map((s) => s.guests), text: text.trim(), date: day.replaceAll("-", "."), font, stickers: stick });
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
      if (gone || !blob) return;
      url = URL.createObjectURL(blob);
      setPhoto({ url, file: new File([blob], `four-cuts-${day}.png`, { type: "image/png" }) });
    }, 120);
    return () => {
      gone = true;
      clearTimeout(wait);
      if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); // the old one stays until the new one is here
    };
  }, [shots, frame, text, stick, day]);
  return (
    <section className="panel booth-done" aria-labelledby="stripH">
      <div className="strip-out">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo && <img src={photo.url} alt="Your strip with four pictures" />}
      </div>
      <div>
        <h2 id="stripH" ref={head} tabIndex={-1}>
          Look at them!
        </h2>
        <Choice title="Frame" options={FRAMES.map((f) => f.name)} value={frame} set={setFrame} />
        <Choice title="Stickers" options={["On", "Off"]} value={stick ? 0 : 1} set={(n) => setStick(n === 0)} />
        <label className="booth-text">
          <b>Written at the bottom</b>
          <input className="field" value={text} maxLength={LONGEST} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className="row">
          <button className="btn" disabled={!photo} onClick={() => photo && savePicture(photo.file, photo.url, () => toast("That didn’t work. Hold your finger on the picture to save it."))}>
            Save the strip
          </button>
          <button className="btn plain" onClick={again}>
            Take new ones
          </button>
        </div>
        <p className="sub">It’s made on this device and not saved anywhere else.</p>
      </div>
    </section>
  );
}
