"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { artReady, type Stage } from "@/components/ArtPet";
import { useArt, usePet } from "@/components/Face";
import { dress } from "@/components/PetFrame";
import { toast, type Character, type Item, type Outfit, type Paint, type Wear } from "@/lib/stage";

const COLORS: [string, string][] = [
  ["Pink", "#ff4f9e"],
  ["Red", "#ff5b4d"],
  ["Orange", "#ff9a3d"],
  ["Yellow", "#ffd45c"],
  ["Lime", "#b7e04a"],
  ["Green", "#3fae5a"],
  ["Mint", "#8fe0c8"],
  ["Sky blue", "#4fc3f0"],
  ["Blue", "#4d6fe8"],
  ["Violet", "#9a6fe0"],
  ["White", "#ffffff"],
  ["Black", "#2b1420"],
];
const PAINTS: [Paint, string][] = [
  ["bow", "Bow"],
  ["stick", "Lightstick"],
  ["stars", "Glasses"],
  ["crown", "Crown"],
  ["wings", "Wings"],
  ["warm", "Winter clothes"],
  ["smoke", "Smoke"],
];
const ICONS: Record<Item, [string, number, number, number, number, boolean?][]> = {
  bow: [["bow", 0, 0, 1, 0]],
  stick: [["stick", 0, 28, 0.95, 10]],
  stars: [
    ["star", -34, 0, 0.3, 0],
    ["star", 34, 0, 0.3, 0],
  ],
  crown: [["crown", 0, 28, 0.95, 0]],
  wings: [
    ["wing", 0, 18, 0.8, 0],
    ["wing", 0, 18, 0.8, 0, true],
  ],
  stage: [],
};
const STAGE = '<path d="M-70 30H70L82 48H-82Z" fill="#8f7be8"/><path d="M-50-50L-66 30H-10ZM50-50L66 30H10Z" fill="#ffd45c"/><path d="M-60-50H60" stroke="#22124d" stroke-width="8" stroke-linecap="round"/>';
const days = (n: number) => (n === 1 ? "1 more full day" : `${n} more full days`);
const wears = (wear: Wear, who: string | null, item: Item) => (who ? wear.who?.[who]?.[item] : undefined) ?? !!wear[item];

// The clothes are part of the pet's own save, so every change goes to PetFrame and
// comes back as a new pet. That's also how the header on this page changes with it.
export function DressingRoom() {
  const pet = usePet();
  const art = useArt();
  const [who, setWho] = useState<string | null>(null); // null is everyone
  const [paint, setPaint] = useState<Paint>("bow");
  const [ready, setReady] = useState(false);
  useEffect(() => void artReady().then(() => setReady(true), () => undefined), []);

  if (!pet?.closet || !ready) return <p className="dressing-wait">Turning the lights on...</p>;
  const { closet } = pet;
  const own = pet.kind === "custom";
  const parts = art.filter((p) => !p.off);
  const names = own ? parts.map((p) => p.id) : pet.kind === "squad" ? pet.crew : [];
  const one = names.length ? names.find((n) => n === who) ?? null : "plant";
  const seen = names.length ? (one ? [one] : names) : ["plant"];

  const worn = (item: Item) => seen.some((w) => wears(closet.wear, w, item));
  const paints = PAINTS.filter(([p]) => p === "smoke" || (p === "warm" ? pet.wear.scarf || pet.wear.umbrella : worn(p)));
  const painting = paints.some(([p]) => p === paint) ? paint : paints[0][0];
  const colors = new Set(seen.map((w) => closet.wear.who?.[w]?.c?.[painting] ?? ""));
  const color = colors.size === 1 ? [...colors][0] : null;
  const picture = (w: string) => (own ? <Dressed part={parts.find((p) => p.id === w)!} wear={pet.wear} /> : <Drawn svg={closet.drawn[w]} />);
  const set = (c: string | null) => dress({ do: "color", who: names.length ? one : "plant", item: painting, color: c });

  return (
    <div className="dressing">
      <section aria-label="Mirror" className="vanity">
        <div className="mirror">
          <div className="glass">
            {own ? <Reflection parts={one ? parts.filter((p) => p.id === one) : parts} wear={pet.wear} /> : one === "plant" ? <Drawn svg={pet.drawing + pet.over} plant /> : one ? <Drawn svg={closet.drawn[one]} /> : <Drawn svg={pet.drawing} wide />}
          </div>
        </div>
        {names.length > 0 && (
          <div className="lineup" role="group" aria-label="Who to dress">
            <button aria-pressed={!one} onClick={() => setWho(null)}>
              Everyone
            </button>
            {names.map((n, i) => (
              <button key={n} aria-pressed={n === one} aria-label={`Number ${i + 1}`} onClick={() => setWho(n)}>
                {picture(n)}
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="wardrobe">
        <section className="panel" aria-labelledby="clothesH">
          <h2 id="clothesH">{one === "plant" ? "Clothes" : one ? "Just this one" : "Everyone"}</h2>
          <ul className="clothes">
            {closet.items
              .filter(([item]) => item !== "stage" || !one || !names.length)
              .map(([item, need, name]) => {
                const open = closet.days >= need;
                const on = open && (one && names.length ? wears(closet.wear, one, item) : !!closet.wear[item]);
                const some = open && !on && !one && worn(item);
                return (
                  <li key={item}>
                    <button
                      disabled={!open}
                      aria-pressed={on}
                      onClick={() => {
                        dress({ do: "wear", who: names.length ? one : null, item, on: !on });
                        if (!on && item !== "stage") setPaint(item);
                      }}
                    >
                      <Icon item={item} />
                      <b>{name}</b>
                      <span>{!open ? days(need - closet.days) : on ? "On" : some ? "Some of them" : "Off"}</span>
                    </button>
                  </li>
                );
              })}
          </ul>
          <div className="row">
            <button className="btn" onClick={() => dress({ do: "surprise", who: names.length ? one : null })}>
              Surprise me
            </button>
            <button className="btn plain" onClick={() => dress({ do: "plain", who: names.length ? one : null })}>
              Take it all off
            </button>
          </div>
        </section>

        <section className="panel" aria-labelledby="colorsH">
          <h2 id="colorsH">Colors</h2>
          <div className="views" role="group" aria-label="What to color">
            {paints.map(([p, name]) => (
              <button key={p} aria-pressed={p === painting} onClick={() => setPaint(p)}>
                {name}
              </button>
            ))}
          </div>
          <div className="paints" role="group" aria-label="Color">
            <button className="auto" aria-pressed={color === ""} onClick={() => set(null)}>
              {painting === "crown" ? "Gold" : painting === "wings" ? "Feathers" : "Their own"}
            </button>
            {COLORS.map(([name, c]) => (
              <button key={c} aria-label={name} title={name} aria-pressed={color === c} style={{ background: c }} onClick={() => set(c)} />
            ))}
            <label title="Any color">
              <input type="color" aria-label="Any color" value={color || "#ff4f9e"} onChange={(e) => set(e.target.value)} />
            </label>
          </div>
          {painting === "smoke" && <p className="sub">You see it when they fly.</p>}
        </section>

        <Outfits outfits={closet.outfits} parts={own ? parts : null} kind={pet.kind} />
      </div>
    </div>
  );
}

function Outfits({ outfits, parts, kind }: { outfits: Outfit[]; parts: Character[] | null; kind: string }) {
  const [name, setName] = useState("");
  function save(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    dress({ do: "save", name: name.trim() });
    setName("");
    toast("Outfit saved.");
  }
  return (
    <section className="panel" aria-labelledby="outfitsH">
      <h2 id="outfitsH">Saved outfits</h2>
      {outfits.length === 0 && <p className="sub">Dress them, give it a name, and it’s one tap away next time.</p>}
      <ul className="outfits">
        {outfits.map((o) => (
          <li key={o.id}>
            <button
              className="outfit"
              onClick={() => {
                dress({ do: "put", id: o.id });
                toast(`Wearing “${o.name}”.`);
              }}
            >
              {parts && o.kind === kind && (
                <span className="outfit-faces">
                  {parts.slice(0, 3).map((p) => (
                    <Dressed key={p.id} part={p} wear={{ ...(o.wear as Wear), who: o.who }} />
                  ))}
                </span>
              )}
              <b>{o.name}</b>
            </button>
            <button
              className="link"
              aria-label={`Remove ${o.name}`}
              onClick={() => {
                dress({ do: "drop", id: o.id });
                toast("Outfit removed.", () => dress({ do: "undrop", outfit: o }));
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      {outfits.length < 12 && (
        <form className="new-note-end" onSubmit={save}>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="Like: concert night" aria-label="Name for this outfit" />
          <button className="btn">Save outfit</button>
        </form>
      )}
    </section>
  );
}

// A living picture of whoever stands in front of it, drawn by the same script as the header.
function Reflection({ parts, wear }: { parts: Character[]; wear: Wear }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const showing = JSON.stringify([wear, parts.map((p) => p.id)]);
  useEffect(() => {
    stage.current = window.PetArt!.stage(canvas.current!);
    stage.current.set({ mood: "thriving", moods: {}, asleep: false, sleepy: false, flying: false, cheering: false });
    return () => stage.current?.stop();
  }, []);
  const alone = parts.length === 1 ? parts[0].id : null;
  const before = useRef(alone);
  useEffect(() => {
    const turn = before.current !== alone;
    before.current = alone;
    void stage.current?.show(parts, wear).then(() => turn && alone && stage.current?.act(alone, "flip"), () => undefined);
  }, [showing]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={canvas} onClick={(e) => stage.current?.poke(e.clientX, e.clientY)} aria-hidden="true" />;
}

// One of your own characters, dressed, standing still.
function Dressed({ part, wear }: { part: Character; wear: Wear }) {
  const box = useRef<HTMLSpanElement>(null);
  const showing = JSON.stringify([wear, part.id]);
  useEffect(() => {
    const img = new Image();
    let gone = false;
    img.onload = () => {
      if (gone || !window.PetArt) return;
      const cv = window.PetArt.dress(img, part, wear);
      box.current?.replaceChildren(cv);
    };
    img.src = part.src;
    return () => {
      gone = true;
    };
  }, [showing]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={box} className="dressed" aria-hidden="true" />;
}

const Drawn = ({ svg, wide, plant }: { svg: string | undefined; wide?: boolean; plant?: boolean }) => (
  <svg className="asker drawn" viewBox={wide ? "-215 -290 430 320" : plant ? "-165 -330 330 350" : "-140 -275 280 305"} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg ?? "" }} />
);

function Icon({ item }: { item: Item }) {
  const html = item === "stage" ? STAGE : ICONS[item].map(([name, x, y, k, turn, flip]) => window.PetArt!.wearSvg(name, x, y, k, turn, item === "wings" ? "#fff" : item === "crown" ? "#ffd45c" : "#ff8ac0", flip, "#ff4f9e")).join("");
  return <svg viewBox="-85 -58 170 116" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}
