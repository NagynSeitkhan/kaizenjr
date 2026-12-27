"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, useFace, usePet } from "@/components/Face";
import { answer, dueWords, forget, gapped, hasWord, LONGEST, nextWord, readWords, USES, wordOf, WORDS, WORDS_KEY, write, type Mine, type Word, type WordSave } from "@/lib/words";
import { toast } from "@/lib/stage";
import { useSave, type Saved } from "@/lib/useSave";

type Change = (edit: (s: WordSave) => WordSave) => Promise<boolean>;
const longDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });
const number = (day: string) => Math.round(Date.parse(day) / (24 * 60 * 60 * 1000));

// Someone else holds the sign every day.
function useHolder(day: string, more = 0) {
  const crew = usePet()?.crew ?? [];
  return crew.length ? crew[(number(day) + more) % crew.length] : undefined;
}

const NoSave = () => (
  <p className="problem" role="alert">
    That didn’t save. Check your internet and try again.
  </p>
);

// On the front page.
export function WordToday({ first }: { first: Saved<WordSave> }) {
  const cold = useCold();
  const { day } = useDash();
  const { value, change, problem } = useSave(WORDS_KEY, readWords, first);
  return (
    <section className="panel word" aria-labelledby="wordH">
      <div className="panel-head">
        <h2 id="wordH">{cold("Word of the day")}</h2>
        <Link href="/words">Your words</Link>
      </div>
      <div className="panel-body">
      {problem && <NoSave />}
      <Today save={value} change={change} day={day} />
      </div>
    </section>
  );
}

// The page with everything.
export function WordBook({ first }: { first: Saved<WordSave> }) {
  const { day } = useDash();
  const { value, change, problem } = useSave(WORDS_KEY, readWords, first);
  const mine = [...value.list].reverse();
  return (
    <>
      <section className="panel word" aria-labelledby="wordH">
        <h2 id="wordH">Word of the day</h2>
        {problem && <NoSave />}
        <Today save={value} change={change} day={day} />
      </section>
      {mine.length > 0 && (
        <section className="panel" aria-labelledby="mineH">
          <h2 id="mineH">Your words</h2>
          <ul className="my-words">
            {mine.map((m) => (
              <MyWord key={m.id} mine={m} day={day} change={change} />
            ))}
          </ul>
        </section>
      )}
      <section className="panel" aria-labelledby="allH">
        <h2 id="allH">Everything in the book</h2>
        <p className="sub">{WORDS.length} words. You can read ahead, they still come one a day.</p>
        {USES.map(({ use, name }) => (
          <details key={use}>
            <summary>{name}</summary>
            <dl className="book">
              {WORDS.filter((x) => x.use === use).map((x) => (
                <div key={x.id}>
                  <dt>{x.id}</dt>
                  <dd>
                    {capital(x.means)}. <i>{x.example}</i>
                  </dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
      </section>
    </>
  );
}

function Today({ save, change, day }: { save: WordSave; change: Change; day: string }) {
  const [more, setMore] = useState(false);
  const [quiz, setQuiz] = useState<string[] | null>(null); // what was due when it started
  const [lost, setLost] = useState(""); // a sentence that didn't save, so nobody types it twice
  const written = save.list.filter((m) => m.day === day);
  const next = nextWord(save);
  const due = dueWords(save, day);
  const fresh = !written.length || more ? next : null;
  const word = fresh ?? (written.length ? wordOf(written[written.length - 1].id) : null);
  const holder = useHolder(day, fresh ? written.length : written.length - 1);

  if (quiz) return <Quiz ids={quiz} save={save} change={change} day={day} close={() => setQuiz(null)} />;
  const back = due.length > 0 && (
    <p className="back-again">
      <button className={`btn${fresh ? " plain" : ""}`} onClick={() => setQuiz(due.map((m) => m.id))}>
        {due.length === 1 ? "1 old word is back" : `${due.length} old words are back`}
      </button>
    </p>
  );
  if (!word)
    return (
      <>
        <p className="sub">You wrote a sentence with every word in the book. Wow. The old ones still come back to check on you.</p>
        {back}
      </>
    );
  const sentence = fresh ? null : written[written.length - 1].text;
  return (
    <>
      <Sign word={word} holder={holder}>
        {sentence ? `“${sentence}”` : `It means ${word.means}.`}
      </Sign>
      {fresh ? (
        <>
          <Explained word={word} />
          <Sentence
            key={word.id + lost}
            word={word}
            was={lost}
            save={async (text) => {
              setMore(false);
              const ok = await change(write(word.id, text, day));
              setLost(ok ? "" : text);
              if (!ok && written.length) setMore(true);
            }}
          />
        </>
      ) : (
        <p className="sub">
          {written.length === 1 ? "Nice one." : `${written.length} words today!`} Tomorrow you’ll see if you still remember.
        </p>
      )}
      <div className="row">
        {!fresh && next && (
          <button className="btn plain" onClick={() => setMore(true)}>
            One more word
          </button>
        )}
        {back}
      </div>
    </>
  );
}

function Sign({ word, holder, children }: { word: Word; holder: string | undefined; children: React.ReactNode }) {
  const face = useFace(holder);
  return (
    <div className={`holds${face ? "" : " alone"}`}>
      <div className="sign">
        <p className="the-word">{word.id}</p>
        <p>
          {word.kind}, {word.say} <Hear text={word.id} />
        </p>
      </div>
      {face && <div className="holder">{face}</div>}
      <p className="says">{children}</p>
    </div>
  );
}

// Only talks when it's pressed.
function Hear({ text }: { text: string }) {
  const [can, setCan] = useState(false);
  useEffect(() => {
    setCan("speechSynthesis" in window);
    return () => window.speechSynthesis?.cancel();
  }, []);
  if (!can) return null;
  const say = () => {
    const u = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices();
    const voice = voices.find((v) => /en[-_]GB/i.test(v.lang)) ?? voices.find((v) => /^en/i.test(v.lang));
    u.lang = voice?.lang ?? "en-GB";
    if (voice) u.voice = voice;
    u.rate = 0.85;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  };
  return (
    <button type="button" className="link" onClick={say} aria-label={`Hear “${text}”`}>
      Hear it
    </button>
  );
}

const Explained = ({ word }: { word: Word }) => (
  <dl className="explained">
    <div>
      <dt>Example</dt>
      <dd>{word.example}</dd>
    </div>
    <div>
      <dt>Goes with</dt>
      <dd>{word.goes}</dd>
    </div>
    <div>
      <dt>Good for</dt>
      <dd>{USES.find((u) => u.use === word.use)!.name}</dd>
    </div>
    <div>
      <dt>Tip</dt>
      <dd>{word.tip}</dd>
    </div>
  </dl>
);

function Sentence({ word, was = "", save, close }: { word: Word; was?: string; save: (text: string) => void; close?: () => void }) {
  const [text, setText] = useState(was);
  const [wrong, setWrong] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = text.trim().replace(/\s+/g, " ");
    if (!hasWord(word, clean)) return setWrong(`I can’t see “${word.id}” in your sentence yet.`);
    if (clean.split(" ").length < word.id.split(" ").length + 3) return setWrong("A little longer, so it’s a real sentence.");
    save(clean);
  };
  const id = `s-${word.id.replace(/\W/g, "")}`;
  return (
    <form className="sentence" onSubmit={submit}>
      <label htmlFor={id}>Your sentence with “{word.id}”</label>
      <textarea id={id} className="field" rows={2} maxLength={LONGEST} value={text} onChange={(e) => (setText(e.target.value), setWrong(""))} placeholder="Something true about you is easiest to remember" aria-describedby={wrong ? `${id}-w` : undefined} />
      {wrong && (
        <p id={`${id}-w`} role="alert" className="not-yet">
          {wrong}
        </p>
      )}
      <div className="row">
        <button className="btn" disabled={!text.trim()}>
          Save
        </button>
        {close && (
          <button type="button" className="btn plain" onClick={close}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

// Old words, one after another: the meaning first, then the word.
function Quiz({ ids, save, change, day, close }: { ids: string[]; save: WordSave; change: Change; day: string; close: () => void }) {
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false);
  const [knew, setKnew] = useState(0);
  const holder = useHolder(day, at + 1);
  const mine = save.list.find((m) => m.id === ids[at]);
  const go = (yes: boolean) => {
    change(answer(ids[at], yes, day));
    setKnew(knew + Number(yes));
    setShown(false);
    setAt(at + 1);
  };
  if (!mine)
    return (
      <>
        <Asks who={holder}>{knew === ids.length ? "You remembered all of them!" : `${knew} of ${ids.length}. The rest come back tomorrow.`}</Asks>
        <button className="btn" onClick={close}>
          Done
        </button>
      </>
    );
  const word = wordOf(mine.id);
  return (
    <div className="quiz">
      <p className="sub">
        Old word {at + 1} of {ids.length}
      </p>
      {shown ? (
        <Sign word={word} holder={holder}>
          “{mine.text}”
        </Sign>
      ) : (
        <>
          <Asks who={holder}>Which word means “{word.means}”?</Asks>
          <p>You wrote: “{gapped(word, mine.text)}”</p>
        </>
      )}
      <div className="row">
        {shown ? (
          <>
            <button className="btn" onClick={() => go(true)}>
              I knew it
            </button>
            <button className="btn plain" onClick={() => go(false)}>
              Not yet
            </button>
          </>
        ) : (
          <button className="btn" onClick={() => setShown(true)}>
            Show the word
          </button>
        )}
      </div>
    </div>
  );
}

function MyWord({ mine, day, change }: { mine: Mine; day: string; change: Change }) {
  const [editing, setEditing] = useState(false);
  const word = wordOf(mine.id);
  const remove = () => {
    change(forget(mine.id));
    toast(`“${mine.id}” removed`, () => void change((s) => (s.list.some((m) => m.id === mine.id) ? s : { ...s, list: [...s.list, mine] })));
  };
  return (
    <li>
      <h3>{word.id}</h3>
      <p className="sub">
        {capital(word.means)}. {!mine.due ? "You really know this one." : mine.due <= day ? "Back today." : `Back on ${longDay(mine.due)}.`}
      </p>
      {editing ? (
        <Sentence word={word} was={mine.text} save={(text) => (change(write(mine.id, text, day)), setEditing(false))} close={() => setEditing(false)} />
      ) : (
        <>
          <p className="wrote">{mine.text}</p>
          <div className="row">
            <button className="link" onClick={() => setEditing(true)} aria-label={`Change your sentence with “${word.id}”`}>
              Change
            </button>
            <button className="link" onClick={remove} aria-label={`Remove “${word.id}”`}>
              Remove
            </button>
          </div>
        </>
      )}
    </li>
  );
}
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
