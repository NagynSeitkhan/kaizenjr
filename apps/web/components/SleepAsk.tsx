"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GUESSES, hoursText } from "@/lib/nights";
import { toast } from "@/lib/stage";

// Last night, and one tap to say when you fell asleep. Without an answer it's your usual time.
export function SleepAsk({ asleep, fell, opened }: { asleep: number; fell: number | null; opened: string }) {
  const [open, setOpen] = useState(fell === null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function say(minutes: number) {
    setBusy(true);
    try {
      const res = await fetch("/api/sleep", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fell: minutes }) });
      if (!res.ok) throw new Error();
      setOpen(false);
      router.refresh();
    } catch {
      toast("That didn’t save. Check your internet and try again.");
    }
    setBusy(false);
  }
  return (
    <div className="slept">
      <Link href="/week#sleepH">You slept about {hoursText(asleep)} last night</Link>
      {open ? (
        <div className="fell" role="group" aria-labelledby="fellQ">
          <p id="fellQ">When did you fall asleep?{opened && ` ${opened}`}</p>
          <div>
            {GUESSES.map(([minutes, name]) => (
              <button key={minutes} type="button" disabled={busy} aria-pressed={fell === minutes} onClick={() => void say(minutes)}>
                {name}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <button type="button" className="link" onClick={() => setOpen(true)}>
          Change it
        </button>
      )}
    </div>
  );
}
