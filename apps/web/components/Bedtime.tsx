"use client";

import { goToSleep } from "@/components/PetFrame";
import type { Bed } from "@/lib/stage";

// Half an hour before bedtime it offers to tuck the pet in, and in the morning it says how it went.
export function Bedtime({ bed }: { bed: Bed }) {
  return (
    <div className="bedtime">
      <p aria-live="polite">{bed.text}</p>
      {bed.soon && (
        <button className="btn" onClick={() => goToSleep(true)}>
          Going to sleep
        </button>
      )}
      {bed.tucked && (
        <button className="link" onClick={() => goToSleep(false)}>
          I’m still up
        </button>
      )}
    </div>
  );
}
