import { Karaoke } from "@/components/Karaoke";
import { Scene } from "@/components/Scene";
import { PLAY, readPlay } from "@/lib/play";
import { getSave } from "@/lib/saves";
import { readWords, WORDS_KEY } from "@/lib/words";

export const dynamic = "force-dynamic";

export default async function KaraokePage() {
  const [first, words] = await Promise.all([getSave(PLAY, readPlay), getSave(WORDS_KEY, readWords)]);
  return (
    <>
      <Scene title="Word karaoke" sub="Sing along if nobody’s home." />
      <main className="wrap stack">
        <Karaoke first={first} mine={words.value.list.map((m) => m.id)} />
      </main>
    </>
  );
}
