"use client";

import { useState } from "react";
import Link from "next/link";
import { useFace, usePet } from "@/components/Face";
import { Sprite } from "@/components/Sprite";
import { allLetters, MAIL, openLetter, readMail, type Letter, type MailSave } from "@/lib/mail";
import { itemOf } from "@/lib/room";
import { useSave, type Saved } from "@/lib/useSave";

const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });
const sum = (s: string) => [...s].reduce((n, c) => n + c.charCodeAt(0), 0);

export function Mailbox({ found, first }: { found: Letter[]; first: Saved<MailSave> }) {
  const { value, change, problem } = useSave(MAIL, readMail, first);
  const [open, setOpen] = useState<string | null>(null);
  const [wasNew] = useState(() => new Set(found.filter((l) => !first.value.opened.some((o) => o.id === l.id)).map((l) => l.id)));
  const letters = allLetters(found, value);
  const opened = new Set(value.opened.map((l) => l.id));
  const waiting = letters.filter((l) => !opened.has(l.id)).length;
  const show = (l: Letter) => {
    setOpen(open === l.id ? null : l.id);
    if (!opened.has(l.id)) change(openLetter(l));
  };
  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <p className="waiting" aria-live="polite">
        {waiting ? (waiting === 1 ? "1 letter to open." : `${waiting} letters to open.`) : "You’ve read everything. More letters come when something good happens."}
      </p>
      <ul className="letters">
        {letters.map((l) => (
          <li key={l.id} data-open={open === l.id ? "" : undefined}>
            <button className="envelope" aria-expanded={open === l.id} onClick={() => show(l)} data-new={opened.has(l.id) ? undefined : ""}>
              <Sprite art={opened.has(l.id) ? "read" : "letter"} />
              <span>
                <b>{l.title}</b>
                {dayName(l.day)}
              </span>
            </button>
            {open === l.id && <Paper letter={l} fresh={wasNew.has(l.id)} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function Paper({ letter, fresh }: { letter: Letter; fresh: boolean }) {
  const pet = usePet();
  const crew = pet?.crew ?? [];
  // Whoever has that job writes it. The others take turns.
  const who = pet?.workers[letter.job] ?? (crew.length ? crew[sum(letter.id) % crew.length] : undefined);
  const face = useFace(who);
  const gift = letter.gift ? itemOf(letter.gift) : undefined;
  return (
    <div className={`letter${fresh ? " fresh" : ""}`}>
      <p className="letter-text">{letter.text}</p>
      <div className="signed">
        {face}
        <p>{letter.job || !crew.length ? `Love, ${crew.length ? "me" : (pet?.name ?? "your pet")}` : "Love, all of us"}</p>
      </div>
      {gift && (
        <div className="gift">
          <Sprite item={gift.id} />
          <p>
            <b>{gift.name}</b>
            <Link href="/room">Put it in the room</Link>
          </p>
        </div>
      )}
    </div>
  );
}

// The little envelope on the front page.
export function MailButton({ waiting }: { waiting: number }) {
  return (
    <Link className="mail-button" href="/mail" aria-label={waiting ? `Mailbox, ${waiting} new` : "Mailbox"} title="Mailbox">
      <Sprite art={waiting ? "letter" : "read"} />
      {waiting > 0 && <b aria-hidden="true">{waiting}</b>}
    </Link>
  );
}
