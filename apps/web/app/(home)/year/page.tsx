import { Suspense } from "react";
import { Cover } from "@/components/Brutal";
import { Scene } from "@/components/Scene";
import { YearPage } from "@/components/Year";
import { dayKey } from "@/lib/items";
import { FIRST, yearOf } from "@/lib/year";
import { getYear } from "@/lib/yearSaves";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const now = yearOf(dayKey(new Date()));
  const asked = Number((await searchParams).year);
  const year = Number.isInteger(asked) && asked >= FIRST && asked <= now ? asked : now;
  return (
    <>
      <Scene title={`${year} in pixels`} sub="One photo a day, very small." />
      <Suspense>
      <main className="wrap stack">
        <Cover what="The photos are covered.">
          <YearPage key={year} year={year} last={now} first={await getYear(year)} />
        </Cover>
      </main>
      </Suspense>
    </>
  );
}
