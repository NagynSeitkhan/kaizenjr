"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, useBias } from "@/components/Face";
import { GLOW, glowed, glowOf, GLOWS, LONGEST, nextGlow, notYet, pieces, readGlow, type Glow, type GlowSave } from "@/lib/glow";
import { useSave, type Saved } from "@/lib/useSave";

// On the front page, until today's is done.
export function GlowToday({ first }: { first: Saved<GlowSave> }) {
  const cold = useCold();
  const { day } = useDash();
  const next = nextGlow(first.value);
  if (!next || first.value.list.some((m) => m.day === day)) return null;
  return (
    <section className="panel glow-today" aria-labelledby="glowH">
      <h2 id="glowH">{cold("Sentence glow-up")}</h2>
      <div className="panel-body">
      <p className="boring">“{next.plain}”</p>
      <p className="sub">{cold("So boring. Two minutes?")}</p>
      <Link className="btn" href="/glow-up">
        {cold("Make it better")}
      </Link>
      </div>
    </section>
  );
}

export function GlowBook({ first }: { first: Saved<GlowSave> }) {
  const { day } = useDash();
  const { value, change, problem } = useSave(GLOW, readGlow, first);
  const bias = useBias();
  const [more, setMore] = useState(false);
  const today = value.list.filter((m) => m.day === day);
  const last = today.at(-1);
  const next = nextGlow(value);
  const fresh = !last || more ? next : null;
  const old = value.list.filter((m) => m !== last || fresh).reverse();
  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      {fresh ? (
        <section className="panel glow" aria-labelledby="glowH" key={fresh.id}>
          <h2 id="glowH">Make this one better</h2>
          <p className="boring">“{fresh.plain}”</p>
          <Asks who={bias?.who}>{fresh.ask}</Asks>
          <Write
            glow={fresh}
            done={(text) => {
              setMore(false);
              void change(glowed(fresh.id, text, day));
            }}
          />
        </section>
      ) : last ? (
        <section className="panel glow" aria-labelledby="glowH" key={last.id}>
          <h2 id="glowH">{today.length > 1 ? `${today.length} glow-ups today!` : "Glowing!"}</h2>
          <Compare glow={glowOf(last.id)} mine={last.text} />
          <div className="row">
            {next && (
              <button className="btn" onClick={() => setMore(true)}>
                One more
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="panel" aria-labelledby="glowH">
          <h2 id="glowH">Every sentence is glowing</h2>
          <p>You did all {GLOWS.length}. Read the old ones again before you write an essay.</p>
        </section>
      )}
      {old.length > 0 && (
        <section className="panel" aria-labelledby="oldH">
          <h2 id="oldH">Your old ones</h2>
          <div className="old-glows">
            {old.map((m) => (
              <details key={m.id}>
                <summary>{glowOf(m.id).plain}</summary>
                <Compare glow={glowOf(m.id)} mine={m.text} />
              </details>
            ))}
          </div>
        </section>
      )}
      <p className="aside">Claude wrote the stronger ones and checked them twice, but no examiner did. They’re good examples, not the only right answers.</p>
    </>
  );
}

function Write({ glow, done }: { glow: Glow; done: (text: string) => void }) {
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState("");
  return (
    <form
      className="sentence"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        const clean = text.trim().replace(/\s+/g, " ");
        const no = notYet(glow, clean);
        if (no) setWrong(no);
        else done(clean);
      }}
    >
      <label htmlFor="glowText">Your better sentence</label>
      <textarea id="glowText" className="field" rows={3} maxLength={LONGEST} value={text} onChange={(e) => (setText(e.target.value), setWrong(""))} aria-describedby={wrong ? "glowWrong" : undefined} />
      {wrong && (
        <p id="glowWrong" className="not-yet" role="alert">
          {wrong}
        </p>
      )}
      <div className="row">
        <button className="btn" disabled={!text.trim()}>
          Show a stronger one
        </button>
      </div>
    </form>
  );
}

function Compare({ glow, mine }: { glow: Glow; mine: string }) {
  return (
    <div className="compare">
      <h3>Yours</h3>
      <p className="mine-line">{mine}</p>
      <h3>A stronger one</h3>
      <p className="better">
        {pieces(glow).map((p, i) => (p.mark ? <mark key={i} data-n={p.mark}>{p.text}</mark> : <span key={i}>{p.text}</span>))}
      </p>
      <h3>Why it works</h3>
      <ul className="why">
        {glow.why.map(([piece, reason], i) => (
          <li key={piece}>
            <mark data-n={i + 1}>{piece}</mark>
            <span>{reason}</span>
          </li>
        ))}
      </ul>
      <h3>Another good way</h3>
      <p>{glow.other}</p>
      <p className="check-yours">
        <b>Now check yours:</b> {glow.ask}
      </p>
    </div>
  );
}
