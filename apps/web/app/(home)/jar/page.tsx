import { Suspense } from "react";
import { Cover } from "@/components/Brutal";
import { JarPage } from "@/components/Jar";
import { Scene } from "@/components/Scene";
import { JAR, readJar } from "@/lib/jar";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function Page() {
  const first = await getSave(JAR, readJar);
  return (
    <>
      <Scene title="Good things jar" sub="For the days that need it." />
      <Suspense>
        <main className="wrap stack">
          <Cover what="The jar is covered.">
            <JarPage first={first} />
          </Cover>
        </main>
      </Suspense>
    </>
  );
}
