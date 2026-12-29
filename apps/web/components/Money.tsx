"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useDash } from "@/components/Dash";
import { Asks, memberOf, useMembers } from "@/components/Face";
import { Story, type Slide } from "@/components/Story";
import { HOME, money, readLine } from "@/lib/amounts";
import { nameOf } from "@/lib/chat";
import { toast } from "@/lib/stage";
import { addRates, daysToAsk, dropPayment, FROM, hideAmounts, judge, kindFor, KINDS, MONEY, monthName, monthOf, paid, readMoney, setKind, tenge, TITLES, type Kind, type Money, type Payment, type Way } from "@/lib/spending";
import { useSave, type Saved } from "@/lib/useSave";

const WAYS: [Way, string][] = [["spent", "I bought something"], ["sent", "I sent money"], ["got", "I got money"]];
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const dayText = (day: string, today: string) => (day === today ? "Today" : new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "long", day: "numeric" }));

export function MoneyPage({ first, names, phone, kaspi, bank }: { first: Saved<Money>; names: Record<string, string>; phone: boolean; kaspi: boolean; bank: boolean }) {
  const { value: m, change, problem } = useSave(MONEY, readMoney, first);
  const { day } = useDash();
  const [month, setMonth] = useState(day.slice(0, 7));
  const [story, setStory] = useState(false);
  const bun = memberOf(useMembers(), 5);
  const asking = useRates(m, change);
  const months = [...new Set([...m.list.map((p) => p.day.slice(0, 7)), day.slice(0, 7)])].sort();
  const at = Math.max(0, months.indexOf(month));
  const s = monthOf(m, months[at]);
  const show = (n: number, cur = HOME) => (m.hide ? "•••" : money(n, cur));
  const latest = s.list.at(-1);
  const top = s.kinds[0]?.sum ?? 1;
  const drop = (p: Payment) => {
    void change(dropPayment(p.id));
    toast(`${p.name} removed.`, () => void change(paid(p)));
  };

  if (story) return <MonthStory month={months[at]} m={m} show={show} close={() => setStory(false)} />;
  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <Add m={m} change={change} />
      <section className="panel money" aria-labelledby="monthH">
        <div className="panel-head">
          <h2 id="monthH">{monthName(months[at])}</h2>
          <button className="link" aria-pressed={m.hide} onClick={() => void change(hideAmounts(!m.hide))}>
            {m.hide ? "Show amounts" : "Hide amounts"}
          </button>
        </div>
        {months.length > 1 && (
          <div className="month-nav">
            {at > 0 && (
              <button className="link" onClick={() => setMonth(months[at - 1])}>
                Back to {monthName(months[at - 1])}
              </button>
            )}
            {at < months.length - 1 && (
              <button className="link" onClick={() => setMonth(months[at + 1])}>
                On to {monthName(months[at + 1])}
              </button>
            )}
          </div>
        )}
        {!s.list.length ? (
          <p>Nothing here yet. Write your first one above.</p>
        ) : (
          <>
            <p className="big-sum">{show(s.spent)}</p>
            <p>
              spent on {many(s.count, "thing")}
              {s.sent > 0 && `, ${show(s.sent)} sent to people`}
              {s.got > 0 && `, ${show(s.got)} came in`}.{!asking && s.abroad.length > 0 && ` Not counted yet: ${s.abroad.map((a) => show(a.sum, a.key)).join(", ")}.`}
            </p>
            {!asking && s.abroad.length > 0 && <p className="sub">The National Bank hasn’t told us that day’s rate yet. This page asks again when you open it.</p>}
            {latest && <Asks who={bun?.who}>{`${latest.name}: ${judge(latest)}`}</Asks>}
            {s.kinds.length > 0 && (
              <ul className="spend-kinds">
                {s.kinds.map((k) => (
                  <li key={k.key}>
                    <span>{KINDS[k.key]}</span>
                    <span className="kind-bar">
                      <i style={{ width: `${Math.max(2, (100 * k.sum) / top)}%` }} />
                    </span>
                    <b>{show(k.sum)}</b>
                  </li>
                ))}
              </ul>
            )}
            <div className="row">
              <button className="btn" onClick={() => setStory(true)} disabled={s.count < 3}>
                {monthName(months[at])} Wrapped
              </button>
            </div>
            {s.count < 3 ? <p className="sub">Wrapped opens after three purchases.</p> : months[at] === day.slice(0, 7) && <p className="sub">The month isn’t over, so this one still changes.</p>}
          </>
        )}
      </section>
      {s.list.length > 0 && (
        <section className="panel" aria-labelledby="listH">
          <h2 id="listH">Everything in {monthName(months[at])}</h2>
          <List list={s.list} day={day} show={show} drop={drop} kind={(id, k) => void change(setKind(id, k))} />
        </section>
      )}
      <p className="aside">
        {kaspi ? (
          "Apple Pay and Kaspi messages come from your iPhone. Kaspi sends no message for QR payments, bills, orders in its shop and transfers to other Kaspi clients, so write those yourself."
        ) : bank ? (
          "Apple Pay in shops and your bank’s messages come from your iPhone. If the bank sent no message, or your iPhone missed one, write it yourself."
        ) : phone ? (
          "Apple Pay payments in shops come from your iPhone. Paying inside an app, QR payments and transfers don’t, so write those yourself."
        ) : (
          <>
            Your iPhone can add Apple Pay payments by itself. <Link href="/settings#phone">Set it up in Settings</Link>.
          </>
        )}{" "}
        {s.turned && "Foreign money is counted with the National Bank’s rate of that day, so your own bank’s number can be a bit higher. "}A price in won? <Link href="/won">See it in tenge</Link>. This isn’t in the weekly backup on Telegram, only in the file you download in Settings. {nameOf({ names }, 5)} is a bunny and not a financial advisor.
      </p>
    </>
  );
}

// Foreign money gets the National Bank's rate of its day, once, and it's saved with the payment.
// Says whether it's still asking.
function useRates(m: Money, change: (edit: (m: Money) => Money) => Promise<boolean>) {
  const asked = useRef(new Set<string>());
  const [busy, setBusy] = useState(true);
  const missing = daysToAsk(m).filter((d) => !asked.current.has(d)).slice(0, 12).join(",");
  useEffect(() => {
    if (!missing) return setBusy(false);
    setBusy(true);
    missing.split(",").forEach((d) => asked.current.add(d));
    fetch(`/api/rates?days=${missing}`, { redirect: "manual" })
      .then((r) => (r.ok ? r.json() : {}))
      .then((days) => void (Object.keys(days).length && change(addRates(days))))
      .catch(() => {})
      .finally(() => setBusy(false));
  }, [missing, change]);
  return busy;
}

function Add({ m, change }: { m: Money; change: (edit: (m: Money) => Money) => Promise<boolean> }) {
  const { day } = useDash();
  const [way, setWay] = useState<Way>("spent");
  const [text, setText] = useState("");
  const [date, setDate] = useState(day);
  const [wrong, setWrong] = useState("");
  const line = readLine(text);
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!line) return setWrong("Add how much it was, like: burger 3500");
    if (!date || date > day) return setWrong("Pick today or a day before.");
    const name = line.name || (way === "spent" ? "Something" : way === "sent" ? "Someone" : "Money");
    // Now, or the middle of that day.
    const at = date === day ? Date.now() : Date.parse(`${date}T12:00:00+05:00`);
    const p: Payment = { id: `h${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, at, day: date, name, amount: line.amount, cur: line.cur, way, kind: way === "spent" ? kindFor(name, m.list) : "other" };
    setText("");
    void change(paid(p)).then((ok) => ok && toast(`Bun says: ${judge(p)}`));
  };
  return (
    <section className="panel" aria-labelledby="addMoneyH">
      <h2 id="addMoneyH">Write one down</h2>
      <form onSubmit={save}>
        <fieldset className="choice">
          <legend className="sr">What happened?</legend>
          {WAYS.map(([w, words]) => (
            <label key={w}>
              <input type="radio" name="way" checked={w === way} onChange={() => setWay(w)} />
              <span>{words}</span>
            </label>
          ))}
        </fieldset>
        <div className="line-form">
          <label className="wide">
            {way === "spent" ? "What and how much" : way === "sent" ? "To who and how much" : "From who and how much"}
            <input id="moneyText" className="field" maxLength={120} placeholder={way === "spent" ? "Burger 3500" : way === "sent" ? "Mom 10000" : "Salary 200000"} value={text} onChange={(e) => (setText(e.target.value), setWrong(""))} aria-describedby={wrong ? "moneyWrong" : undefined} />
          </label>
          <label>
            Day
            <input className="field" type="date" max={day} value={date} onChange={(e) => (setDate(e.target.value), setWrong(""))} />
          </label>
          <button className="btn" disabled={!text.trim()}>
            Save
          </button>
        </div>
        {wrong && (
          <p id="moneyWrong" className="not-yet" role="alert">
            {wrong}
          </p>
        )}
      </form>
    </section>
  );
}

const FEW = 25;
function List({ list, day, show, drop, kind }: { list: Payment[]; day: string; show: (n: number, cur?: string) => string; drop: (p: Payment) => void; kind: (id: string, k: Kind) => void }) {
  const [all, setAll] = useState(false);
  const rows = [...list].reverse();
  const seen = all ? rows : rows.slice(0, FEW);
  return (
    <>
      <ul className="payments">
        {seen.map((p, i) => (
          <li key={p.id}>
            {seen[i - 1]?.day !== p.day && <h3>{dayText(p.day, day)}</h3>}
            <div className="payment">
              <span className="what">
                <b>{p.way === "sent" ? `To ${p.name}` : p.name}</b>
                {p.phone && <small>{p.via ? FROM[p.via] : "Apple Pay"}</small>}
              </span>
              {p.way === "spent" ? (
                <select value={p.kind} onChange={(e) => kind(p.id, e.target.value as Kind)} aria-label={`Kind of ${p.name}`}>
                  {Object.entries(KINDS).map(([k, words]) => (
                    <option key={k} value={k}>
                      {words}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="sub">{p.way === "sent" ? "Sent" : "Came in"}</span>
              )}
              <span className="sum">
                {p.way === "got" ? "+" : ""}
                {show(tenge(p) ?? p.amount, tenge(p) === null ? p.cur : HOME)}
                {p.cur !== HOME && tenge(p) !== null && <small>{show(p.amount, p.cur)}</small>}
              </span>
              <button className="link" onClick={() => drop(p)} aria-label={`Remove ${p.name}`}>
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      {rows.length > FEW && !all && (
        <button className="link" onClick={() => setAll(true)}>
          Show all {rows.length}
        </button>
      )}
    </>
  );
}

/* ---------- Wrapped ---------- */
function MonthStory({ month, m, show, close }: { month: string; m: Money; show: (n: number, cur?: string) => string; close: () => void }) {
  const s = monthOf(m, month);
  const title = monthName(month);
  const kind = s.kinds[0];
  const slides: Slide[] = [
    [`Your ${title}, Wrapped`, many(s.count, "purchase"), "Every single one was important. Bun checked.", 5],
    ["You spent", show(s.spent), "Mango put it in a spreadsheet. The spreadsheet says hi.", 4],
    ...(s.often && s.often.count > 1 ? [["You kept coming back to", s.often.name, `${s.often.count} times. They probably know your name.`, 3] as Slide] : []),
    ["The biggest one", s.biggest!.name, `${show(tenge(s.biggest!)!)}, on ${dayText(s.biggest!.day, "")}. Violet calls it an investment in yourself.`, 2],
    ...(s.food ? [["Food, drinks and boba", `${many(s.food, "time")}`, "Bun would like to know why Bun wasn’t invited.", 5] as Slide] : []),
    ["Your loudest day of the week", s.weekday!.key, "SUNNY APPROVES. LOUD DAYS ARE THE BEST DAYS.", 1],
    ["So this month you were", TITLES[kind.key], `Most of it went to ${KINDS[kind.key].toLowerCase()}. No regrets, says Luna. Quietly.`, 0],
  ];
  return <Story label={`${title} Wrapped`} slides={slides} close={close} />;
}
