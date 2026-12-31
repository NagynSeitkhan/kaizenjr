"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCold } from "@/components/Brutal";
import { MoodSquares } from "@/components/Mood";
import { memberOf, useMembers, usePet } from "@/components/Face";
import { Story, type Slide } from "@/components/Story";
import type { Job } from "@/lib/jobs";
import { hoursText } from "@/lib/nights";
import type { AllWrapped, Ready, Stretch } from "@/lib/wrapped";
import { examSlides, isMonth, nameOf, slidesOf, titleOf } from "@/lib/wrapped-story";

const SEEN = "wrapped-seen"; // the newest week opened on this device
const seenOf = (key: string) => {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};
const keyOf = (id: string) => (id === "ielts" ? `${SEEN}-ielts` : id.length === 7 ? `${SEEN}-month` : SEEN);
const date = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });

export function WrappedReady({ week, month }: Ready) {
  const cold = useCold();
  const [on, setOn] = useState<"month" | "week" | null>(null);
  // A month is bigger news than a week, when both are ready.
  useEffect(() => setOn(month && seenOf(keyOf(month)) < month ? "month" : week && seenOf(SEEN) < week ? "week" : null), [week, month]);
  return on ? (
    <section className="panel wrapped-ready" aria-labelledby="readyH">
      <div>
        <h2 id="readyH">{cold(on === "month" ? "Your month is Wrapped" : "Your week is Wrapped")}</h2>
        <p className="sub">{cold("Sleep, steps, tasks, and a title you didn’t ask for.")}</p>
      </div>
      <Link className="btn" href={`/wrapped?open=${on === "month" ? month : week}`}>
        Open it
      </Link>
    </section>
  ) : null;
}

// One square a day, for the longer ones.
function Squares({ of }: { of: Stretch }) {
  const most = Math.max(1, ...of.marks);
  return (
    <span className="story-squares" role="img" aria-label={`${of.marks.filter(Boolean).length} of ${of.days} days with something done`}>
      {of.marks.map((n, i) => (
        <i key={i} style={{ opacity: n ? 0.35 + (0.65 * n) / most : 0.12 }} />
      ))}
    </span>
  );
}

export function WrappedPage({ all, open }: { all: AllWrapped; open: string }) {
  const { weeks, months, exam } = all;
  const [id, setId] = useState(open);
  const members = useMembers();
  const pet = usePet();
  const find = (list: Stretch[]) => list.findIndex((w) => w.id === id);
  const list = find(weeks) >= 0 ? weeks : months;
  const at = find(list);
  const now = id === "ielts" ? exam?.is : list[at];
  const newest = !!now && (id === "ielts" || at === 0);
  useEffect(() => {
    if (!newest) return;
    try {
      if (seenOf(keyOf(id)) < id) localStorage.setItem(keyOf(id), id);
    } catch {}
  }, [newest, id]);
  if (now) {
    const worker = (job: Job) => members.find((m) => m.who === pet?.workers[job])?.n ?? memberOf(members, 3)?.n ?? 3;
    const slides: Slide[] = id === "ielts" ? examSlides(now, <Squares of={now} />, worker) : slidesOf(now, list[at + 1], <Squares of={now} />, <MoodSquares of={now.moods} />);
    return (
      <Story
        key={id}
        label={id === "ielts" ? "Your road to IELTS, Wrapped" : `Your ${isMonth(now) ? "month" : "week"}, ${nameOf(now)}`}
        slides={slides}
        close={() => {
          setId("");
          history.replaceState(null, "", "/wrapped");
        }}
      />
    );
  }
  return (
    <>
      {exam && (
        <section className="panel" aria-labelledby="ieltsWrappedH">
          <h2 id="ieltsWrappedH">Your road to IELTS</h2>
          <p className="sub">{exam.is ? "Everything you did for it, from the first day." : `Every essay, word and minute of speaking. It opens on ${date(exam.day)} at 5 PM, when the exam is over.`}</p>
          {exam.is && (
            <div className="row">
              <button className="btn" onClick={() => setId("ielts")}>
                Open it
              </button>
            </div>
          )}
        </section>
      )}
      <Many id="monthsH" title="Your months" about="A new one comes on the last day of the month at 6 PM." list={months} open={setId} />
      <Many id="weeksH" title="Your weeks" about="A new one comes every Sunday at 6 PM." list={weeks} open={setId} />
    </>
  );
}

function Many({ id, title, about, list, open }: { id: string; title: string; about: string; list: Stretch[]; open: (id: string) => void }) {
  return (
    <section className="panel" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <p className="sub">
        {!list.length && "None yet. "}
        {about}
      </p>
      {list.length > 0 && (
        <ul className="weeks">
          {list.map((w) => (
            <li key={w.id}>
              <button type="button" onClick={() => open(w.id)}>
                <b>{titleOf(w)[0]}</b>
                <span>{nameOf(w)}</span>
                <small>{[w.things && `${w.things} done`, w.sleep && `${hoursText(w.sleep.average)} of sleep`, w.steps && `${w.steps.km.toFixed(1)} km`].filter(Boolean).join(", ")}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
