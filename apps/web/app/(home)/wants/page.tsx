import { Suspense } from "react";
import { Cover } from "@/components/Brutal";
import { Scene } from "@/components/Scene";
import { WantsPage } from "@/components/Wants";
import { getSave } from "@/lib/saves";
import { readWants, WANTS } from "@/lib/wants";

export const dynamic = "force-dynamic";

export default async function Page() {
  const first = await getSave(WANTS, readWants);
  return (
    <>
      <Scene title="Sleep on it" sub="Seven nights, then Bun asks." />
      <Suspense>
        <main className="wrap stack">
          <Cover what="The list is covered.">
            <WantsPage first={first} />
          </Cover>
        </main>
      </Suspense>
    </>
  );
}
