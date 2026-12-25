import { Scene } from "@/components/Scene";
import { WordBook } from "@/components/WordToday";
import { getSave } from "@/lib/saves";
import { readWords, WORDS_KEY } from "@/lib/words";

export const dynamic = "force-dynamic";

export default async function WordsPage() {
  return (
    <>
      <Scene title="Words" sub="One a day, and the old ones come back." />
      <main className="wrap stack">
        <WordBook first={await getSave(WORDS_KEY, readWords)} />
      </main>
    </>
  );
}
