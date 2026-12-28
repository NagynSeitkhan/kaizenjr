"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArtPet, type ArtHandle } from "@/components/ArtPet";
import { Clock, Lines, TADA, Ticker } from "@/components/Brutal";
import { Back, parentOf } from "@/components/Back";
import { useDash } from "@/components/Dash";
import { MailButton } from "@/components/Mailbox";
import { memberOf, useBias, useMembers } from "@/components/Face";
import { PetFrame, askForNewLine } from "@/components/PetFrame";
import { Flight, useFlight } from "@/components/Space";
import { backdrop, confetti, falling, fireworks } from "@/lib/backdrop";
import { cold } from "@/lib/brutal";
import { SoundButton } from "@/components/Sounds";
import { StickerButton } from "@/components/Stickers";
import { Road } from "@/components/Timers";
import { useMusic } from "@/lib/liveRadio";
import { play } from "@/lib/sound";
import { COCO } from "@/lib/station";
import { onFeed, type Pet, petStore, type Meal } from "@/lib/stage";
import { weatherWords } from "@/lib/weather";

const PAGES = [
  ["/", "Today"],
  ["/week", "Week"],
  ["/notes", "Notes"],
  ["/fun", "Fun"],
  ["/history", "History"],
  ["/settings", "Settings"],
] as const;
const YUM = ["Mmm. Crunchy.", "Tastes like progress.", "More please.", "Chef's kiss."];
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Where the squad was when the last page closed, so it can fly from there to this one.
let left: { path: string; box: DOMRect; at: number } | null = null;
// Which way a page is, in the order of the menu. The pages of Fun come right after it.
const placeOf = (path: string) => {
  const n = PAGES.findIndex(([href]) => href === path);
  return n >= 0 ? n : path === "/trash" ? 5.5 : 3.5;
};
// Out on one side of the sky and back in on the other, then a small bounce.
function flight(pet: HTMLElement, from: DOMRect, forward: boolean) {
  const to = pet.getBoundingClientRect();
  const wide = document.documentElement.clientWidth;
  const right = wide - to.left + 20;
  const gone = -to.right - 20;
  const [out, into] = forward ? [right, gone] : [gone, right];
  const tilt = forward ? 9 : -9;
  const start = `translate(${from.left + from.width / 2 - to.left - to.width / 2}px, ${from.bottom - to.bottom}px)`;
  const size = from.width / to.width;
  const seen = from.bottom > 40 && from.right > 0 && from.left < wide;
  const steps: Keyframe[] = [
    { transform: `${start} scale(${size})`, offset: 0, easing: "ease-out" },
    { transform: `${start} scale(${size * 1.05}, ${size * 0.9})`, offset: 0.1, easing: "cubic-bezier(.5, 0, .9, .6)" },
    { transform: `translate(${out}px, -34px) rotate(${tilt}deg)`, offset: 0.42 },
  ];
  const back: Keyframe[] = [
    { transform: `translate(${into}px, -34px) rotate(${tilt}deg)`, offset: seen ? 0.421 : 0, easing: "cubic-bezier(.15, .5, .4, 1)" },
    { transform: "translate(0, -22px)", offset: 0.84, easing: "ease-in" },
    { transform: "scale(1.06, .9)", offset: 0.92, easing: "ease-out" },
    { transform: "none", offset: 1 },
  ];
  return pet.animate(seen ? [...steps, ...back] : back, { duration: seen ? 1700 : 1150 });
}

const CHEERS = ["You've got this!", "Breathe. You know this.", "Band 9 energy!", "We're so proud of you!", "Go go go!"];
const PIECES = { snow: [16, 44, 90], rain: [22, 55, 100], blossom: [44, 44, 44] };
const FALLING = Object.fromEntries(Object.entries(PIECES).map(([what, counts]) => [what, counts.map((n) => falling(n, what === "rain") as CSSProperties[])]));

export function Sky({ stage }: { stage?: boolean }) {
  const { look, night, sun, picture, season, weather, nauryz, fireworks: bang } = useDash();
  const snow = weather ? weather.ground : season === "snow";
  const clouds = weather && weather.clouds;
  const scenery = useMemo(
    () => ({ __html: backdrop(look, night, { snow, stage, clouds, sun, nauryz }) + (bang ? `<g class="sky-high">${fireworks(look)}</g>` : "") }),
    [look, night, snow, clouds, stage, bang, sun, nauryz]
  );
  // It only snows or rains here when it does outside. The petals in spring are just for fun.
  const falls = weather?.falls ?? (season === "blossom" ? "blossom" : null);
  const indoors = !picture && (stage || look === "concert"); // no weather in there
  if (look === "brutal") return <Lines />;
  return (
    <>
      {picture ? (
        <div className="picture" style={{ backgroundImage: picture }} />
      ) : (
        <svg className="backdrop" viewBox="0 0 1800 300" aria-hidden="true" dangerouslySetInnerHTML={scenery} />
      )}
      {weather?.fog && !indoors && (
        <div className="fog" aria-hidden="true">
          <b />
          <b />
          <b />
        </div>
      )}
      {falls && !indoors && (
        <div className={`weather ${falls}`} style={{ "--wind": `${Math.round(Math.min(weather?.wind ?? 0, 60) * 5)}px` } as CSSProperties} aria-hidden="true">
          {FALLING[falls][(weather?.much ?? 2) - 1].map((style, i) => (
            <i key={i} style={style} />
          ))}
        </div>
      )}
    </>
  );
}

// The front page shows the date. The other pages have a title and are shorter, unless
// they're tall. On exam day everyone cheers, and the evening before they only say something kind.
export function Scene({
  title,
  sub,
  nextUp,
  tall,
  cheer,
  kind,
  back,
  mail,
}: {
  title?: string;
  sub?: string;
  nextUp?: string | null;
  tall?: boolean;
  cheer?: boolean;
  kind?: string;
  mail?: number; // letters nobody opened yet, on the front page
  back?: { name: string; onClick: () => void }; // instead of the page this one belongs to
}) {
  const { look, night, late, date, day, hour, picture, crown, weather, cake, nauryz, fireworks: newYear } = useDash();
  const star = useBias()?.who;
  const waver = memberOf(useMembers(), COCO)?.who;
  const station = useFlight();
  const music = !!useMusic();
  const path = usePathname();
  const pet = useSyncExternalStore(petStore.subscribe, petStore.get, petStore.server);
  const [arriving] = useState(() => !petStore.get()); // grows out of the ground once, not on every page

  const [flying, setFlying] = useState(false); // on the way from the last page
  const button = useRef<HTMLButtonElement | null>(null);
  const [eating, setEating] = useState(false);
  const [awake, setAwake] = useState(false); // poked at night
  const [saying, setSaying] = useState<string | null>(null);
  const body = useRef<SVGGElement>(null);
  const mouth = useRef<Element>(null);
  const art = useRef<ArtHandle>(null);
  const eyes = useRef<SVGGElement>(null);
  const pupils = useRef<SVGGElement>(null);
  const timer = useRef(0);
  const [round, setRound] = useState(0);
  const [stageBefore, setStageBefore] = useState(false); // so the stage doesn't pop in after the pet loads

  const own = pet?.kind === "custom"; // your own pictures
  const squad = pet?.kind === "squad" || own; // several characters, so it's wider
  // With a bedtime they follow that. Without one they sleep when it's late.
  const bed = pet?.bed;
  const sleeping = bed?.tucked || (!cheer && !newYear && !music && (bed ? bed.phase === "asleep" : late));
  const up = !!station.over && !bed?.tucked; // they get up for the space station
  const asleep = sleeping && !awake && !eating && !up;
  const indoors = !picture && (look === "concert" || !!pet?.wear.stage);
  const sleepy = (bed?.phase === "yawn" || pet?.rest === "short") && !cheer && !kind && !newYear;
  const each = squad && !asleep && !eating && !cheer && !kind; // everyone shows her own mood
  const mood = !pet ? "okay" : cheer || kind || eating ? "thriving" : pet.mood;
  const wish = Number(day.slice(5, 7)) === 1 ? "Happy New Year!" : `${24 - hour} ${hour === 23 ? "hour" : "hours"} until ${Number(day.slice(0, 4)) + 1}!`;
  // Until the first thing on the list is done, so later they talk about the day again.
  const today = pet && !pet.done ? (nauryz ? "Happy Nauryz! Eat more baursak!" : cake?.short) : undefined;
  const words =
    saying ??
    (!cheer && !kind && !newYear && !bed?.tucked ? station.line : null) ??
    (sleeping
      ? bed?.tucked
        ? "Zzz..."
        : "Zzz... go to sleep too..."
      : cheer
        ? CHEERS[round % CHEERS.length]
        : (kind ?? (newYear ? wish : (today ?? pet?.line ?? ""))));
  const brutal = look === "brutal";
  const stage = !picture && look !== "concert" && !brutal && (pet ? !!pet.wear.stage : stageBefore);

  const still = useRef(true);
  still.current = !!sleeping || !!cheer;
  useLayoutEffect(() => {
    const from = left;
    left = null;
    let trip: Animation | undefined;
    if (from && button.current && from.path !== path && Date.now() - from.at < 4000 && !still.current && !calm()) {
      const go = (trip = flight(button.current, from.box, placeOf(path) >= placeOf(from.path)));
      setFlying(true);
      go.onfinish = () => setFlying(false);
    }
    return () => {
      if (button.current) left = { path, box: button.current.getBoundingClientRect(), at: Date.now() };
      trip?.cancel();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function say(text: string | null, ms = 3200) {
    clearTimeout(timer.current);
    setSaying(text);
    timer.current = window.setTimeout(() => {
      setSaying(null);
      setAwake(false);
    }, ms);
  }
  const squash = (what: Element | null, ...f: [number, number][]) =>
    what?.animate(f.map(([x, y]) => ({ transform: `scale(${x}, ${y})` })), { duration: 150 * f.length, easing: "ease-in-out" }).finished;

  useEffect(() => {
    if (!cheer) return;
    const t = setInterval(() => setRound((n) => n + 1), 5000);
    return () => clearInterval(t);
  }, [cheer]);
  useEffect(() => {
    try {
      if (pet) localStorage.setItem("dash-stage", pet.wear.stage ? "on" : "");
      else setStageBefore(localStorage.getItem("dash-stage") === "on");
    } catch {} // no storage here, so it just appears a moment later
  }, [pet]);

  // Whoever has the job does a flip when it's done.
  function flip(who: string) {
    if (own) return art.current?.act(who, "flip");
    if (calm()) return;
    herSpot(who)?.animate([{ transform: "none" }, { transform: "translateY(-46px) rotate(180deg)" }, { transform: "rotate(360deg)" }], { duration: 950, easing: "ease-in-out" });
  }

  // Where she is, or null if she hasn't joined the squad yet. A plant and things without a girl use the middle.
  const herSpot = (who: string) => document.querySelector(`.pet [data-who="${CSS.escape(who)}"] .act`);
  function mouthOf(who?: string) {
    if (!who) return null;
    if (own) return art.current?.mouth(who) ?? null;
    const r = herSpot(who)?.getBoundingClientRect();
    return r && r.width > 8 ? { x: r.x + r.width / 2, y: r.y + r.height * 0.6 } : null;
  }

  // Food flies into the mouth of whoever has the job, one thing at a time, so quick clicks line up.
  const eat = useRef<(m: Meal) => Promise<void>>(async () => undefined);
  eat.current = async ({ text, left, top, last, who }) => {
    const voice = Math.max(0, pet?.cast.findIndex((c) => c.who === who) ?? 0); // each girl sounds a bit different
    if (!calm() && mouth.current) {
      const card = Object.assign(document.createElement("div"), { className: "food", textContent: text });
      card.style.left = `${left}px`;
      card.style.top = `${top}px`;
      document.querySelector(".dash")?.append(card);
      setEating(true);
      const her = mouthOf(who);
      const m = her ?? mouth.current.getBoundingClientRect();
      const dx = m.x - left - card.offsetWidth / 2;
      const dy = (m.y > 0 ? m.y : -80) - top - card.offsetHeight / 2;
      await card.animate(
        [
          { transform: "none" },
          { transform: `translate(${dx * 0.45}px, ${dy * 0.75 - 70}px) rotate(-8deg) scale(.8)`, offset: 0.55 },
          { transform: `translate(${dx}px, ${dy}px) rotate(12deg) scale(.08)` },
        ],
        { duration: 620, easing: "cubic-bezier(.45, 0, .7, 1)" }
      ).finished;
      card.remove();
      setEating(false);
      say(pick(YUM));
      play("nom", { voice });
      art.current?.chomp(her ? who : undefined);
      const bites: [number, number][] = [[1, 1], [1.1, 0.88], [0.96, 1.05], [1.07, 0.93], [1, 1]];
      if (own) await new Promise((r) => setTimeout(r, 750));
      else await squash(her && who ? herSpot(who) : body.current, ...bites);
      if (who) flip(who);
      if (who && (own || her)) play("flip");
      if (last) {
        if (who) await new Promise((r) => setTimeout(r, 900));
        art.current?.cheer();
        party();
        play("party");
      }
    } else {
      say(pick(YUM));
      play(last ? "party" : "nom", { voice });
    }
    if (last) say("I'm stuffed. Go rest!", 6000);
  };
  function party() {
    const m = mouth.current?.getBoundingClientRect();
    if (!m) return;
    for (let i = 0; i < 34; i++) {
      const size = 22 + Math.random() * 20;
      const bit = Object.assign(document.createElement("div"), {
        className: "bit",
        innerHTML: `<svg width="${size}" height="${size}" viewBox="0 0 22 22">${confetti(look, i)}</svg>`,
      });
      bit.style.left = `${m.x}px`;
      bit.style.top = `${m.y}px`;
      document.querySelector(".dash")?.append(bit);
      const dx = (Math.random() - 0.62) * Math.min(window.innerWidth, 1100);
      const up = -120 - Math.random() * 150;
      bit.animate(
        [
          { transform: "scale(.2)" },
          { transform: `translate(${dx * 0.6}px, ${up}px) rotate(${dx}deg)`, offset: 0.35, easing: "ease-in" },
          { transform: `translate(${dx}px, ${window.innerHeight * 0.7}px) rotate(${dx * 2}deg)`, opacity: 0 },
        ],
        { duration: 1700 + Math.random() * 900, easing: "ease-out" }
      ).onfinish = () => bit.remove();
    }
  }
  useEffect(() => {
    let queue = Promise.resolve();
    const off = onFeed((m) => {
      queue = queue.then(() => eat.current(m)).catch(() => setEating(false));
    });
    return () => {
      off();
      clearTimeout(timer.current);
    };
  }, []);

  // After a good night everyone jumps, once a day.
  const rested = pet?.rest === "well" && !sleeping;
  useEffect(() => {
    if (!rested || document.hidden) return;
    const t = setTimeout(() => {
      try {
        if (localStorage.getItem("dash-jumped") === day) return;
        localStorage.setItem("dash-jumped", day);
      } catch {}
      if (own) return art.current?.cheer();
      if (calm()) return;
      const girls = document.querySelectorAll(".pet .act");
      (girls.length ? [...girls] : [body.current]).forEach((g, i) =>
        g?.animate([{ transform: "none" }, { transform: "translateY(-52px) scale(.96, 1.06)" }, { transform: "scale(1.07, .92)" }, { transform: "none" }], { duration: 560, delay: i * 110, iterations: 3, easing: "ease-in-out" })
      );
    }, 1200);
    return () => clearTimeout(t);
  }, [rested, own, day]);

  // Someone waves at the space station while it’s above.
  const wave = useRef(() => {});
  wave.current = () => {
    const at = mouthOf(waver);
    if (!at || !waver || document.hidden) return;
    if (own) art.current?.act(waver, "hop");
    const hand = Object.assign(document.createElement("i"), { className: "wave-hand" });
    hand.style.left = `${at.x + 14}px`;
    hand.style.top = `${at.y - 40}px`;
    document.querySelector(".dash")?.append(hand);
    setTimeout(() => hand.remove(), 3000);
  };
  const waving = up && !!pet && !brutal;
  useEffect(() => {
    if (!waving) return;
    const first = setTimeout(() => wave.current(), 900);
    const again = setInterval(() => wave.current(), 11_000);
    return () => {
      clearTimeout(first);
      clearInterval(again);
    };
  }, [waving]);

  // After the brutal look, everyone is awake and very happy.
  const jump = useRef(() => {});
  jump.current = () => {
        setAwake(true);
        say("Surprise!!!", 7000);
        party();
        play("party");
        art.current?.cheer();
        if (!calm()) button.current?.animate([{ transform: "translateY(110%)" }, { transform: "translateY(-14%) scale(.97, 1.05)", offset: 0.6 }, { transform: "scale(1.05, .92)", offset: 0.8 }, { transform: "none" }], { duration: 900, easing: "ease-out" });
  };
  useEffect(() => {
    let t = 0;
    const tada = () => void (t = window.setTimeout(() => jump.current(), 500));
    window.addEventListener(TADA, tada);
    return () => {
      clearTimeout(t);
      window.removeEventListener(TADA, tada);
    };
  }, []);

  // The eyes follow the mouse.
  useEffect(() => {
    const look = (e: PointerEvent) => {
      const r = eyes.current?.getBoundingClientRect();
      if (!r || !r.width) return;
      const a = Math.atan2(e.clientY - r.y - r.height / 2, e.clientX - r.x - r.width / 2);
      pupils.current?.setAttribute("transform", `translate(${(Math.cos(a) * 4.5).toFixed(1)} ${(Math.sin(a) * 4.5).toFixed(1)})`);
    };
    window.addEventListener("pointermove", look, { passive: true });
    return () => window.removeEventListener("pointermove", look);
  }, []);

  function poke(e: MouseEvent) {
    art.current?.poke(e.clientX, e.clientY);
    if (!calm()) void squash(body.current, [1, 1], [1.12, 0.85], [0.94, 1.08], [1, 1]);
    if (sleeping) {
      setAwake(true);
      say("It's late. The essay can wait. Sleep can't.");
    } else if (nextUp && Math.random() < 0.35) say(`${nextUp} smells delicious.`);
    else {
      askForNewLine();
      say(null);
    }
  }

  // The pet grows a lot on its own page. Here it always stays big enough to be the star.
  const glow = !pet ? 0 : cheer ? 1 : pet.total ? pet.done / pet.total : 0;
  const scale = pet ? (squad ? pet.scale : 0.84 + (pet.scale - 0.62) * 0.5) : 1;

  return (
    <>
    <header
      className={`scene${title && !tall ? " short" : ""}${picture ? " has-picture" : ""}${stage ? " on-stage" : ""}`}
      style={{ "--glow": glow.toFixed(2) } as CSSProperties}
    >
      <Sky stage={stage} />
      {!stage && <Flight over={station.over} />}
      {title && <PetFrame hidden />}
      <div className="wrap">
        <nav aria-label="Pages">
          {PAGES.map(([href, name]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
              {brutal ? cold(name) : name}
            </Link>
          ))}
        </nav>
        {title && !tall && (
          <div className="top-left">
            <Back {...(back ?? parentOf(path))} />
            {!brutal && <StickerButton />}
          </div>
        )}
        {!title && (
          <div className="corner">
            {weather && (
              <a className="outside" href="https://open-meteo.com/" title="Weather data by Open-Meteo.com">
                {weatherWords(weather, night)}
                <span> in Astana</span>
              </a>
            )}
            {mail !== undefined && !brutal && <MailButton waiting={mail} />}
            <span className="corner-pair">
              <SoundButton />
              {!brutal && <StickerButton />}
            </span>
          </div>
        )}
        <div className="hello">
          {brutal ? (
            <>
              <h1>{title ? cold(title) : date.split(", ")[0]}</h1>
              {title ? (
                <p>{sub && cold(sub)}</p>
              ) : (
                <p>
                  {date.split(", ")[1]} <Clock />
                </p>
              )}
            </>
          ) : (
            <>
              <h1>{title ?? date}</h1>
              <p>{title ? sub : pet?.facts}</p>
            </>
          )}
        </div>
        {pet && !brutal && (
          <>
            <p className="bubble" key={words}>
              {words}
            </p>
            <button
              ref={(el) => {
                if (el) button.current = el; // and still knows it while this page closes
              }}
              className={`pet${flying ? " in-flight" : ""}${arriving ? " arriving" : ""}${squad ? " squad" : ""}${own ? " own" : ""}${each ? " each" : ""}${eating ? " eating" : ""}${asleep ? " asleep" : ""}${sleepy ? " sleepy" : ""}${sleeping || indoors ? " inside" : ""}`}
              data-mood={squad && asleep ? "asleep" : mood}
              onClick={poke}
              aria-label={`Poke ${pet.name}`}
            >
              {own ? (
                <>
                  <ArtPet
                    handle={art}
                    star={star}
                    wear={crowned(sleeping || indoors ? indoorsOnly(pet.wear) : pet.wear, crown && !sleeping ? star : undefined)}
                    state={{
                      mood,
                      moods: Object.fromEntries(pet.cast.map((c) => [c.who, cheer || kind || eating ? "thriving" : c.mood])),
                      asleep,
                      sleepy,
                      flying: pet.flying || flying || !!cheer,
                      cheering: !!cheer,
                    }}
                  />
                  <i ref={mouth as React.Ref<HTMLElement>} className="middle" />
                </>
              ) : (
              <svg viewBox={squad ? "-215 -300 430 330" : "-130 -300 260 330"} aria-hidden="true">
                <g ref={body} className="body">
                  <g style={{ transform: `scale(${scale.toFixed(3)})`, "--droop": pet.droop } as CSSProperties}>
                    {!squad && look === "pixel" && (
                      <path d="M-62-150C-120-90-150-20-138 22H138C150-20 120-90 62-150Z" fill="#1fa2e6" stroke="#22124d" strokeWidth="5" />
                    )}
                    <g dangerouslySetInnerHTML={{ __html: pet.drawing }} />
                    {!squad && look === "bunny" && <BunnyEars dy={pet.top + 152} />}
                    {squad ? (
                      <circle ref={mouth as React.Ref<SVGCircleElement>} cy="-66" r="1" fill="none" />
                    ) : (
                      <g transform={`translate(0 ${pet.face})`}>
                        {look === "pixel" && <path d="M-84-104H84V-66H18L0-78L-18-66H-84Z" fill="#22124d" />}
                        {asleep ? (
                          <path className="ink-line" d="M-45-86q12 11 24 0M21-86q12 11 24 0" style={look === "pixel" ? { stroke: "#fff" } : undefined} />
                        ) : (
                          <g ref={eyes}>
                            <circle cx="-33" cy="-85" r="13" fill="#fff" />
                            <circle cx="33" cy="-85" r="13" fill="#fff" />
                            <g ref={pupils} fill="#2b1420">
                              <circle cx="-33" cy="-85" r="7.5" />
                              <circle cx="33" cy="-85" r="7.5" />
                            </g>
                            {sleepy && <path className="ink-line" d="M-47-88h28M19-88h28" />}
                          </g>
                        )}
                        <Mouth mood={eating ? "eating" : asleep ? "asleep" : mood} />
                        <circle ref={mouth as React.Ref<SVGCircleElement>} cy="-38" r="1" fill="none" />
                      </g>
                    )}
                    {pet.over && <g dangerouslySetInnerHTML={{ __html: pet.over }} />}
                  </g>
                </g>
              </svg>
              )}
              {asleep && (
                <span className="zzz" aria-hidden="true">
                  <i>z</i>
                  <i>z</i>
                  <i>z</i>
                </span>
              )}
              {asleep && bed?.tucked && (
                <svg className="blanket" viewBox="0 0 400 80" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 80V22Q25 2 50 16T100 16T150 16T200 16T250 16T300 16T350 16T400 22V80Z" fill="#8f7be8" />
                  <path d="M0 44H400M66 14V80M133 14V80M200 14V80M266 14V80M333 14V80" stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeDasharray="8 7" fill="none" />
                </svg>
              )}
            </button>
          </>
        )}
      </div>
    </header>
    {brutal && !title && <Ticker />}
    <Road />
    </>
  );
}

// The bias of the day wears a crown, and no hat over it.
function crowned(wear: Pet["wear"], star: string | undefined): Pet["wear"] {
  if (!star || wear.party || wear.ornament) return wear;
  return { ...wear, who: { ...wear.who, [star]: { ...wear.who?.[star], crown: true, hat: false } } };
}
// Scarves, hats and umbrellas are only for outside.
function indoorsOnly({ scarf, hat, umbrella, ...rest }: Pet["wear"]): Pet["wear"] {
  return rest;
}

function Mouth({ mood }: { mood: string }) {
  if (mood === "eating")
    return (
      <>
        <ellipse cy="-38" rx="27" ry="24" fill="#2b1420" />
        <ellipse cy="-24" rx="15" ry="8" fill="#ff7d9c" />
      </>
    );
  if (mood === "thriving") return <path d="M-19-58h38c0 32-38 32-38 0Z" fill="#2b1420" />;
  if (mood === "asleep") return <path className="ink-line" d="M-9-50q9 8 18 0" />;
  if (mood === "okay") return <path className="ink-line" d="M-15-52q15 14 30 0" />;
  return (
    <>
      <path className="ink-line" d={mood === "wilted" ? "M-17-42q17-18 34 0" : "M-12-46q12-9 24 0"} />
      {mood === "wilted" && <path d="M-46-66c9 13 9 21 0 21s-9-8 0-21Z" fill="#8fd0f0" />}
    </>
  );
}

function BunnyEars({ dy }: { dy: number }) {
  return (
    <g transform={`translate(0 ${dy})`} fill="none" stroke="#1f2f66" strokeWidth="5">
      <path d="M-50-140C-84-186-78-262-48-266C-18-262-16-190-26-146M50-140C84-186 78-262 48-266C18-262 16-190 26-146" fill="#fff" />
      <path d="M-46-160C-62-190-60-238-48-242C-34-238-32-194-37-160ZM46-160C62-190 60-238 48-242C34-238 32-194 37-160Z" fill="#ffb8cd" stroke="none" />
      <path d="M-78-118C-44-164 44-164 78-118" stroke="#fff" strokeWidth="13" strokeLinecap="round" />
    </g>
  );
}
