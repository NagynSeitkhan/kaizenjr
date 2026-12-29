import { dayKey } from "./items";
import { readStations, DIAL, type Station } from "./dial";
import { ask, kept } from "./outside";
import { readTitle } from "./songs";
import { readBank, readDay, readOther, type Rates } from "./rates";

// Rates and radio stations, from other sites and never from the database.
const HOUR = 3600;
export const getRates = () =>
  kept("rates", 3 * HOUR, async (): Promise<Rates> => {
    const date = dayKey(new Date()).split("-").reverse().join(".");
    const bank = await ask(`https://nationalbank.kz/rss/get_rates.cfm?fdate=${date}`)
      .then((r) => r.text())
      .then(readBank)
      .catch(() => null);
    const rates = bank ?? readOther(await ask("https://open.er-api.com/v6/latest/KZT").then((r) => r.json()));
    if (!rates) throw new Error("no rates in the answer");
    return rates;
  });

// The National Bank's rates of one day, for payments in foreign money. Only from the bank, and only
// for exactly that day, because the rate is saved with the payment. A past day never changes.
export const getDayRates = (day: string) =>
  kept(`rates-${day}`, 24 * HOUR, async () => {
    const found = readDay(await ask(`https://nationalbank.kz/rss/get_rates.cfm?fdate=${day.split("-").reverse().join(".")}`).then((r) => r.text()));
    if (found?.day !== day) throw new Error("not that day");
    return found.one;
  });

// The list is run by volunteers on a few servers, so the next one is asked when one is down.
const LISTS = ["https://de1.api.radio-browser.info", "https://de2.api.radio-browser.info", "https://fi1.api.radio-browser.info"];
export const getStations = () =>
  kept("stations", 6 * HOUR, async (): Promise<Station[]> => {
    for (const list of LISTS) {
      const found = await ask(`${list}/json/stations/byuuid?uuids=${DIAL.map((s) => s.id).join(",")}`)
        .then((r) => r.json())
        .then(readStations)
        .catch(() => []);
      if (found.length) return found;
    }
    throw new Error("no list answered");
  });

// What's on right now. A station that's asked for it puts its text between the sound: every
// "icy-metaint" bytes there's one byte that says how long the text is, and then the text.
const TALKS = new Set(["8890f793-36f4-4218-8f53-3d34a75db66a"]); // Radio Classique names its shows, not the music
export async function hearSong(station: Station): Promise<string | null> {
  if (TALKS.has(station.id)) return null;
  const stop = new AbortController();
  const patience = setTimeout(() => stop.abort(), 9000);
  try {
    const r = await fetch(station.url, { cache: "no-store", signal: stop.signal, headers: { "Icy-MetaData": "1", "User-Agent": "Mozilla/5.0 (compatible; personal-dashboard)" } });
    const every = Number(r.headers.get("icy-metaint"));
    if (!r.ok || !r.body || !(every > 0 && every < 200_000)) return null;
    let bytes = new Uint8Array(0);
    let at = every; // where the next text is
    const from = r.body.getReader();
    while (bytes.length < 700_000) {
      const { done, value } = await from.read();
      if (done) return null;
      const more = new Uint8Array(bytes.length + value.length);
      more.set(bytes);
      more.set(value, bytes.length);
      bytes = more;
      while (at < bytes.length) {
        const end = at + 1 + bytes[at] * 16;
        if (end > bytes.length) break;
        const text = bytes.slice(at + 1, end);
        const title = readTitle(new TextDecoder().decode(text));
        // Old stations don't write in UTF-8.
        if (title) return title.includes("\ufffd") ? readTitle(new TextDecoder("latin1").decode(text)) : title;
        // An empty one means "the same as before", so it waits for the next.
        if (bytes[at] && /StreamTitle=/.test(new TextDecoder().decode(text))) return null;
        at = end + every;
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(patience);
    stop.abort();
  }
}
