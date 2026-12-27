import { Scene } from "@/components/Scene";
import { WrappedPage } from "@/components/Wrapped";
import { getWeeks } from "@/lib/wrapped";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const [{ week }, weeks] = await Promise.all([searchParams, getWeeks(new Date())]);
  return (
    <>
      <Scene title="Sunday Wrapped" sub="Your week, with commentary." />
      <main className="wrap stack">
        <WrappedPage weeks={weeks} open={week ?? ""} />
      </main>
    </>
  );
}
