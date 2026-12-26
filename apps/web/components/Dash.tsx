"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { RadioBar, Sounds } from "@/components/Sounds";
import type { Look } from "@/lib/look";
import { toastStore } from "@/lib/stage";
import type { Weather } from "@/lib/weather";

interface DashInfo {
  look: Look;
  night: boolean;
  date: string;
  day: string; // 2027-01-06
  hour: number;
  season: "snow" | "blossom" | null;
  party: boolean; // hats on for New Year's Eve, until 2 in the morning
  fireworks: boolean; // the same, but from the evening
  picture: string | null;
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
  return {
    day,
    hour,
    season: month === 12 || month < 3 ? ("snow" as const) : month < 6 ? ("blossom" as const) : null,
    party: (month === 12 && date === 31) || (month === 1 && date === 1 && hour < 2),
    fireworks: eve || (month === 1 && date === 1 && hour < 2),
    night: hour >= NIGHT_FROM || hour < NIGHT_TO || eve,
    date: new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long", month: "long", day: "numeric" }).format(now),
  };
}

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
  picture,
  now,
  timeZone,
  fonts,
  children,
}: {
  look: Look;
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
      // To see New Year's Eve before it comes.
      if (new URLSearchParams(window.location.search).get("preview") === "party") Object.assign(next, { party: true, fireworks: true, night: true, hour: 23 });
      setTime((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    check();
    const timer = setInterval(check, 30_000);
    return () => clearInterval(timer);
  }, [timeZone, path]);

  const weather = useWeather();
  const login = path === "/login"; // nothing to hear there, and the sounds are behind it

  return (
    <Info.Provider value={{ look, picture, weather, ...time }}>
      <div className={`dash ${fonts}`} data-look={look} data-night={time.night || undefined}>
        {children}
        {!login && <Sounds />}
        {!login && <RadioBar />}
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
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
