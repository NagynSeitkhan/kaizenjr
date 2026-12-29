import { Suspense } from "react";
import { Cover } from "@/components/Brutal";
import { Scene } from "@/components/Scene";
import { WrappedPage } from "@/components/Wrapped";
import { getWrapped } from "@/lib/wrapped";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ open?: string; week?: string }> }) {
  const [{ open, week }, all] = await Promise.all([searchParams, getWrapped(new Date())]);
  return (
    <>
      <Scene title="Wrapped" sub="Your weeks and months, with commentary." />
      <Suspense>
        <main className="wrap stack">
          <Cover what="The report is covered.">
            <WrappedPage all={all} open={open ?? week ?? ""} />
          </Cover>
        </main>
      </Suspense>
    </>
  );
}
