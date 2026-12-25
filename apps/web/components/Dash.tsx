"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Look } from "@/lib/look";
import { toastStore } from "@/lib/stage";

interface DashInfo {
  look: Look;
  night: boolean;
  date: string;
  picture: string | null;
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
  return {
    night: hour >= NIGHT_FROM || hour < NIGHT_TO,
    date: new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long", month: "long", day: "numeric" }).format(now),
  };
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
  const [time, setTime] = useState(() => clock(now, timeZone));
  useEffect(() => {
    const check = () => {
      const next = clock(Date.now(), timeZone);
      setTime((old) => (old.night === next.night && old.date === next.date ? old : next));
    };
    check();
    const timer = setInterval(check, 30_000);
    return () => clearInterval(timer);
  }, [timeZone]);

  return (
    <Info.Provider value={{ look, picture, ...time }}>
      <div className={`dash ${fonts}`} data-look={look} data-night={time.night || undefined}>
        {children}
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
