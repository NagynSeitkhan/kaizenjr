"use client";

import { useState } from "react";
import Link from "next/link";
import { useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Asks, memberOf, useMembers } from "@/components/Face";
import { nameOf } from "@/lib/chat";
import { around, KAZAKH, met, mine, oddOne, readKazakh, sayOf, todays, todo, wordOf, type KazakhSave } from "@/lib/kazakh";
import { WORDS, type Word } from "@/lib/kazakh-words";
import { play } from "@/lib/sound";
import { useSave, type Saved } from "@/lib/useSave";

type Props = { first: Saved<KazakhSave>; names: Record<string, string> };

function Pair({ word }: { word: Word }) {
  return (
    <p className="kaz-pair">
      <b lang="kk">{word.kk}</b>
      <b lang="ko">{word.ko}</b>
      <span>{word.en}</span>
      <span>{word.read}</span>
    </p>
  );
}

function Marked({ text, piece, lang }: { text: string; piece: string | undefined; lang: "kk" | "ko" }) {
  const [before, mark, after] = around(text, piece);
  return (
    <p lang={lang}>
      {before}
      {mark && <mark>{mark}</mark>}
      {after}
    </p>
  );
}

function Sentences({ word }: { word: Word }) {
  const { right, twin } = word;
  return (
    <div className="kaz-lines">
      <Marked text={right.kk} piece={twin?.[0]} lang="kk" />
      <Marked text={right.ko} piece={twin?.[1]} lang="ko" />
      <p className="sub">{right.en}</p>
      {twin && (
        <p className="sub">
          <span lang="kk">{twin[0].toLowerCase()}</span> and <span lang="ko">{twin[1]}</span> are built the same way: {twin[2]}.
        </p>
      )}
    </div>
  );
}

// The words of today one after another, on the front page and on their own page.
function useLesson(first: Saved<KazakhSave>) {
  const { day } = useDash();
  const { value, change, problem } = useSave(KAZAKH, readKazakh, first);
  // The answer stays on the screen until you go on, though its word is already done.
  const [said, setSaid] = useState<{ id: string; day: string; yes: boolean } | null>(null);
  const [more, setMore] = useState(false);
  const left = todo(value, day, more);
  const id = said?.id ?? left[0];
  return {
    day, value, change, problem, said,
    word: id ? wordOf(id) : null,
    next: said ? left.filter((x) => x !== said.id).length > 0 : false,
    fresh: todo(value, day, true).length > left.length,
    answer: (yes: boolean) => {
      const right = yes === sayOf(wordOf(id), day).true;
      setSaid({ id, day, yes });
      setMore(false);
      play(right ? "nom" : "flip");
      void change(met(id, right, day));
    },
    go: (extra = false) => {
      setSaid(null);
      setMore(extra);
    },
  };
}

function Lesson({ lesson, names }: { lesson: ReturnType<typeof useLesson>; names: Props["names"] }) {
  const cold = useCold();
  const { brutal } = useDash();
  const members = useMembers();
  const { word, said, value, change } = lesson;
  if (!word) return null;
  const say = sayOf(word, said?.day ?? lesson.day);
  const line = say.true ? word.right : word.wrong;
  const member = memberOf(members, say.by);
  const right = said && said.yes === say.true;
  const odd = value.odd.includes(word.id);
  return (
    <>
      <Asks who={member?.who}>
        <span lang="kk">{line.kk}</span>
      </Asks>
      {!said ? (
        <>
          <p className="sub">{brutal || !member ? "Can this be true?" : `Can this be true, or did ${nameOf({ names }, member.n)} get it wrong?`}</p>
          <div className="row">
            <button className="btn" onClick={() => lesson.answer(true)}>
              {cold("Correct")}
            </button>
            <button className="btn plain" onClick={() => lesson.answer(false)}>
              {cold("Bruh")}
            </button>
          </div>
        </>
      ) : (
        <div className="kaz-answer">
          <p role="status">
            <b>{right ? (say.true ? "Yes, that’s true." : "Right, that’s nonsense.") : say.true ? "It was true!" : "Read it again."}</b> “{line.en}”
          </p>
          <Pair word={word} />
          <Sentences word={word} />
          <div className="row">
            {lesson.next && (
              <button className="btn" onClick={() => lesson.go()}>
                Next word
              </button>
            )}
            <button className="link" aria-pressed={odd} onClick={() => void change(oddOne(word.id, !odd))}>
              {odd ? "Reported. Take it back" : "This sounds wrong"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

const Problem = () => (
  <p className="problem" role="alert">
    That didn’t save. Check your internet and try again.
  </p>
);

export function KazakhToday({ first, names }: Props) {
  const cold = useCold();
  const lesson = useLesson(first);
  const last = todays(lesson.value, lesson.day);
  if (!lesson.word && !last) return null;
  return (
    <section className="panel kaz" aria-labelledby="kazH">
      <div className="panel-head">
        <h2 id="kazH">{cold("Kazakh word")}</h2>
        <Link href="/kazakh">All words</Link>
      </div>
      <div className="panel-body">
        {lesson.problem && <Problem />}
        {lesson.word ? (
          <Lesson key={lesson.word.id} lesson={lesson} names={names} />
        ) : (
          <>
            <Pair word={last!} />
            <Sentences word={last!} />
          </>
        )}
      </div>
    </section>
  );
}

export function KazakhBook({ first, names }: Props) {
  const lesson = useLesson(first);
  const { value, change, word, said, next, fresh } = lesson;
  const list = mine(value).filter((w) => w !== word);
  const finished = said && !next;
  return (
    <>
      {lesson.problem && <Problem />}
      <section className="panel kaz" aria-labelledby="kazH">
        <h2 id="kazH">{word && !finished ? "Can this be true?" : "Done for today"}</h2>
        {word ? <Lesson key={word.id} lesson={lesson} names={names} /> : <p>{fresh ? "A new word comes tomorrow. The ones you missed come back too." : `You met all ${WORDS.length} words. The old ones still come back sometimes.`}</p>}
        {(!word || finished) && fresh && (
          <div className="row">
            <button className="btn" onClick={() => lesson.go(true)}>
              One more word
            </button>
          </div>
        )}
      </section>
      {list.length > 0 && (
        <section className="panel" aria-labelledby="kazListH">
          <h2 id="kazListH">Your words</h2>
          <div className="kaz-list">
            {list.map((w) => (
              <details key={w.id}>
                <summary>
                  <Pair word={w} />
                </summary>
                <Sentences word={w} />
              </details>
            ))}
          </div>
        </section>
      )}
      {value.odd.length > 0 && (
        <section className="panel" aria-labelledby="kazOddH">
          <h2 id="kazOddH">You said these sound wrong</h2>
          <p>They don’t come back until they’re fixed. Tell Claude about them.</p>
          <ul className="kaz-odd">
            {value.odd.map((id) => (
              <li key={id}>
                <span lang="kk">{wordOf(id).right.kk}</span> <span lang="kk">{wordOf(id).wrong.kk}</span>
                <button className="link" onClick={() => void change(oddOne(id, false))}>
                  It’s fine
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="aside">
        Kazakh and Korean aren’t proven relatives, but they work alike: the verb waits until the end, and small endings do the job of “to”, “in” and “with”. The words were checked in <a href="https://en.wiktionary.org/wiki/Category:Kazakh_lemmas">Wiktionary</a>. Claude wrote the sentences, so if one sounds wrong to you, you’re probably right.
      </p>
    </>
  );
}
