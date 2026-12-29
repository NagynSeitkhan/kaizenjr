import { currencyOf, toNumber } from "@/lib/amounts";
import type { Way } from "@/lib/spending";

// A push message from Kaspi, in Russian or Kazakh, turned into a payment. No database here.
// Kaspi says it sends none for QR payments, bills, orders in its shop and transfers to other
// Kaspi clients, so those are still written by hand. What the messages really look like isn't
// published anywhere, so this is careful: when it isn't sure, nothing is saved.
export type Heard =
  | { is: "payment"; way: Way; amount: number; cur: string; name: string }
  | { is: "code" } // a sign-in code, which is never kept in any way
  | { is: "skip"; why: string }
  | { is: "unknown"; shape: string }; // the message with every digit hidden

const SPACES = /[\s\u00a0\u202f]+/g;
const CODE = /(?<!\p{L})(код\p{L}*|пароль|code|password|құпия ?с[өо]з\p{L}*|sms|смс)(?!\p{L})/iu;
const FAILED = /отказ|отклон|недостаточно|не (прош|выполн|удал|хватает)|неуспешн|бас тарт|жеткіліксіз|қабылданбады|сәтсіз|declined|failed/iu;
const OWN = /сво(им|ими|их|его|ему|й) (сч[её]т|депозит|карт)|между сч[её]т|өз шот|өз депозит/iu;
const LATER = /напомин|не забуд|предсто|внесите|оплатите|до \d{1,2}[. ]|еске сал|төлеңіз|ұмытпаңыз|одобрен|предлага|доступна рассрочка|скидк|розыгрыш|жеңілдік/iu;
const BONUS = /бонус/iu;
// “Кешбэк за покупку” isn't a purchase. But a purchase can say how much cashback it gives.
const CASHBACK = /к[еэ]ш[\s-]?б[еэ]к|cash[\s-]?back/iu;
const A_PURCHASE = /(?:^|[\n:.]\s*)(покупка|оплата|плат[её]ж|сатып алу|төлем|purchase|payment)(?!\p{L})/iu;

const GOT = /возврат|отмена покупки|пополн|зачисл|поступ|получен (перевод|плат)|вы получили|вам перев|перевод от|входящ|зарплат|қайтар|толықтыр|түсті|есептелді|алдыңыз|received|refund|top.?up/iu;
const SENT = /перевод|перев[её]л|отправлен|аудар|transfer|sent/iu;
const SPENT = /покупк|оплат|плат[её]ж|списан|сняти|снят[оы]|сатып ал|төле|шешіп|purchase|payment|paid|withdraw/iu;
const CASH = /сняти|снят[оы]|наличн|банкомат|шешіп|қолма|withdraw/iu;

const CUR = "(?:₸|тг|тенге|теңге|kzt|тнг|т(?![\\p{L}])|\\$|usd|€|eur|₽|руб|rub|₩|krw|£|gbp|₺|try|¥|cny|aed)";
const NUMBER = "\\d[\\d\\s.,’']*";
const SUM = new RegExp(`(?:(?<!\\p{L})${CUR}\\s?${NUMBER}|${NUMBER}\\s?${CUR})`, "iu");
// How much is left, a fee or a bonus isn't what was paid.
const NOT_IT = new RegExp(`(?:доступно|баланс|остат\\p{L}*|на сч[её]те|комисси\\p{L}*|бонус\\p{L}*|к[еэ]ш[\\s-]?б[еэ]к\\p{L}*|cash[\\s-]?back|қолжетімді|қолда бар|қалдық|қалды|шотта|available|balance|fee)[^\\d\\n]{0,24}(?:${CUR}\\s?${NUMBER}|${NUMBER}\\s?${CUR}|${NUMBER})\\s?${CUR}?`, "giu");

const WORDS = /^(kaspi\p{L}*(\.kz)?|gold|покупка|оплата|плат[её]ж|перевод\p{L}*|пополнение\p{L}*|возврат|поступление|снятие( наличных)?|наличные|сч[её]та?|карт[аы]?|сатып алу|төлем|аударым|толықтыру|қайтару|успешно|выполнен\p{L}*|сәтті|purchase|payment|transfer)$/iu;
const PERSON = /(?:отправитель|получатель|жіберуші|алушы|магазин|продавец|дүкен|от кого|кому|кімнен|кімге|sender|recipient)\s*[:\-–]?\s*([^\n;]{2,60})/iu;
const FROM = /(?<!\p{L})(?:перевод от|возврат от|от|в магазине|в|на имя|from|at)\s+([\p{Lu}«"][^\n;:]{1,58})/u;

const tidy = (x: string) => x.replace(new RegExp(SUM.source, "giu"), " ").replace(/\*?\d{4,}|\d{1,2}[.:]\d{2}([.:]\d{2,4})?/g, " ").replace(/[«»"*]/g, "").replace(SPACES, " ").replace(/^[\s,.:;+\-–—]+|[\s,:;+\-–—]+$/g, "").slice(0, 60);
function nameIn(text: string): string {
  for (const found of [PERSON.exec(text)?.[1], FROM.exec(text)?.[1]]) {
    const name = found && tidy(found.split(/(?<!(?:^|\s)\p{Lu})[.,] (?=\p{Lu}\p{L}{3,}|\d)/u)[0]);
    if (name && /\p{L}{2}/u.test(name) && !WORDS.test(name)) return name;
  }
  for (const part of text.split(/[\n;,]|\. |: | [–—-] /)) {
    const name = tidy(part);
    if (!/\p{L}{2}/u.test(name) || WORDS.test(name) || name.split(" ").every((w) => WORDS.test(w))) continue;
    const rest = tidy(name.replace(/^(покупка|оплата|плат[её]ж|перевод|пополнение|возврат|снятие|сатып алу|төлем|аударым|purchase|payment)\s+(на сумму\s*|в\s+|от\s+)?/iu, ""));
    if (/\p{L}{2}/u.test(rest) && !WORDS.test(rest) && !/^(с|на|по|вам|вы|сіз|вашего?)\s/iu.test(rest)) return rest;
  }
  return "";
}

export function readKaspi(said: string, nameless = "Kaspi"): Heard {
  const text = said.replace(/[ \t\u00a0\u202f]+/g, " ").trim().slice(0, 1000);
  if (CODE.test(text)) return { is: "code" };
  if (!text) return { is: "skip", why: "An empty message." };
  const plain = text.replace(NOT_IT, " ");
  const sum = SUM.exec(plain)?.[0];
  const amount = sum ? toNumber(sum) : null;
  if (FAILED.test(text)) return { is: "skip", why: "That payment didn’t go through." };
  if (OWN.test(text)) return { is: "skip", why: "Between your own accounts." };
  if (LATER.test(plain)) return { is: "skip", why: "A reminder or an ad." };
  if (CASHBACK.test(text) && !A_PURCHASE.test(text)) return { is: "skip", why: "Only cashback." };
  if (!amount || amount > 1e9) return { is: "skip", why: BONUS.test(text) ? "Only a bonus." : "No amount in it." };
  const way: Way | null = GOT.test(plain) ? "got" : SENT.test(plain) ? "sent" : SPENT.test(plain) ? "spent" : null;
  if (!way) return { is: "unknown", shape: text.replace(/\d/g, "0").replace(/\n/g, " / ").slice(0, 160) };
  const cash = way === "spent" && CASH.test(plain);
  return { is: "payment", way, amount, cur: currencyOf(sum!), name: cash ? "Cash" : nameIn(plain) || (way === "sent" ? "Someone" : nameless) };
}

// A push message from another bank. A purchase looks like this, and the shop is only in the title:
//   Покупка Wolt.com
//   -6 130,8 ₸
//   Доступно 10 000 ₸
//   Списано с карты *0000
// The shop's name is taken out first, so a café called Code isn't a sign-in code. The rest goes the usual way.
export const NAMELESS_CARD = "Card payment";
const BOUGHT = new RegExp(`(?:^|\\n)\\s*(?:покупка|оплата|сатып алу|төлем|purchase|payment)[:.]?\\s+(?:в\\s+|at\\s+)?([^\\n]{1,80}?)\\s*[\\n ]\\s*[-−–—]\\s?(${SUM.source})([\\s\\S]*)$`, "iu");
export function readBank(said: string): Heard {
  const text = said.replace(/[ \t\u00a0\u202f]+/g, " ").trim().slice(0, 1000);
  const [, shop, sum, rest] = BOUGHT.exec(text) ?? [];
  const amount = sum ? toNumber(sum) : null;
  const name = shop && tidy(shop);
  if (name && amount && amount <= 1e9 && /[\p{L}\d]/u.test(name) && !WORDS.test(name) && !CODE.test(rest)) return FAILED.test(rest) ? { is: "skip", why: "That payment didn’t go through." } : { is: "payment", way: "spent", amount, cur: currencyOf(sum), name };
  // "Списано с ..." names the card, not a shop.
  const h = readKaspi(text.replace(/(?<!\p{L})списано с [^\n.;]*/giu, "Списано"), NAMELESS_CARD);
  return h.is === "payment" && /^списано$/iu.test(h.name) ? { ...h, name: NAMELESS_CARD } : h;
}
