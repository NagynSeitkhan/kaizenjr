"use client";

import Link from "next/link";
import { Cover, useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, memberOf, useMembers } from "@/components/Face";
import { APPS, comment, LIMITS, minutes, NAMES, readApps, rowsOf, setLimit, times, type App, type AppSave } from "@/lib/apps";
import { nameOf } from "@/lib/chat";
import { useSave, type Saved } from "@/lib/useSave";

const moveDay = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

function Said({ s, day, names }: { s: AppSave; day: string; names: Record<string, string> }) {
  const { brutal } = useDash();
  const members = useMembers();
  const line = comment(s, day);
  const who = line && memberOf(members, line.by);
  return line && who && !brutal ? (
    <Asks who={who.who}>
      <b>{nameOf({ names }, who.n)}:</b> {line.text}
    </Asks>
  ) : null;
}
function Rows({ s, day }: { s: AppSave; day: string }) {
  const rows = rowsOf(s.days[day]);
  if (!rows.length) return <p className="sub">Nothing opened yet today.</p>;
  return (
    <ul className="app-rows">
      {rows.map(({ app, n, secs }) => {
        const limit = s.limits[app];
        return (
          <li key={app}>
            <b>{NAMES[app]}</b>
            <span>
              {n ? times(n) : "still open from yesterday"}
              {secs > 0 && `, about ${minutes(secs)}`}
            </span>
            {limit && (
              <div className="bar" data-over={secs >= limit * 60 || undefined} role="img" aria-label={`${minutes(secs)} of ${limit} min`}>
                <i style={{ width: `${Math.min(100, secs / limit / 0.6)}%` }} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// Small, for the front page.
export function AppsToday({ first, names }: { first: Saved<AppSave>; names: Record<string, string> }) {
  const { value: s } = useSave(APPS, readApps, first);
  const { day } = useDash();
  const cold = useCold();
  return (
    <section className="panel apps-today" aria-labelledby="appsH">
      <div className="panel-head">
        <h2 id="appsH">{cold("Phone time")}</h2>
        <Link href="/phone-time">See the week</Link>
      </div>
      <div className="panel-body">
        <Cover line what="Show today">
          <Rows s={s} day={day} />
          <Said s={s} day={day} names={names} />
        </Cover>
      </div>
    </section>
  );
}

export function PhoneTimePage({ first, names }: { first: Saved<AppSave>; names: Record<string, string> }) {
  const { value: s, change, problem } = useSave(APPS, readApps, first);
  const { day, brutal } = useDash();
  const week = Array.from({ length: 7 }, (_, i) => moveDay(day, i - 6)).map((d) => {
    const rows = rowsOf(s.days[d]);
    return { day: d, n: rows.reduce((a, r) => a + r.n, 0), secs: rows.reduce((a, r) => a + r.secs, 0), known: !!s.days[d] };
  });
  const top = Math.max(1, ...week.map((d) => d.n));
  const used = [...new Set(Object.values(s.days).flatMap((d) => Object.keys(d) as App[]))].sort((a, b) => NAMES[a].localeCompare(NAMES[b]));
  if (!used.length)
    return (
      <section className="panel" aria-labelledby="noAppsH">
        <h2 id="noAppsH">Nothing counted yet</h2>
        <p className="sub">Your iPhone can say when you open Instagram, TikTok, Telegram and a few more. Try it with one app first.</p>
        <p className="row">
          <Link className="btn" href="/settings#phone">
            Set it up in Settings
          </Link>
        </p>
      </section>
    );
  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <section className="panel" aria-labelledby="appDayH">
        <h2 id="appDayH">Today</h2>
        <Rows s={s} day={day} />
        <Said s={s} day={day} names={names} />
      </section>
      <section className="panel" aria-labelledby="appWeekH">
        <h2 id="appWeekH">Opens in the last 7 days</h2>
        <ol className="sleep-week">
          {week.map((d) => {
            const date = new Date(`${d.day}T12:00:00Z`);
            const long = date.toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });
            return (
              <li key={d.day} title={`${long}: opened ${times(d.n)}${d.secs ? `, about ${minutes(d.secs)}` : ""}`}>
                <span className="hours">{d.known ? d.n : <span className="sr">not counted</span>}</span>
                <i style={{ height: `${d.n ? Math.max(4, Math.round((130 * d.n) / top)) : 0}px` }} />
                <span>{date.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short" })}</span>
              </li>
            );
          })}
        </ol>
        <p className="sub">The minutes are close, but not exact: sometimes the iPhone misses that an app was closed. The exact time is in your iPhone’s Settings, under Screen Time.</p>
      </section>
      <section className="panel" aria-labelledby="limitH">
        <h2 id="limitH">Limits</h2>
        <p className="sub">{brutal ? "Only if you want one. Nothing gets blocked." : "Only if you want one. After it the squad gets dramatic. Nothing gets blocked."}</p>
        <ul className="app-limits">
          {used.map((app) => (
            <li key={app}>
              <label>
                {NAMES[app]}
                <select className="field" value={s.limits[app] ?? 0} onChange={(e) => void change(setLimit(app, Number(e.target.value)))}>
                  <option value={0}>No limit</option>
                  {LIMITS.map((m) => (
                    <option key={m} value={m}>
                      {minutes(m * 60)} a day
                    </option>
                  ))}
                </select>
              </label>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
