import { dayKey } from "./items";
import { readStations, DIAL, type Station } from "./dial";
import { ask, kept } from "./outside";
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
