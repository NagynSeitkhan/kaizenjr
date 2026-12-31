import { Suspense } from "react";
import { Cover } from "@/components/Brutal";
import { Scene } from "@/components/Scene";
import { YearPage } from "@/components/Year";
import { dayKey } from "@/lib/items";
import { FIRST, yearOf } from "@/lib/year";
import { MOOD, readMood } from "@/lib/mood";
import { getSave } from "@/lib/saves";
import { getYear } from "@/lib/yearSaves";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ year?: string; map?: string }> }) {
  const now = yearOf(dayKey(new Date()));
  const { year: which, map } = await searchParams;
  const asked = Number(which);
  const year = Number.isInteger(asked) && asked >= FIRST && asked <= now ? asked : now;
  const [first, mood] = await Promise.all([getYear(year), getSave(MOOD, readMood)]);
  return (
    <>
      <Scene title={`${year} in pixels`} sub="One photo and one color a day." />
      <Suspense>
      <main className="wrap stack">
        <Cover what="The year is covered.">
          <YearPage key={year} year={year} last={now} first={first} mood={mood} map={map === "moods" ? "moods" : "photos"} />
        </Cover>
      </main>
      </Suspense>
    </>
  );
}
