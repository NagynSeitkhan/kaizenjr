"use client";

import { useState } from "react";
import Link from "next/link";
import { useBadges } from "@/components/Badges";
import { useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { cameTrue, COOKIE, crack, FORTUNES, readCookies, type Cracked, type CookieSave } from "@/lib/cookies";
import { useSave, type Saved } from "@/lib/useSave";

const date = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });

function Half({ right }: { right?: boolean }) {
  return (
    <g className={right ? "half right" : "half"}>
      <g transform={right ? "matrix(-1 0 0 1 200 0)" : undefined}>
        <path d="M100 34C78 8 30 14 14 54C4 82 16 112 48 116C58 98 78 82 100 84Z" fill="#f2bd6b" />
        <path d="M100 34C88 48 86 68 100 84C78 82 58 98 48 116C36 114 28 109 22 102C40 92 60 60 100 34Z" fill="#dc9a45" />
        <path d="M32 52C40 36 54 28 70 28" fill="none" stroke="#ffe2ae" strokeWidth="6" strokeLinecap="round" />
      </g>
    </g>
  );
}

export function CookieToday({ first }: { first: Saved<CookieSave> }) {
  const cold = useCold();
  const { day, brutal } = useDash();
  const { value, change, problem } = useSave(COOKIE, readCookies, first);
  const [breaking, setBreaking] = useState(false);
  const findBadges = useBadges();
  const today = value.list.find((c) => c.day === day);
  const last = value.list.filter((c) => c.day < day).at(-1);
  const open = () => {
    if (breaking) return;
    const calm = brutal || matchMedia("(prefers-reduced-motion: reduce)").matches;
    setBreaking(true);
    setTimeout(
      () => {
        setBreaking(false);
        void change(crack(day)).then((ok) => void (ok && findBadges()));
      },
      calm ? 0 : 750
    );
  };
  const happened = (c: Cracked) => void change(cameTrue(c.day)).then((ok) => void (ok && findBadges()));
  return (
    <section className="panel cookie-box" aria-labelledby="cookieH">
      <div className="panel-head">
        <h2 id="cookieH">{cold("Bun’s fortune cookie")}</h2>
        {value.list.length > 0 && <Link href="/cookies">{brutal ? "Past forecasts" : "Old fortunes"}</Link>}
      </div>
      <div className="panel-body">
        {problem && (
          <p className="problem" role="alert">
            That didn’t save. Check your internet and try again.
          </p>
        )}
        <div aria-live="polite">{today && <p className="fortune">{FORTUNES[today.n]}</p>}</div>
        {!today && !brutal && (
          <button className="cookie" data-breaking={breaking || undefined} onClick={open}>
            <svg viewBox="0 0 200 124" aria-hidden="true">
              <path className="slip" d="M62 78L146 70L149 88L64 96Z" fill="#fff" stroke="#d9d2c4" strokeWidth="2" />
              <Half />
              <Half right />
            </svg>
            <span>Crack it open</span>
          </button>
        )}
        {!today && brutal && (
          <button className="btn" onClick={open}>
            Read today’s
          </button>
        )}
        {today && last && !last.true && (
          <p className="last-fortune">
            {date(last.day).split(",")[0]} said: “{FORTUNES[last.n]}”{" "}
            <button type="button" className="link" onClick={() => happened(last)}>
              It happened
            </button>
          </p>
        )}
      </div>
    </section>
  );
}

export function CookieBook({ first }: { first: Saved<CookieSave> }) {
  const { brutal } = useDash();
  const { value, change, problem } = useSave(COOKIE, readCookies, first);
  const findBadges = useBadges();
  const yes = value.list.filter((c) => c.true).length;
  return (
    <section className="panel" aria-labelledby="oldFortunesH">
      <h2 id="oldFortunesH">
        {yes} of {value.list.length} came true
      </h2>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      {value.list.length ? (
        <ul className="fortunes">
          {[...value.list].reverse().map((c) => (
            <li key={c.day} data-true={c.true}>
              <p>{FORTUNES[c.n]}</p>
              <span>{date(c.day)}</span>
              <button type="button" className="btn plain" aria-pressed={!!c.true} onClick={() => void change(cameTrue(c.day)).then((ok) => void (ok && !c.true && findBadges()))}>
                {c.true ? "It happened!" : "Did it happen?"}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="sub">{brutal ? "No forecasts yet. Today’s is on the front page." : "No cookies yet. Today’s is on the front page."}</p>
      )}
    </section>
  );
}
