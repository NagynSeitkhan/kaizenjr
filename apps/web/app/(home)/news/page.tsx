import { Suspense } from "react";
import { NewsPage } from "@/components/News";
import { Scene } from "@/components/Scene";
import { NEWS, readNews } from "@/lib/news";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function Page() {
  const first = await getSave(NEWS, readNews);
  return (
    <>
      <Scene title="News" sub="Only what you asked for." />
      <Suspense>
        <main className="wrap stack">
          <NewsPage first={first} />
        </main>
      </Suspense>
    </>
  );
}
