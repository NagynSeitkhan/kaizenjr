// The word of the day: useful words for IELTS, your sentence with each one, and
// when it comes back. Used by the server and the browser, so no database in here.
export const WORDS_KEY = "words"; // its row in FunSave
export const LONGEST = 300;

export type Use = "charts" | "essays" | "speaking";
export const USES: { use: Use; name: string }[] = [
  { use: "charts", name: "Charts, Writing Task 1" },
  { use: "essays", name: "Essays, Writing Task 2" },
  { use: "speaking", name: "Speaking" },
];
export interface Word {
  id: string; // the word itself
  kind: string;
  say: string; // the loud part is in capitals
  means: string;
  example: string; // always has the word itself
  goes: string; // words it's often used with
  tip: string;
  use: Use;
  stems: string[]; // how its forms start, to find it in a sentence
}
const w = (use: Use, id: string, kind: string, say: string, means: string, example: string, goes: string, tip: string, ...stems: string[]): Word => ({
  id, kind, say, means, example, goes, tip, use, stems: stems.length ? stems : [id],
});

// In this order, one of each use after another. New words can go at the end.
export const WORDS: Word[] = [
  w("essays", "significant", "adjective", "sig-NIF-i-kunt", "big or important enough to matter", "Social media has had a significant impact on how people get their news.", "a significant impact, a significant change", "Use it instead of “very big” or “very important”.", "significan"),
  w("charts", "fluctuate", "verb", "FLUK-choo-ayt", "to go up and down again and again", "The price of oil fluctuated between $60 and $80 during the year.", "fluctuate between, fluctuate slightly", "The noun works too: “There were small fluctuations.”", "fluctuat"),
  w("speaking", "fascinating", "adjective", "FAS-i-nay-ting", "so interesting that you can’t stop looking or listening", "I found the museum fascinating, so I stayed for three hours.", "absolutely fascinating, find something fascinating", "Say “absolutely fascinating”, not “very fascinating”.", "fascinat"),
  w("essays", "beneficial", "adjective", "ben-i-FISH-ul", "good for someone or something", "Regular exercise is beneficial to both body and mind.", "beneficial to, highly beneficial", "It goes with “to”: beneficial to students.", "beneficial"),
  w("charts", "steadily", "adverb", "STED-i-lee", "slowly and without stopping", "The number of tourists rose steadily from 2010 to 2019.", "rise steadily, fall steadily", "Change it around for variety: “There was a steady rise.”", "stead"),
  w("speaking", "look forward to", "phrase", "luk FOR-wurd too", "to be happy about something that’s going to happen", "I’m really looking forward to seeing my cousins this summer.", "look forward to seeing, look forward to the weekend", "The next verb ends in -ing: “to seeing”, not “to see”.", "look forward to", "looking forward to", "looks forward to", "looked forward to"),
  w("essays", "consequence", "noun", "KON-si-kwens", "something that happens because of something else, often bad", "One consequence of heavy traffic is poor air quality.", "a serious consequence, as a consequence", "“As a consequence” is a nice change from “so”.", "consequen"),
  w("charts", "account for", "phrase", "uh-KOWNT for", "to be a certain part of the whole", "Coal accounted for 40% of all the energy in 1990.", "account for 40%, account for the largest share", "Very good for pie charts, instead of “was”.", "account for", "accounts for", "accounted for", "accounting for"),
  w("speaking", "convenient", "adjective", "kun-VEE-nyunt", "easy to use or to get to, so it saves you time", "Online shopping is convenient because you don’t have to leave home.", "convenient for, a convenient location", "The noun is “convenience”.", "convenien"),
  w("essays", "tackle", "verb", "TAK-ul", "to start working on a difficult problem", "Governments should tackle pollution before it gets worse.", "tackle a problem, tackle poverty", "Use it instead of “solve” when the problem won’t fully go away.", "tackl"),
  w("charts", "peak", "verb and noun", "peek", "to reach the highest point", "Sales peaked at 5,000 in July and then dropped.", "peak at, reach a peak of", "It goes with “at” and a number: peaked at 5,000.", "peak"),
  w("speaking", "memorable", "adjective", "MEM-er-uh-bul", "so special that you remember it for a long time", "The most memorable part of the trip was the night train.", "a memorable day, a memorable experience", "Great for Part 2, when you describe an event.", "memorabl"),
  w("essays", "contribute to", "phrase", "kun-TRIB-yoot too", "to be one of the reasons for something", "Fast food contributes to health problems in many countries.", "contribute to a problem, contribute to society", "Safer than “cause” when there are many reasons.", "contribut"),
  w("charts", "whereas", "linking word", "wair-AZ", "but, when you compare two things", "Men spent four hours online, whereas women spent only two.", "A rose, whereas B fell", "It joins two facts in one sentence. Don’t start a short sentence with it alone.", "whereas"),
  w("speaking", "keen on", "phrase", "KEEN on", "really liking something", "I’ve never been keen on sports, but I love dancing.", "keen on music, not very keen on", "A natural change from “I like”.", "keen on"),
  w("essays", "essential", "adjective", "i-SEN-shul", "so important that you can’t do without it", "Clean water is essential for a healthy life.", "essential for, an essential part of", "Don’t say “very essential”. It’s already strong.", "essential"),
  w("charts", "approximately", "adverb", "uh-PROK-si-mut-lee", "close to a number, but not exactly", "Approximately half of the students walked to school.", "approximately 30%, approximately half", "Use it when the line on the chart is between two numbers.", "approximate"),
  w("speaking", "in the long run", "phrase", "in thuh LONG run", "after a long time, not right now", "Learning to cook takes time, but it saves money in the long run.", "better in the long run, cheaper in the long run", "Good for Part 3, when you talk about results.", "in the long run"),
  w("essays", "drawback", "noun", "DRAW-bak", "a bad side of something", "The main drawback of living in a big city is the cost.", "the main drawback, a drawback of", "Use it so you don’t repeat “disadvantage”.", "drawback"),
  w("charts", "decline", "verb and noun", "di-KLYN", "to become less or lower", "The number of smokers declined sharply after 2005.", "decline sharply, a steady decline", "“Decline in” for what: a decline in sales.", "declin"),
  w("speaking", "get along with", "phrase", "get uh-LONG with", "to have a good, friendly relationship with someone", "I get along with my sister much better now that we’re older.", "get along well with", "Past: “got along with”.", "get along", "gets along", "got along", "getting along"),
  w("essays", "widespread", "adjective", "WYD-spred", "happening in many places or among many people", "There is widespread concern about the use of personal data.", "widespread use, widespread concern", "One word, and there’s no “-ly” form.", "widespread"),
  w("charts", "remain", "verb", "ri-MAYN", "to stay the same", "The figure remained stable at 20% for ten years.", "remain stable, remain unchanged", "For the flat part of a line. Don’t write “was remained”.", "remain"),
  w("speaking", "overwhelming", "adjective", "oh-vur-WEL-ming", "so much that it’s hard to deal with", "My first week at university was overwhelming, but exciting.", "a bit overwhelming, an overwhelming amount", "You feel “overwhelmed”. The thing is “overwhelming”.", "overwhelm"),
  w("essays", "encourage", "verb", "in-KUR-ij", "to make someone want to do something", "Lower prices would encourage people to use public transport.", "encourage people to do", "The pattern is encourage + person + to do.", "encourag"),
  w("charts", "respectively", "adverb", "ri-SPEK-tiv-lee", "in the same order as you just said them", "France and Spain had 30% and 25% respectively.", "30% and 25% respectively", "It goes at the end, after the numbers.", "respectively"),
  w("speaking", "unwind", "verb", "un-WYND", "to relax after work or stress", "I unwind by listening to music on the way home.", "unwind after work, help me unwind", "It rhymes with “find”. The past is “unwound”.", "unwind", "unwound"),
  w("essays", "inevitable", "adjective", "in-EV-i-tuh-bul", "sure to happen, nobody can stop it", "Some mistakes are inevitable when people learn a language.", "an inevitable result, almost inevitable", "A strong word, so use it once in an essay.", "inevitabl"),
  w("charts", "overall", "adverb", "OH-vur-awl", "when you look at everything together", "Overall, more people chose trains, while fewer chose cars.", "Overall, it is clear that", "Start your summary of the chart with it. Every Task 1 needs one.", "overall"),
  w("speaking", "stand out", "phrase", "stand OWT", "to be easy to notice because it’s different or better", "One teacher stands out because she never gave up on us.", "stand out from, stand out because", "Good for “the best” or “the most interesting” questions.", "stand out", "stands out", "stood out", "standing out"),
  w("essays", "sustainable", "adjective", "suh-STAY-nuh-bul", "able to go on for a long time without harming nature", "Cities need more sustainable forms of transport.", "sustainable development, a sustainable way", "Good for environment topics.", "sustainab"),
  w("charts", "proportion", "noun", "pruh-POR-shun", "a part of a whole", "The proportion of people living alone doubled.", "a large proportion of, a small proportion of", "Use it with percentages, not with exact numbers of things.", "proportion"),
  w("speaking", "from time to time", "phrase", "from tym too tym", "sometimes, but not often", "I still play the piano from time to time.", "every now and then means the same", "Use it instead of “sometimes” in Part 1.", "from time to time"),
  w("essays", "priority", "noun", "pry-OR-i-tee", "the thing that’s most important to do first", "Education should be a top priority for every government.", "a top priority, give priority to", "“Prioritize” is the verb.", "priorit"),
  w("charts", "exceed", "verb", "ik-SEED", "to be more than a number", "The number of visitors exceeded two million in 2018.", "exceed 50%, exceed the limit", "Don’t add “than”: exceeded two million.", "exceed"),
  w("speaking", "make the most of", "phrase", "mayk thuh MOHST ov", "to use something as well as you can", "I try to make the most of my winter break.", "make the most of the time, make the most of it", "Natural for plans, trips and free time.", "make the most of", "makes the most of", "made the most of", "making the most of"),
  w("essays", "controversial", "adjective", "kon-truh-VUR-shul", "making people disagree strongly", "Using animals in research is a controversial topic.", "a controversial topic, highly controversial", "Good for the first sentence of a “discuss both views” essay.", "controvers"),
  w("charts", "dramatically", "adverb", "druh-MAT-ik-lee", "a lot and very fast", "Phone use increased dramatically after 2007.", "increase dramatically, drop dramatically", "Only for really big changes. For small ones say “slightly”.", "dramatic"),
  w("speaking", "nostalgic", "adjective", "no-STAL-jik", "happy and a little sad about the past", "That song makes me nostalgic for my school days.", "feel nostalgic, nostalgic for", "Great for childhood questions.", "nostalgi"),
  w("essays", "adequate", "adjective", "AD-i-kwut", "enough for what’s needed", "Many schools do not have adequate funding.", "adequate funding, adequate time", "The opposite is “inadequate”.", "adequate"),
  w("charts", "surpass", "verb", "sur-PAS", "to become more than something else", "In 2015, tablets surpassed laptops in total sales.", "surpass expectations, surpass the figure for", "Perfect for the moment when two lines cross.", "surpass"),
  w("speaking", "spontaneous", "adjective", "spon-TAY-nee-us", "done suddenly, without a plan", "We took a spontaneous trip to the mountains.", "a spontaneous decision, a spontaneous trip", "The opposite is “planned”.", "spontane"),
  w("essays", "outweigh", "verb", "owt-WAY", "to be more important than something else", "The benefits of online learning outweigh its drawbacks.", "outweigh the disadvantages", "Made for the question “Do the advantages outweigh the disadvantages?”", "outweigh"),
  w("charts", "the vast majority", "phrase", "thuh vast muh-JOR-i-tee", "almost all of a group", "The vast majority of homes had internet access by 2020.", "the vast majority of people", "Use it for about 80% or more.", "vast majority"),
  w("speaking", "open-minded", "adjective", "OH-pun MYN-did", "ready to listen to new ideas", "My best friend is open-minded, so I can tell her anything.", "an open-minded person, stay open-minded", "Good for describing people in Part 2.", "open-minded", "open minded"),
  w("essays", "implement", "verb", "IM-pluh-ment", "to start using a plan or a rule", "The city implemented a ban on plastic bags.", "implement a policy, implement changes", "Good for solutions: “This could be implemented by…”", "implement"),
  w("charts", "roughly", "adverb", "RUF-lee", "about, not exactly", "Roughly a third of the budget went to transport.", "roughly a third, roughly the same", "A short change from “approximately”.", "roughly"),
  w("speaking", "bring back memories", "phrase", "bring bak MEM-er-eez", "to make you remember something", "The smell of fresh bread brings back memories of my grandmother.", "bring back memories of", "Past: “brought back memories”.", "bring back", "brings back", "brought back", "bringing back"),
  w("essays", "vital", "adjective", "VY-tul", "very, very important", "Sleep is vital for memory and learning.", "vital for, play a vital role in", "“Play a vital role in” is worth learning as one piece.", "vital"),
  w("charts", "twofold", "adjective and adverb", "TOO-fohld", "two times as much", "There was a twofold increase in the number of cyclists.", "a twofold increase, increase twofold", "Threefold and tenfold work the same way.", "twofold", "threefold", "fourfold", "fivefold", "tenfold"),
  w("speaking", "a blessing in disguise", "phrase", "uh BLES-ing in dis-GYZ", "something that looks bad but turns out good", "Missing that bus was a blessing in disguise, because I met an old friend.", "it turned out to be a blessing in disguise", "One idiom is plenty for a whole test.", "blessing in disguise", "blessings in disguise"),
  w("essays", "enhance", "verb", "in-HANS", "to make something better", "Good lighting can enhance the quality of a photo.", "enhance the quality of, enhance skills", "More exact than “make better”.", "enhanc"),
  w("charts", "in contrast", "linking phrase", "in KON-trast", "but the other one is different", "City A grew quickly. In contrast, City B lost 2,000 people.", "In contrast, … / in contrast to", "It starts a new sentence, with a comma after it.", "in contrast", "by contrast"),
  w("speaking", "down-to-earth", "adjective", "down too URTH", "simple, friendly and not showing off", "She’s famous, but really down-to-earth.", "a down-to-earth person", "Great for “Describe a person you admire”.", "down-to-earth", "down to earth"),
  w("essays", "to some extent", "phrase", "too sum ik-STENT", "partly, but not completely", "I agree with this idea to some extent.", "agree to some extent, to a large extent", "Use it when you partly agree. Then say which part.", "extent"),
  w("charts", "marginal", "adjective", "MAR-ji-nul", "very small", "There was only a marginal difference between the two groups.", "a marginal increase, a marginal difference", "The adverb is “marginally”: rose marginally.", "marginal"),
  w("speaking", "it depends on", "phrase", "it di-PENDZ on", "the answer changes with something else", "It depends on my mood, but I usually choose tea.", "it depends on the weather, it depends on whether", "It also gives you a second to think in Part 3.", "depend"),
  w("essays", "alleviate", "verb", "uh-LEE-vee-ayt", "to make a problem or pain less bad", "New bus lines would alleviate traffic in the center.", "alleviate poverty, alleviate stress", "It makes a problem smaller. It doesn’t end it.", "alleviat"),
  w("charts", "level off", "phrase", "LEV-ul awf", "to stop going up or down and stay flat", "After a sharp rise, prices leveled off in 2016.", "level off at, begin to level off", "British spelling is “levelled off”. Both are fine, but don’t mix them.", "level off", "levels off", "leveled off", "levelled off", "leveling off", "levelling off"),
  w("speaking", "worthwhile", "adjective", "wurth-WYL", "good enough to be worth your time or money", "It was a long trip, but it was worthwhile.", "a worthwhile experience, find it worthwhile", "Say it at the end of a story to sum it up.", "worthwhile"),
];
const BY_ID = new Map(WORDS.map((x) => [x.id, x]));
export const wordOf = (id: string) => BY_ID.get(id)!;

export interface Mine {
  id: string;
  day: string; // when you wrote the sentence
  text: string;
  step: number; // how many times in a row you knew it
  due: string; // when it comes back, "" once you really know it
}
export interface WordSave {
  v: 1;
  list: Mine[];
}
const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x);
export function readWords(x: unknown): WordSave {
  const list = (x as Partial<WordSave> | null)?.list;
  const seen = new Set<string>();
  return {
    v: 1,
    list: (Array.isArray(list) ? list : [])
      .filter((m) => m && BY_ID.has(m.id) && isDay(m.day) && typeof m.text === "string" && !seen.has(m.id) && seen.add(m.id))
      .map((m) => ({ id: m.id, day: m.day, text: m.text.slice(0, LONGEST), step: Number.isInteger(m.step) && m.step >= 0 ? m.step : 0, due: isDay(m.due) ? m.due : "" })),
  };
}

// Days until a word is back, longer every time you know it.
const GAPS = [1, 2, 4, 8, 16, 32];
const later = (day: string, days: number) => new Date(Date.parse(day) + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

export const nextWord = (s: WordSave) => WORDS.find((x) => !s.list.some((m) => m.id === x.id)) ?? null;
export const dueWords = (s: WordSave, day: string) => s.list.filter((m) => m.due && m.due <= day).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));

export const write = (id: string, text: string, day: string) => (s: WordSave): WordSave => ({
  ...s,
  list: s.list.some((m) => m.id === id) ? s.list.map((m) => (m.id === id ? { ...m, text } : m)) : [...s.list, { id, day, text, step: 0, due: later(day, GAPS[0]) }],
});
export const forget = (id: string) => (s: WordSave): WordSave => ({ ...s, list: s.list.filter((m) => m.id !== id) });
// Only counts while it's due, so the same answer from two devices counts once.
export const answer = (id: string, knew: boolean, day: string) => (s: WordSave): WordSave => ({
  ...s,
  list: s.list.map((m) => {
    if (m.id !== id || !m.due || m.due > day) return m;
    const step = knew ? m.step + 1 : 0;
    return { ...m, step, due: step < GAPS.length ? later(day, GAPS[step]) : "" };
  }),
});

const plain = (text: string) => text.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ");
// Not the hyphen: escaping it is an error with the "u" flag.
const escaped = (stem: string) => stem.replace(/[/\\^$*+?.()|[\]{}]/g, "\\$&");
const finder = (x: Word) => new RegExp(`(^|[^\\p{L}])(${x.stems.map(escaped).join("|")})\\p{L}*`, "giu");
export const hasWord = (x: Word, text: string) => finder(x).test(plain(text));
// What's before the word, the word itself, and what's after it.
export function around(x: Word, text: string): [string, string, string] {
  const m = finder(x).exec(text);
  if (!m) return [text, "", ""];
  const from = m.index + m[1].length;
  return [text.slice(0, from), text.slice(from, m.index + m[0].length), text.slice(m.index + m[0].length)];
}
export const gapped = (x: Word, text: string) => text.replace(finder(x), "$1____");
