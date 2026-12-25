"use client";

import { useSyncExternalStore } from "react";
import { Bedtime } from "@/components/Bedtime";
import { PetFrame } from "@/components/PetFrame";
import { petStore } from "@/lib/stage";

export function TodayPanel() {
  const pet = useSyncExternalStore(petStore.subscribe, petStore.get, petStore.server);
  const full = !!pet && pet.total > 0 && pet.done >= pet.total;
  return (
    <section className="panel" aria-labelledby="todayH">
      <div className="panel-head">
        <h2 id="todayH">Feed {pet?.name.replace(/^The /, "the ") ?? "your pet"} today</h2>
        <a href="/fun/habit-pet.html">Open pet</a>
      </div>
      {pet?.bed && pet.bed.text && (pet.bed.phase !== "awake" || pet.bed.tucked) && <Bedtime bed={pet.bed} />}
      <p className="sub">{pet?.title || "Your habits for today"}</p>
      <div className="bar">
        <i style={{ width: pet && pet.total ? `${(100 * pet.done) / pet.total}%` : 0 }} />
      </div>
      <p className="sub">
        {!pet
          ? "Loading..."
          : !pet.total
            ? "Nothing for today. Open your pet to add a habit."
            : full
              ? `All done. ${pet.name} ${pet.kind === "squad" ? "are" : "is"} full!`
              : `${pet.done} of ${pet.total} eaten`}
      </p>
      <PetFrame />
    </section>
  );
}
