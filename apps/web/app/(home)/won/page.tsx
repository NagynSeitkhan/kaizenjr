import { Suspense } from "react";
import { Scene } from "@/components/Scene";
import { WonPage } from "@/components/Won";
import { getRates } from "@/lib/farNews";
import { readWon, WON } from "@/lib/rates";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [first, rates] = await Promise.all([getSave(WON, readWon), getRates()]);
  return (
    <>
      <Scene title="Won to tenge" sub="And then to burgers." />
      <Suspense>
        <main className="wrap stack">
          <WonPage first={first} rates={rates} />
        </main>
      </Suspense>
    </>
  );
}
