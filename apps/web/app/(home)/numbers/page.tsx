import { Cover } from "@/components/Brutal";
import { Notice } from "@/components/Notice";
import { Scene } from "@/components/Scene";
import { SleepScores } from "@/components/SleepScores";
import { getNumbers } from "@/lib/numbers";

export const dynamic = "force-dynamic";

export default async function NumbersPage({ searchParams }: { searchParams: Promise<{ sent?: string; formError?: string }> }) {
  const [{ points, totals }, params] = await Promise.all([getNumbers(), searchParams]);
  return (
    <>
      <Scene title="Numbers" sub="Everything we counted." />
      <main className="wrap stack">
        {params.sent && <Notice text="Sent. It’s in your Telegram." />}
        {params.formError && (
          <p className="problem" role="alert">
            {params.formError}
          </p>
        )}
        <Cover what="Sleep and totals are covered.">
        <SleepScores points={points} />
        <section className="panel" aria-labelledby="totalsH">
          <h2 id="totalsH">Since the start</h2>
          <dl className="totals">
            {totals.map(({ name, value }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="panel" aria-labelledby="cardH">
          <h2 id="cardH">This week’s postcard</h2>
          <p className="sub">One goes to your Telegram every Sunday evening. This is how it looks so far.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="postcard" src="/api/postcard" alt="A pixel postcard with your week so far" width={1200} height={800} />
          <form method="POST" action="/api/postcard">
            <button className="btn plain">Send it to Telegram now</button>
          </form>
        </section>
        </Cover>
      </main>
    </>
  );
}
