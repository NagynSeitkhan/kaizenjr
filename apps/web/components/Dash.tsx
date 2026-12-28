"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Reveal, TADA } from "@/components/Brutal";
import { Desktop } from "@/components/Desktop";
import { RadioBar, Sounds } from "@/components/Sounds";
import { Sparkles } from "@/components/Sparkles";
import { Timers } from "@/components/Timers";
import { Stickers } from "@/components/Stickers";
import { isCute } from "@/lib/brutal";
import type { Look } from "@/lib/look";
import { toastStore } from "@/lib/stage";
import { DARK, skyCss, sunAt, type Sun } from "@/lib/sun";
import { isNauryz, partyOn, type Party } from "@/lib/parties";
import type { Weather } from "@/lib/weather";

interface DashInfo {
  look: Look;
  before: Look; // the one the brutal look turns back into
  brutal: boolean; // cold words and nobody cute. Not on the pages about the squad itself
  cover: boolean; // private things are covered
  night: boolean; // it's dark outside, which in winter is at 5 already
  late: boolean; // time to sleep
  sun: Sun;
  date: string;
  day: string; // 2027-01-06
  hour: number;
  season: "snow" | "blossom" | null;
  party: boolean; // hats on for New Year's Eve, until 2 in the morning
  fireworks: boolean; // the same, but from the evening
  cake: Party | null; // a birthday or a debut day of their favourite groups
  nauryz: boolean;
  preview: string; // "birthday" or "nauryz" when it's only a look before the day
  picture: string | null;
  crown: boolean; // the bias of the day wears one
  weather: Weather | null; // null until it's known
}
const Info = createContext<DashInfo | null>(null);
export function useDash(): DashInfo {
  const info = useContext(Info);
  if (!info) throw new Error("useDash() only works inside <Dash>");
  return info;
}

const NIGHT_FROM = 21;
const NIGHT_TO = 6;
function clock(now: number, timeZone: string) {
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(now));
  const day = new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
  const [, month, date] = day.split("-").map(Number);
  const eve = month === 12 && date === 31 && hour >= 18;
  const sun = sunAt(now);
  return {
    day,
    hour,
    season: month === 12 || month < 3 ? ("snow" as const) : month < 6 ? ("blossom" as const) : null,
    party: (month === 12 && date === 31) || (month === 1 && date === 1 && hour < 2),
    fireworks: eve || (month === 1 && date === 1 && hour < 2),
    cake: partyOn(day),
    nauryz: isNauryz(day),
    preview: "",
    night: sun.up < DARK || eve,
    late: hour >= NIGHT_FROM || hour < NIGHT_TO || eve,
    sun,
    date: new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long", month: "long", day: "numeric" }).format(now),
  };
}

// To see something before it comes: ?preview=party, birthday or nauryz, or one of these for the sky.
const SOONER: Record<string, Pick<Sun, "up" | "across">> = { sunrise: { up: 1, across: -0.7 }, noon: { up: 14, across: 0 }, sunset: { up: 1.5, across: 0.7 }, dusk: { up: -5, across: 0.9 }, night: { up: -20, across: 1.9 } };

const MINUTE = 60_000;
const KEPT = "dash-weather"; // the last answer, so a new page doesn't start with an empty sky
function useWeather() {
  const [weather, setWeather] = useState<Weather | null>(null);
  useEffect(() => {
    let at = 0;
    try {
      const kept = JSON.parse(localStorage.getItem(KEPT) ?? "null");
      if (kept && Date.now() - kept.at < 60 * MINUTE) {
        setWeather(kept.weather);
        at = kept.at;
      }
    } catch {}
    async function ask() {
      if (document.hidden || Date.now() - at < 14 * MINUTE) return;
      const before = at;
      at = Date.now();
      try {
        const r = await fetch("/api/weather", { redirect: "manual" }); // the login page isn't allowed to ask
        const next: Weather | null = r.ok ? await r.json() : null;
        if (!next) {
          if (Date.now() - before > 120 * MINUTE) setWeather(null);
          return;
        }
        setWeather(next);
        localStorage.setItem(KEPT, JSON.stringify({ at, weather: next }));
      } catch {}
    }
    void ask();
    const timer = setInterval(ask, MINUTE);
    document.addEventListener("visibilitychange", ask);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ask);
    };
  }, []);
  return weather;
}

export function Dash({
  look,
  before,
  cover,
  crown,
  picture,
  now,
  timeZone,
  fonts,
  children,
}: {
  look: Look;
  before: Look;
  cover: boolean;
  crown: boolean;
  picture: string | null;
  now: number;
  timeZone: string;
  fonts: string;
  children: ReactNode;
}) {
  // Starts from the server's time, so the server and the browser agree on the
  // first paint. After that it follows the clock even if the page stays open.
  const path = usePathname();
  const [time, setTime] = useState(() => clock(now, timeZone));
  useEffect(() => {
    const check = () => {
      const next = clock(Date.now(), timeZone);
      const preview = new URLSearchParams(window.location.search).get("preview") ?? "";
      if (preview === "party") Object.assign(next, { party: true, fireworks: true, night: true, late: true, hour: 23, sun: { ...next.sun, ...SOONER.night } });
      if (preview === "birthday") Object.assign(next, { preview, cake: next.cake ?? partyOn("2026-12-28") });
      if (preview === "smog") Object.assign(next, { preview });
      if (preview === "nauryz") Object.assign(next, { preview, nauryz: true, cake: null });
      if (Object.hasOwn(SOONER, preview)) Object.assign(next, { sun: { ...next.sun, ...SOONER[preview] }, night: SOONER[preview].up < DARK });
      setTime((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    check();
    const timer = setInterval(check, 30_000);
    return () => clearInterval(timer);
  }, [timeZone, path]);

  const weather = useWeather();
  const login = path === "/login"; // nothing to hear there, and the sounds are behind it

  // Your friends are still looking right after the surprise, so what was covered stays
  // covered until the page loads again.
  const [guests, setGuests] = useState(false);
  useEffect(() => {
    const here = () => setGuests(true);
    window.addEventListener(TADA, here);
    return () => window.removeEventListener(TADA, here);
  }, []);

  const cute = isCute(path);
  const info = { look, before, brutal: look === "brutal" && !cute, cover: (look === "brutal" || guests) && cover, picture: look === "brutal" ? null : picture };

  return (
    <Info.Provider value={{ ...info, crown, weather: time.preview === "smog" && weather ? { ...weather, air: 168 } : weather, ...time }}>
      <div className={`dash ${fonts}`} data-look={look} data-night={time.night || undefined} data-cute={cute || undefined} style={{ "--sky": skyCss(look, time.sun) } as CSSProperties}>
        <Timers off={login}>{children}</Timers>
        {look === "y2k" && <Sparkles />}
        {look === "y2k" && !login && <Desktop />}
        {!login && <Sounds />}
        {!login && <RadioBar />}
        {!login && look !== "brutal" && <Stickers />}
        {!login && <Reveal />}
        <Toast />
      </div>
    </Info.Provider>
  );
}

function Toast() {
  const message = useSyncExternalStore(toastStore.subscribe, toastStore.get, toastStore.server);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => toastStore.set(null), message.undo ? 7000 : 5000);
    return () => clearTimeout(timer);
  }, [message]);
  return (
    <div role="status">
      {message && (
        <div className="toast">
          {message.text}
          {message.undo && (
            <button
              onClick={() => {
                toastStore.set(null);
                message.undo?.();
              }}
            >
              {message.label ?? "Undo"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
