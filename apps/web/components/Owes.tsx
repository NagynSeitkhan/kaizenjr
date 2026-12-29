"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { artReady } from "@/components/ArtPet";
import { Cover, useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, memberOf, useArt, useMembers } from "@/components/Face";
import { HOME, money, readLine, toNumber } from "@/lib/amounts";
import { addBill, collector, debtors, dropBill, equal, free, friends, history, newBill, notPaid, owedAll, OWES, paidBack, readNames, readOwes, reminder, same, type Bill, type Debtor, type Owes } from "@/lib/owes";
import { toast } from "@/lib/stage";
import { useSave, type Saved } from "@/lib/useSave";

const BUN = 5;
const date = (day: string, today: string) => (day === today ? "today" : new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric" }));
const Problem = () => (
  <p className="problem" role="alert">
    That didn’t save. Check your internet and try again.
  </p>
);

// Bun at work. Your own picture gets a real suit, a drawn one comes as they are.
function Collector({ children }: { children: ReactNode }) {
  const bun = memberOf(useMembers(), BUN);
  const part = useArt().find((c) => c.id === bun?.who);
  const { brutal } = useDash();
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!part || brutal) return;
    let gone = false;
    const img = new Image();
    img.onload = () =>
      void artReady().then(
        () => !gone && box.current?.replaceChildren(window.PetArt!.dress(img, part, { suit: true } as never)),
        () => {}
      );
    img.src = part.src;
    return () => {
      gone = true;
    };
  }, [part, brutal]);
  if (brutal) return null;
  if (!part) return <Asks who={bun?.who}>{children}</Asks>;
  return (
    <div className="asks collector">
      <span ref={box} aria-hidden="true" />
      <p className="says">{children}</p>
    </div>
  );
}

// On the front page only while somebody owes you.
export function OwesToday({ first }: { first: Saved<Owes> }) {
  const cold = useCold();
  const { day } = useDash();
  const { value } = useSave(OWES, readOwes, first);
  const list = debtors(value, day);
  if (!list.length) return null;
  return (
    <section className="panel" aria-labelledby="owesH">
      <div className="panel-head">
        <h2 id="owesH">{cold("Who owes me")}</h2>
        <Link href="/owes">Open the list</Link>
      </div>
      <div className="panel-body">
        <Cover line what="Show it">
          <p className="big-sum">{money(owedAll(list))}</p>
          <p>from {list.length === 1 ? list[0].name : `${list.length} people`}</p>
          <Collector>{collector(list[0])}</Collector>
        </Cover>
      </div>
    </section>
  );
}

export function OwesPage({ first }: { first: Saved<Owes> }) {
  const { value, change, problem } = useSave(OWES, readOwes, first);
  const { day } = useDash();
  const list = debtors(value, day);
  const done = history(value);
  const paid = (d: Pick<Debtor, "name" | "sum">, ids: string[]) => {
    void change(paidBack(d.name, ids, day));
    toast(`${d.name} paid ${money(d.sum)} back.`, () => void change(notPaid(d.name, ids)));
  };
  const drop = (id: string) => {
    const bill = value.bills.find((b) => b.id === id);
    if (!bill) return;
    void change(dropBill(id));
    toast(`“${bill.what}” is deleted for everyone on it.`, () => void change(addBill(bill)));
  };
  const copy = async (d: Debtor) => {
    try {
      await navigator.clipboard.writeText(reminder(d));
      toast("Copied. Now paste it to them.");
    } catch {
      toast("Your browser didn’t let me copy it.");
    }
  };
  return (
    <>
      {problem && <Problem />}
      <section className="panel owed" aria-labelledby="owesH">
        <h2 id="owesH">{list.length ? "They owe you" : "Nobody owes you"}</h2>
        {list.length > 0 && <p className="big-sum">{money(owedAll(list))}</p>}
        <Collector>{list.length ? collector(list[0]) : free(day)}</Collector>
        <ul className="debtors">
          {list.map((d) => (
            <li key={d.name.toLowerCase()}>
              <div className="debtor">
                <b>{d.name}</b>
                <b>{money(d.sum)}</b>
              </div>
              <ul>
                {d.bills.map((b) => (
                  <li key={b.id}>
                    <span>
                      {b.what}, {date(b.day, day)}
                      {d.bills.length > 1 && `, ${money(b.sum)}`}
                    </span>
                    {d.bills.length > 1 && (
                      <button className="link" onClick={() => paid({ name: d.name, sum: b.sum }, [b.id])} aria-label={`${d.name} paid back ${b.what}`}>
                        Paid
                      </button>
                    )}
                    <button className="link" onClick={() => drop(b.id)} aria-label={`Delete the bill “${b.what}”`}>
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
              <div className="row">
                <button className="btn" onClick={() => paid(d, d.bills.map((b) => b.id))}>
                  Paid it all back
                </button>
                <button className="btn plain" onClick={() => void copy(d)}>
                  Copy a reminder
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <Split value={value} change={change} />
      {done.length > 0 && (
        <section className="panel" aria-labelledby="backH">
          <h2 id="backH">Paid back</h2>
          <ul className="paid-back">
            {done.slice(0, 15).map((x) => (
              <li key={x.id + x.name}>
                <span>
                  <b>{x.name}</b> {x.what}
                </span>
                <span>{money(x.sum)}</span>
                <span className="sub">
                  {x.took === 0 ? "The same day" : `After ${x.took} ${x.took === 1 ? "day" : "days"}`}
                </span>
                <button className="link" onClick={() => void change(notPaid(x.name, [x.id]))} aria-label={`${x.name} didn’t pay back ${x.what}`}>
                  Not paid
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="aside">Nobody gets a message from here, you copy it and send it yourself. Your friends’ names aren’t in the weekly backup on Telegram, only in the file you download in Settings.</p>
    </>
  );
}

/* ---------- A new bill ---------- */
function Split({ value, change }: { value: Owes; change: (edit: (s: Owes) => Owes) => Promise<boolean> }) {
  const { day } = useDash();
  const [text, setText] = useState("");
  const [who, setWho] = useState("");
  const [me, setMe] = useState(true);
  const [on, setOn] = useState(day);
  const [own, setOwn] = useState<Record<string, string>>({}); // amounts you typed yourself
  const [wrong, setWrong] = useState("");
  const line = readLine(text);
  const total = line ? Math.round(line.amount) : 0;
  const names = readNames(who);
  const known = friends(value).slice(0, 8);
  const typed = (n: string) => own[n.toLowerCase()];
  const sumOf = (n: string) => Math.round(toNumber(typed(n) ?? "") ?? 0);
  const free_ = names.filter((n) => typed(n) === undefined);
  const each = equal(Math.max(0, total - names.reduce((s, n) => s + (typed(n) === undefined ? 0 : sumOf(n)), 0)), free_.length, me);
  const shares = names.map((name) => ({ name, sum: typed(name) === undefined ? each : sumOf(name) }));
  const theirs = shares.reduce((s, x) => s + x.sum, 0);
  const toggle = (n: string) => setWho((names.some((x) => same(x, n)) ? names.filter((x) => !same(x, n)) : [...names, n]).join(", "));
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!line) return setWrong("Add how much it was, like: pizza 12000");
    if (line.cur !== HOME) return setWrong("Write it in tenge. “Won to tenge” can turn it into tenge first.");
    if (!names.length) return setWrong("Who was there? Write at least one name.");
    if (!on || on > day) return setWrong("Pick today or a day before.");
    if (shares.some((s) => s.sum <= 0)) return setWrong("Everyone needs an amount above zero.");
    if (theirs > total) return setWrong(`Together that’s ${money(theirs)}, more than the bill.`);
    const bill: Bill = newBill({ day: on, what: line.name || "Something", total, who: shares });
    setText("");
    setWho("");
    setOwn({});
    setWrong("");
    void change(addBill(bill)).then((ok) => ok && toast(`Bun wrote it down. ${money(theirs)} to collect.`));
  };
  const typing = (f: () => void) => {
    f();
    setWrong("");
  };
  return (
    <section className="panel split-bill" aria-labelledby="splitH">
      <h2 id="splitH">Split a bill</h2>
      <form onSubmit={save}>
        <div className="line-form">
          <label className="wide">
            What you paid for, and how much
            <input id="billText" className="field" maxLength={120} autoComplete="off" placeholder="Pizza 12000" value={text} onChange={(e) => typing(() => setText(e.target.value))} aria-describedby={wrong ? "splitWrong" : undefined} />
          </label>
          <label>
            Day
            <input className="field" type="date" max={day} value={on} onChange={(e) => typing(() => setOn(e.target.value))} />
          </label>
        </div>
        <div className="line-form">
          <label className="wide">
            Who was with you
            <input id="billWho" className="field" maxLength={300} autoComplete="off" placeholder="Aida, Dana" value={who} onChange={(e) => typing(() => setWho(e.target.value))} />
          </label>
        </div>
        {known.length > 0 && (
          <div className="known" role="group" aria-label="Friends from before">
            {known.map((n) => (
              <button key={n} type="button" aria-pressed={names.some((x) => same(x, n))} onClick={() => typing(() => toggle(n))}>
                {n}
              </button>
            ))}
          </div>
        )}
        <fieldset className="choice">
          <legend className="sr">Whose bill is it?</legend>
          {([[true, "Split it with me too"], [false, "They pay all of it"]] as const).map(([v, words]) => (
            <label key={words}>
              <input type="radio" name="me" checked={me === v} onChange={() => setMe(v)} />
              <span>{words}</span>
            </label>
          ))}
        </fieldset>
        {total > 0 && names.length > 0 && (
          <div className="shares">
            {shares.map((s) => (
              <label key={s.name.toLowerCase()}>
                <span>{s.name}</span>
                <input className="field" inputMode="numeric" autoComplete="off" maxLength={12} value={typed(s.name) ?? String(s.sum)} onChange={(e) => typing(() => setOwn({ ...own, [s.name.toLowerCase()]: e.target.value }))} />
              </label>
            ))}
            <p className="sub">
              {theirs > total ? `That’s ${money(theirs - total)} more than the bill.` : `Your part is ${money(total - theirs)}.`}
              {Object.keys(own).length > 0 && (
                <button type="button" className="link" onClick={() => setOwn({})}>
                  Split equally again
                </button>
              )}
            </p>
          </div>
        )}
        {wrong && (
          <p id="splitWrong" className="not-yet" role="alert">
            {wrong}
          </p>
        )}
        <div className="row">
          <button className="btn" disabled={!text.trim() || !who.trim()}>
            Write it down
          </button>
        </div>
      </form>
    </section>
  );
}
