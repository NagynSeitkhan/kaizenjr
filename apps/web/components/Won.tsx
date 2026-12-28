"use client";

import { useState } from "react";
import { useDash } from "@/components/Dash";
import { Asks, memberOf, useMembers } from "@/components/Face";
import { Sprite } from "@/components/Sprite";
import { money } from "@/lib/amounts";
import { bunSays, inBurgers, isCur, MONEYS, readPrice, readWon, WON, type Cur, type Rates, type WonSave } from "@/lib/rates";
import { useSave, type Saved } from "@/lib/useSave";

const QUICK = [10_000, 20_000, 50_000, 150_000];
const MOST = 30; // burgers on the plate
const spaced = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, " ");

export function WonPage({ first, rates }: { first: Saved<WonSave>; rates: Rates | null }) {
  const { value: s, change, problem } = useSave(WON, readWon, first);
  const { brutal } = useDash();
  const bun = memberOf(useMembers(), 5);
  const [cur, setCur] = useState<Cur>("KRW");
  const [text, setText] = useState("");
  const [burger, setBurger] = useState<string | null>(null); // while you type it
  if (!rates)
    return (
      <section className="panel" aria-labelledby="noRatesH">
        <h2 id="noRatesH">No rates right now</h2>
        <p>The bank didn’t answer. Try again in a few minutes.</p>
      </section>
    );
  const price = readPrice(text);
  const one = rates.one[cur] ?? 0;
  const tenge = price && price * one;
  const plate = tenge ? Math.min(MOST, Math.max(1, Math.round(tenge / s.burger))) : 0;
  const known = (Object.keys(MONEYS) as Cur[]).filter((c) => rates.one[c]);
  const [name, sign] = MONEYS[cur];
  const keep = () => {
    const n = burger === null ? null : readPrice(burger);
    if (n && n >= 100 && n <= 100_000) void change((w) => ({ ...w, burger: Math.round(n) }));
    setBurger(null);
  };
  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <section className="panel prices" aria-labelledby="wonH">
        <h2 id="wonH">How much is it?</h2>
        <fieldset className="choice">
          <legend className="sr">Which money</legend>
          {known.map((c) => (
            <label key={c}>
              <input type="radio" name="cur" checked={c === cur} onChange={() => isCur(c) && setCur(c)} />
              <span>{MONEYS[c][0]}</span>
            </label>
          ))}
        </fieldset>
        <label className="price">
          The price, in {name.toLowerCase()}
          <input className="field" inputMode="decimal" autoComplete="off" maxLength={20} placeholder={cur === "KRW" ? "25 000" : "25"} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        {cur === "KRW" && (
          <div className="row won-quick">
            {QUICK.map((n) => (
              <button key={n} className="btn plain" onClick={() => setText(spaced(n))}>
                {sign}
                {spaced(n)}
              </button>
            ))}
          </div>
        )}
        <div className="won-answer" role="status">
          {tenge ? (
            <>
              <p className="big-sum">{money(tenge < 100 ? Math.round(tenge * 10) / 10 : Math.round(tenge))}</p>
              <p>That’s about {inBurgers(tenge, s.burger)}.</p>
            </>
          ) : (
            text.trim() && <p>That doesn’t look like a price. Try something like 25 000.</p>
          )}
        </div>
        {!!tenge && !brutal && (
          <>
            <p className="burgers" aria-hidden="true">
              {Array.from({ length: plate }, (_, i) => (
                <span key={i}>
                  <Sprite art="burger" />
                </span>
              ))}
              {tenge / s.burger > MOST + 0.5 && <b>and more</b>}
            </p>
            <Asks who={bun?.who}>{bunSays(tenge, s.burger)}</Asks>
          </>
        )}
        <label className="price">
          One burger costs, in tenge
          <input className="field" inputMode="numeric" autoComplete="off" maxLength={9} value={burger ?? spaced(s.burger)} onChange={(e) => setBurger(e.target.value)} onBlur={keep} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
        </label>
      </section>
      <p className="aside">
        {cur === "KRW" || cur === "JPY" ? `100 ${name.toLowerCase()} is ${money(Math.round(one * 10_000) / 100)}` : `${sign}1 is ${money(Math.round(one * 100) / 100)}`}, from {new Date(`${rates.day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" })}.{" "}
        {rates.from === "bank" ? (
          <>
            The rate is from the <a href="https://nationalbank.kz">National Bank</a>.
          </>
        ) : (
          <>
            The National Bank didn’t answer, so these are <a href="https://www.exchangerate-api.com">Rates By Exchange Rate API</a>.
          </>
        )}{" "}
        Your card usually takes a bit more, and delivery isn’t in it.
      </p>
    </>
  );
}
