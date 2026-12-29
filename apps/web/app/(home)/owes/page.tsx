import { Suspense } from "react";
import { Cover } from "@/components/Brutal";
import { OwesPage } from "@/components/Owes";
import { Scene } from "@/components/Scene";
import { OWES, readOwes } from "@/lib/owes";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function Page() {
  const first = await getSave(OWES, readOwes);
  return (
    <>
      <Scene title="Who owes me" sub="Bun wears a suit for this." />
      <Suspense>
        <main className="wrap stack">
          <Cover what="Names and amounts are covered.">
            <OwesPage first={first} />
          </Cover>
        </main>
      </Suspense>
    </>
  );
}
