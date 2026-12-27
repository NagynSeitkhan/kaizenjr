"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Cover, useCold } from "@/components/Brutal";
import { useDash } from "@/components/Dash";
import { Bedtime } from "@/components/Bedtime";
import { PetFrame } from "@/components/PetFrame";
import { SleepAsk } from "@/components/SleepAsk";
import { petStore } from "@/lib/stage";

export function TodayPanel({ slept, picks }: { slept: { asleep: number; fell: number | null; opened: string } | null; picks: number }) {
  const pet = useSyncExternalStore(petStore.subscribe, petStore.get, petStore.server);
  const { brutal } = useDash();
  const cold = useCold();
  const full = !!pet && pet.total > 0 && pet.done >= pet.total;
  return (
    <section className="panel" aria-labelledby="todayH">
      <div className="panel-head">
        <h2 id="todayH">{brutal ? "Orders" : `Feed ${pet?.name.replace(/^The /, "the ") ?? "your pet"} today`}</h2>
        <a href="/fun/habit-pet.html">{brutal ? "Full plan" : "Open pet"}</a>
      </div>
      <div className="panel-body">
      {!brutal && pet?.bed && pet.bed.text && (pet.bed.phase !== "awake" || pet.bed.tucked) && <Bedtime bed={pet.bed} />}
      {slept && (
        <Cover line what="Show last night">
          <SleepAsk {...slept} />
        </Cover>
      )}
      <p className="sub">{pet?.title || cold("Your habits for today")}</p>
      <div className="bar">
        <i style={{ width: pet && pet.total ? `${(100 * pet.done) / pet.total}%` : 0 }} />
      </div>
      <p className="sub">
        {!pet
          ? "Loading..."
          : !pet.total
            ? brutal
              ? "No orders for today."
              : "Nothing for today. Open your pet to add a habit."
            : brutal
              ? full
                ? "All orders complete."
                : `${pet.done} of ${pet.total} complete`
            : full
              ? `All done. ${pet.name} ${pet.kind === "squad" ? "are" : "is"} full!`
              : `${pet.done} of ${pet.total} eaten`}
      </p>
      {picks > 0 && !brutal && (
        <p className="slept">
          <Link href="/room">{picks === 1 ? "Pick something for the pixel room" : `Pick ${picks} things for the pixel room`}</Link>
        </p>
      )}
      <PetFrame />
      </div>
    </section>
  );
}
