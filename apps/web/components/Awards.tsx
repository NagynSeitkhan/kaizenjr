"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useDash } from "@/components/Dash";
import { Asks, Avatar, memberOf, useMembers, usePet } from "@/components/Face";
import { Sprite } from "@/components/Sprite";
import { AWARDS, ceremony, isNews, isOpen, readAwards, sawIt, seasonOf, vote, type Award, type AwardsSave } from "@/lib/awards";
import { nameOf, withNames } from "@/lib/chat";
import type { Job } from "@/lib/jobs";
import { play } from "@/lib/sound";
import { useSave, type Saved } from "@/lib/useSave";
import type { AwardFacts } from "@/lib/wrapped";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// On the front page around New Year, until you've seen the show.
export function AwardsNote({ first }: { first: Saved<AwardsSave> }) {
  const { day, hour, brutal } = useDash();
  const { value } = useSave(AWARDS, readAwards, first);
  const year = seasonOf(day);
  if (brutal || !isNews(day) || value.seen.includes(year)) return null;
  const open = isOpen(year, day, hour);
  return (
    <section className="panel wrapped-ready" aria-labelledby="awardsNoteH">
      <div>
        <h2 id="awardsNoteH">Squad Awards {year}</h2>
        <p className="sub">{open ? "The doors are open, and everyone is already crying." : day.endsWith("12-31") ? "Tonight at 6 PM. Violet has been getting ready since Tuesday." : "December 31 at 6 PM. You have one vote."}</p>
      </div>
      <Link className="btn" href="/awards">
        {open ? "Watch the show" : value.votes[year] === undefined ? "Vote" : "See the page"}
      </Link>
    </section>
  );
}

export function AwardsPage({ first, facts, names }: { first: Saved<AwardsSave>; facts: AwardFacts; names: Record<string, string> }) {
  const { value, change, problem } = useSave(AWARDS, readAwards, first);
  const { day, hour } = useDash();
  const members = useMembers();
  const pet = usePet();
  const [on, setOn] = useState(false);
  const year = facts.year.id;
  const open = isOpen(year, day, hour);
  const seen = value.seen.includes(year);
  const mine = value.votes[year];
  const tell = (text: string) => withNames(text, (n) => nameOf({ names }, n));
  const awards = useMemo(
    () => ceremony(facts, mine, (job: Job) => members.find((m) => m.who === pet?.workers[job])?.n ?? 3),
    [facts, mine, members.length, pet?.workers] // eslint-disable-line react-hooks/exhaustive-deps
  );
  if (on)
    return (
      <Show
        awards={awards}
        tell={tell}
        end={(whole) => {
          setOn(false);
          if (whole) void change(sawIt(year));
        }}
      />
    );
  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <section className="panel" aria-labelledby="awardsH">
        <h2 id="awardsH">Squad Awards {year}</h2>
        <p>{open ? (seen ? "What a night. The carpet still needs cleaning." : "The lights are on. Bun is under the stage for some reason.") : "The show starts on December 31 at 6 PM, Astana time. Some awards come from your real numbers, and some are pure drama."}</p>
        {open ? (
          <div className="row">
            <button className="btn" onClick={() => setOn(true)}>
              {seen ? "Watch it again" : "Start the show"}
            </button>
          </div>
        ) : (
          <Asks who={memberOf(members, 2)?.who}>I have three speeches ready. One for each time I win.</Asks>
        )}
      </section>
      {!(open && seen) && (
        <section className="panel" aria-labelledby="voteH">
          <h2 id="voteH">Fans’ Choice</h2>
          <p className="sub">{mine === undefined ? "One vote, and it’s yours. Who gets it?" : open ? "Your vote is in the envelope. You can still change it." : "Your vote is in. You can change it until the show starts."}</p>
          <div className="ballot" role="group" aria-label="Who gets your vote">
            {members.filter((m) => m.n < 6).map((m) => (
              <button key={m.who} aria-pressed={mine === m.n} onClick={() => void change(vote(year, m.n))}>
                <Avatar member={m} />
                <span>{nameOf({ names }, m.n)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {open && seen && (
        <section className="panel" aria-labelledby="winnersH">
          <h2 id="winnersH">And the winners were</h2>
          <dl className="winners">
            {awards.map((a) => (
              <div key={a.id}>
                <dt>{a.name}</dt>
                <dd>
                  <b>{tell(a.winner)}</b>
                  <span>{tell(a.why)}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {facts.year.since > facts.year.from && <p className="aside">The dashboard only knows you since {new Date(`${facts.year.since}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" })}, so this is the rookie year. Your numbers aren’t saved again for this, they’re counted when you look.</p>}
    </>
  );
}

/* ---------- The show ---------- */
type Step = "nominees" | "drums" | "winner";
function Show({ awards, tell, end }: { awards: Award[]; tell: (text: string) => string; end: (whole: boolean) => void }) {
  const [n, setN] = useState(0);
  const [step, setStep] = useState<Step>("nominees");
  const members = useMembers();
  const box = useRef<HTMLElement>(null);
  const wait = useRef(0);
  const a = awards[n];
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: "start" });
    return () => clearTimeout(wait.current);
  }, []);
  const reveal = () => {
    setStep("winner");
    play("party"); // only when the squad's sounds are on
  };
  const open = () => {
    if (calm()) return reveal();
    setStep("drums");
    wait.current = window.setTimeout(reveal, 1900);
  };
  const next = () => {
    if (n + 1 >= awards.length) return end(true);
    setN(n + 1);
    setStep("nominees");
  };
  const who = (i: number) => memberOf(members, i)?.who;
  return (
    <section ref={box} tabIndex={-1} className="award-show" data-step={step} aria-label={`Squad Awards, ${a.name}`}>
      <div className="award-lights" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <p className="award-count">
        Award {n + 1} of {awards.length}
      </p>
      <h2>{a.name}</h2>
      <div className="award-stage" key={`${n}${step === "winner"}`} aria-live="polite">
        {step === "winner" ? (
          <>
            <p className="award-winner">
              <Sprite art="trophy" />
              <b>{tell(a.winner)}</b>
            </p>
            <p className="award-why">{tell(a.why)}</p>
            <Asks who={who(a.takes)}>{tell(a.speech)}</Asks>
            {a.then && <Asks who={who(a.then.by)}>{tell(a.then.text)}</Asks>}
          </>
        ) : (
          <>
            <Asks who={who(a.host)}>{tell(a.intro)}</Asks>
            <p className="award-why">The nominees are</p>
            <ul className="nominees">
              {a.nominees.map((x, i) => (
                <li key={x} style={{ "--i": i } as CSSProperties}>
                  {tell(x)}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div className="row">
        {step === "winner" ? (
          <button className="story-btn" onClick={next}>
            {n + 1 < awards.length ? "Next award" : "Take a bow"}
          </button>
        ) : (
          <button className="story-btn" onClick={open} disabled={step === "drums"}>
            {step === "drums" ? "And the winner is…" : "Open the envelope"}
          </button>
        )}
        <button className="story-link" onClick={() => end(false)}>
          Leave the hall
        </button>
      </div>
    </section>
  );
}
