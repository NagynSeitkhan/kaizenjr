"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useDash } from "@/components/Dash";
import { Asks, memberOf, useMembers } from "@/components/Face";
import { HOME, money, readLine } from "@/lib/amounts";
import { nameOf } from "@/lib/chat";
import { toast } from "@/lib/stage";
import { dropPayment, hideAmounts, judge, kindFor, KINDS, MONEY, monthName, monthOf, paid, readMoney, setKind, TITLES, type Kind, type Money, type Payment, type Way } from "@/lib/spending";
import { useSave, type Saved } from "@/lib/useSave";

const WAYS: [Way, string][] = [["spent", "I bought something"], ["sent", "I sent money"], ["got", "I got money"]];
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const dayText = (day: string, today: string) => (day === today ? "Today" : new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "long", day: "numeric" }));

export function MoneyPage({ first, names, phone }: { first: Saved<Money>; names: Record<string, string>; phone: boolean }) {
  const { value: m, change, problem } = useSave(MONEY, readMoney, first);
  const { day } = useDash();
  const [month, setMonth] = useState(day.slice(0, 7));
  const [story, setStory] = useState(false);
  const bun = memberOf(useMembers(), 5);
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

  if (story) return <Story month={months[at]} m={m} show={show} close={() => setStory(false)} />;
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
              {s.got > 0 && `, ${show(s.got)} came in`}.{s.abroad.length > 0 && ` Not counted here: ${s.abroad.map((a) => show(a.sum, a.key)).join(", ")}.`}
            </p>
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
        {phone ? (
          "Apple Pay payments come from your iPhone. QR payments and transfers don’t, so write those yourself."
        ) : (
          <>
            Your iPhone can add Apple Pay payments by itself. <Link href="/settings#phone">Set it up in Settings</Link>.
          </>
        )}{" "}
        This isn’t in the weekly backup on Telegram, only in the file you download in Settings. {nameOf({ names }, 5)} is a bunny and not a financial advisor.
      </p>
    </>
  );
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
                {p.phone && <small>Apple Pay</small>}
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
              <span className="sum">{p.way === "got" ? "+" : ""}{show(p.amount, p.cur)}</span>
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
const PAINT = ["#ff4f9e", "#7a52d1", "#ffd45c", "#2f86dc", "#ff9a4d", "#2f8f57", "#22124d"];
function Story({ month, m, show, close }: { month: string; m: Money; show: (n: number, cur?: string) => string; close: () => void }) {
  const [n, setN] = useState(0);
  const members = useMembers();
  const box = useRef<HTMLElement>(null);
  useEffect(() => box.current?.focus(), []);
  const s = monthOf(m, month);
  const title = monthName(month);
  const kind = s.kinds[0];
  const slides: [string, ReactNode, string, number][] = [
    [`Your ${title}, Wrapped`, many(s.count, "purchase"), "Every single one was important. Bun checked.", 5],
    ["You spent", show(s.spent), "Mango put it in a spreadsheet. The spreadsheet says hi.", 4],
    ...(s.often && s.often.count > 1 ? [["You kept coming back to", s.often.name, `${s.often.count} times. They probably know your name.`, 3] as [string, ReactNode, string, number]] : []),
    ["The biggest one", s.biggest!.name, `${show(s.biggest!.amount)}, on ${dayText(s.biggest!.day, "")}. Violet calls it an investment in yourself.`, 2],
    ...(s.food ? [["Food, drinks and boba", `${many(s.food, "time")}`, "Bun would like to know why Bun wasn’t invited.", 5] as [string, ReactNode, string, number]] : []),
    ["Your loudest day of the week", s.weekday!.key, "SUNNY APPROVES. LOUD DAYS ARE THE BEST DAYS.", 1],
    ["So this month you were", TITLES[kind.key], `Most of it went to ${KINDS[kind.key].toLowerCase()}. No regrets, says Luna. Quietly.`, 0],
  ];
  const [small, big, line, who] = slides[n];
  const color = PAINT[n % PAINT.length];
  return (
    <section
      ref={box}
      tabIndex={-1}
      className="money-story"
      aria-label={`${title} Wrapped`}
      style={{ background: color, color: ["#ffd45c", "#ff9a4d", "#ff4f9e"].includes(color) ? "#22124d" : "#fff" }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") setN(Math.min(slides.length - 1, n + 1));
        if (e.key === "ArrowLeft") setN(Math.max(0, n - 1));
        if (e.key === "Escape") close();
      }}
    >
      <ol className="story-bar" aria-hidden="true">
        {slides.map((_, i) => (
          <li key={i} data-on={i <= n || undefined} />
        ))}
      </ol>
      <div className="story-in" key={n} aria-live="polite">
        <h2>{small}</h2>
        <p className="story-big">{big}</p>
        <p className="story-line">{line}</p>
      </div>
      <div className="story-who">
        <Asks who={memberOf(members, who)?.who}>{["ok.", "WOW!!!", "Iconic.", "so proud of you", "noted", "yum"][who]}</Asks>
      </div>
      <div className="row">
        {n > 0 && (
          <button className="story-btn" onClick={() => setN(n - 1)}>
            Back
          </button>
        )}
        <button className="story-btn" onClick={() => (n + 1 < slides.length ? setN(n + 1) : close())}>
          {n + 1 < slides.length ? "Next" : "Done"}
        </button>
        {n + 1 < slides.length && (
          <button className="story-link" onClick={close}>
            Close
          </button>
        )}
      </div>
    </section>
  );
}
