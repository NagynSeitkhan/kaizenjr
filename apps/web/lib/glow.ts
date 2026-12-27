// The sentence glow-up: a boring sentence a day, yours, and a stronger one with the
// reasons. No database in here, the browser uses it too.
export const GLOW = "glow"; // its row in FunSave
export const LONGEST = 400;

export interface Glow {
  id: string;
  topic: string;
  plain: string;
  ask: string; // what to think about before, and to check after
  better: string;
  why: [string, string][]; // a piece of the better one, and why it works
  other: string; // another good way, because there's never only one
}
export const GLOWS: Glow[] = [
  {
    id: "technology", topic: "Technology", plain: "Many people think technology is good.",
    ask: "What does it make better, and for whom?",
    better: "Many people believe that technology has made everyday life easier, particularly for those who live far from their families.",
    why: [["has made everyday life easier", "It says what the good thing is. “Good” alone could mean anything."], ["particularly for those who", "It points at one group, so the idea sounds thought through."]],
    other: "Technology is widely seen as beneficial, mainly because it saves people time.",
  },
  {
    id: "cars", topic: "Cities", plain: "Cars are bad for the city.",
    ask: "Which problems exactly? Can you name two?",
    better: "The growing number of cars in cities causes both air pollution and long delays for commuters.",
    why: [["The growing number of cars", "The problem isn’t one car, it’s how many there are. “The number” goes with “causes”, not “cause”."], ["both air pollution and long delays", "Two exact problems instead of “bad”."]],
    other: "Heavy traffic lowers the quality of life in cities, as residents breathe polluted air and lose hours in traffic jams.",
  },
  {
    id: "chart-rise", topic: "Charts", plain: "The number of visitors went up a lot from 2010 to 2020.",
    ask: "How fast did it go up, and from what to what?",
    better: "The number of visitors rose sharply between 2010 and 2020, from 2 million to 5 million.",
    why: [["rose sharply", "A verb and an adverb do the job of “went up a lot”."], ["from 2 million to 5 million", "In Task 1 a change needs its numbers. Take them from the chart."]],
    other: "Visitor numbers more than doubled over the decade, reaching 5 million in 2020.",
  },
  {
    id: "salary", topic: "Work", plain: "Money is not everything in a job.",
    ask: "What else matters? Can you admit that money matters too?",
    better: "Although a good salary matters, many employees value flexible hours and supportive colleagues just as highly.",
    why: [["Although a good salary matters", "You agree with the other side first, and then your point sounds fair."], ["flexible hours and supportive colleagues", "Real examples instead of “not everything”."]],
    other: "A high salary alone rarely keeps people in a job they dislike.",
  },
  {
    id: "social-media", topic: "Technology", plain: "Social media is bad for young people.",
    ask: "Bad for what? Their sleep, their mood, their studies?",
    better: "Spending several hours a day on social media can harm teenagers’ sleep and concentration.",
    why: [["Spending several hours a day", "An -ing form can start the sentence. It also says that the problem is the amount."], ["can harm", "“Can” is careful. It’s true for many teenagers, not for every single one."]],
    other: "Social media may make young people feel less confident, because they constantly compare themselves with others.",
  },
  {
    id: "university", topic: "Education", plain: "University should be free.",
    ask: "What would that change, and for which students?",
    better: "University education should be free of charge so that talented students are not held back by their family’s income.",
    why: [["so that", "It gives the goal of your idea in the same sentence."], ["held back by", "To be held back by something means it stops you from moving forward."]],
    other: "Making university free would give students from low-income families the same opportunities as their wealthier peers.",
  },
  {
    id: "chart-order", topic: "Charts", plain: "Coffee is the most popular drink and tea is second.",
    ask: "Where are the numbers? Is the chart about the past?",
    better: "Coffee was the most popular drink at 45%, followed by tea at 30%.",
    why: [["followed by", "The easiest way to say what comes second, without a new sentence."], ["at 45%", "“At” puts a number next to its thing in one word."]],
    other: "The largest share of people, 45%, preferred coffee, compared with 30% who chose tea.",
  },
  {
    id: "fast-food", topic: "Health", plain: "People eat a lot of fast food and it is a problem.",
    ask: "What does the problem lead to?",
    better: "The popularity of fast food has contributed to rising rates of obesity, especially among young people.",
    why: [["The popularity of fast food", "“People eat a lot of” becomes one short noun phrase, so there’s space for the result."], ["has contributed to", "It’s one of the reasons, not the only one. That’s more honest than “has caused”."]],
    other: "Because fast food is cheap and convenient, many people eat it regularly, which can lead to serious health problems.",
  },
  {
    id: "tourism", topic: "Travel", plain: "Tourism is good and bad for a country.",
    ask: "One good thing and one bad thing, in one sentence?",
    better: "While tourism creates jobs for local people, it can also damage the natural places that visitors come to see.",
    why: [["While tourism creates jobs", "“While” holds both sides in one sentence. Perfect for advantages and disadvantages."], ["the natural places that visitors come to see", "It shows the sad part: tourists hurt the same thing they came for."]],
    other: "The economic benefits of tourism are clear, but they often come at a cost to the environment.",
  },
  {
    id: "sport", topic: "Government", plain: "The government should give money for sport.",
    ask: "Money for what exactly, and what does everyone get from it?",
    better: "Governments should invest in public sports facilities, since regular exercise can reduce the pressure on hospitals.",
    why: [["invest in public sports facilities", "“Invest in” means the money brings something back. It also says what is built."], ["since regular exercise can", "“Since” is another “because”, so you don’t use the same word all the time."]],
    other: "If more public money were spent on sports facilities, people on all incomes would be able to stay active.",
  },
  {
    id: "transport", topic: "Cities", plain: "Public transport should be cheap.",
    ask: "What would people do then?",
    better: "If public transport were cheaper and more reliable, more people would be willing to leave their cars at home.",
    why: [["If public transport were cheaper", "“If it were…, people would…” is a natural way to suggest something. “Were” is right here, even with one thing."], ["be willing to", "Ready to do it if the conditions are right. Not the same as “want to”: they may not love the bus, but they’d agree to take it."]],
    other: "Lowering the price of public transport would encourage commuters to drive less.",
  },
  {
    id: "chart-stable", topic: "Charts", plain: "The prices were the same all the time.",
    ask: "What was the price, and for how long?",
    better: "Prices remained stable at around $20 throughout the period.",
    why: [["remained stable", "The usual words for a line that stays flat."], ["throughout the period", "“From the start to the end”, in three words."]],
    other: "There was almost no change in prices, which stayed close to $20 for the whole period.",
  },
  {
    id: "study", topic: "Education", plain: "Children should study hard.",
    ask: "Why? What gets easier later?",
    better: "Children should be encouraged to develop good study habits early, as this makes later education far less stressful.",
    why: [["should be encouraged to", "Softer than “should” alone, and it means the adults have something to do too."], ["as this makes", "“As” gives the reason, and “this” points back to the whole first part."]],
    other: "If children learn to study seriously at an early age, they are more likely to cope with the demands of university.",
  },
  {
    id: "remote", topic: "Work", plain: "Working from home is good and bad.",
    ask: "What do people gain, and what do they lose?",
    better: "Working from home saves commuting time, but it can leave employees feeling isolated from their colleagues.",
    why: [["saves commuting time", "One exact good side. Commuting is the trip to work and back."], ["leave employees feeling isolated", "“Leave someone feeling…” shows a result for a person in a short way."]],
    other: "The main advantage of working from home is flexibility; the main drawback is that work and private life become harder to separate.",
  },
  {
    id: "robots", topic: "Technology", plain: "Robots will take our jobs.",
    ask: "All jobs? Are you sure, or is it likely?",
    better: "Automation is likely to replace many routine jobs, but it may also create new ones.",
    why: [["is likely to", "Nobody knows the future, so this is safer than “will”."], ["many routine jobs", "Not all of them, and it says which kind."]],
    other: "As machines take over routine tasks, workers will need to learn new skills to stay employed.",
  },
  {
    id: "ageing", topic: "Society", plain: "There are more old people now.",
    ask: "Why is that, and where?",
    better: "As people are living longer, the proportion of older people in many countries is rising steadily.",
    why: [["As people are living longer", "The reason comes first and leads to the main point."], ["the proportion of older people", "It’s about their part of everyone, not only the number. “Older people” is also kinder than “old people”."]],
    other: "Many countries now have an ageing population, which puts pressure on their healthcare systems.",
  },
  {
    id: "chart-swap", topic: "Charts", plain: "In the beginning men were more than women but then women were more.",
    ask: "When did it change? Is there one verb for “be more than”?",
    better: "At first, men outnumbered women, but by 2015 the situation had reversed.",
    why: [["outnumbered", "One verb for “there were more of them than”."], ["by 2015 the situation had reversed", "“By 2015” with “had” means it had already changed, in 2015 or some time before it."]],
    other: "Men were in the majority at first, but women had overtaken them by 2015.",
  },
  {
    id: "english", topic: "Education", plain: "English is important.",
    ask: "What does it open for people?",
    better: "A good command of English gives graduates access to a much wider range of jobs.",
    why: [["A good command of English", "It means you can use the language well. A set phrase, so learn it whole."], ["gives graduates access to", "It shows why English is important, so you don’t have to say “important”."]],
    other: "English is worth learning, not only for work but also for communicating with people around the world.",
  },
  {
    id: "planet", topic: "Environment", plain: "Everyone must help the planet.",
    ask: "Who can do what? Is it only about ordinary people?",
    better: "Individuals can reduce their impact on the environment, but lasting change also depends on governments and large companies.",
    why: [["reduce their impact on the environment", "“Help the planet” becomes something people can really do."], ["lasting change also depends on", "It adds the second, bigger side. “Lasting” means it stays."]],
    other: "Protecting the environment is a shared responsibility, and even small changes in daily habits can make a difference.",
  },
  {
    id: "prison", topic: "Crime", plain: "Prison is not good for criminals.",
    ask: "What does prison not do? What happens after?",
    better: "Prison alone often fails to prevent people from reoffending, because it does little to prepare them for life after release.",
    why: [["alone often fails to prevent people from", "“Alone” and “often” make a strong idea careful. And it’s “prevent someone from doing”, not “to do”."], ["it does little to", "A calm, formal way to say that it almost doesn’t help."]],
    other: "Rather than simply punishing offenders, prisons should teach them skills that help them to find work.",
  },
  {
    id: "books", topic: "Free time", plain: "People don’t read books now.",
    ask: "Is that really true for everyone? What changed?",
    better: "Fewer people read for pleasure today, largely because phones compete for their free time.",
    why: [["Fewer people read for pleasure", "“People don’t read” isn’t true, because many still do. “Fewer” is much easier to defend."], ["largely because", "It means this is the main reason, not the only one."]],
    other: "Reading for pleasure has become less common, as many people now spend their evenings online.",
  },
  {
    id: "advertising", topic: "Shopping", plain: "Advertising makes people buy things.",
    ask: "Which things? Why is that a problem?",
    better: "Advertising often persuades people to buy products they do not actually need.",
    why: [["persuades people to buy", "“Persuade” is exactly what an advert does. “Make” sounds like they have no choice."], ["products they do not actually need", "The problem is right there, and you don’t need “which” or “that”."]],
    other: "By linking products with success and happiness, advertising encourages people to spend more than they can afford.",
  },
  {
    id: "museums", topic: "Culture", plain: "Museums should be free because everyone can go there.",
    ask: "Is that a reason or a goal? Who can’t go now?",
    better: "Museums should be free so that everyone, regardless of income, can enjoy them.",
    why: [["so that everyone", "It’s a goal, not a reason, so “so that” fits and “because” doesn’t."], ["regardless of income", "It means it doesn’t matter how much money they have."]],
    other: "Free entry would make museums accessible to families who cannot afford tickets.",
  },
  {
    id: "footballers", topic: "Work", plain: "Football players get too much money.",
    ask: "Compared with whom?",
    better: "It is hard to justify paying footballers far more than doctors or nurses.",
    why: [["It is hard to justify paying", "A strong opinion without “I think”. After “justify” the verb gets -ing."], ["far more than doctors or nurses", "“Too much” is only a feeling. A comparison makes it an argument."]],
    other: "Top footballers are paid enormous salaries, while people in more essential jobs often earn very little.",
  },
  {
    id: "family", topic: "Family", plain: "Parents should spend time with their children.",
    ask: "How often? What about parents who are busy?",
    better: "Parents should make time for their children every day, even if it is only a conversation over dinner.",
    why: [["make time for", "It means you find the time even when you’re busy."], ["even if it is only", "It answers “but parents are busy!” before anyone says it."]],
    other: "Children benefit from regular time with their parents, as it helps them to feel secure.",
  },
  {
    id: "news", topic: "Media", plain: "Fake news is a big problem.",
    ask: "What does it do to people?",
    better: "False information spreads quickly online, which makes it harder for people to know what to trust.",
    why: [["spreads quickly online", "It shows the problem happening."], ["which makes it harder for people to", "Here “which” means the whole first part. Great for adding a result, and don’t forget the comma."]],
    other: "Because anyone can publish news online, readers need to learn how to check whether a story is true.",
  },
  {
    id: "moving", topic: "Cities", plain: "Many people move to cities for a better life.",
    ask: "What is a “better life”? Who moves?",
    better: "Many young people move to large cities in search of better jobs and education.",
    why: [["in search of", "They’re looking for it. Shorter than “because they want to find”."], ["better jobs and education", "Now “a better life” means something."]],
    other: "One of the main reasons people leave rural areas is the lack of well-paid jobs there.",
  },
  {
    id: "zoos", topic: "Animals", plain: "Zoos are bad for animals.",
    ask: "What exactly is bad about them?",
    better: "Keeping wild animals in small enclosures can cause them considerable stress.",
    why: [["Keeping wild animals in small enclosures", "The real problem is the small space, and now it’s the subject of the sentence."], ["considerable stress", "A formal “a lot of” for things you can’t count, like stress or damage. For things you can count, say “a considerable number of”."]],
    other: "Even well-run zoos cannot give large animals the space they would have in the wild.",
  },
  {
    id: "online-shops", topic: "Shopping", plain: "Online shopping is more popular than before.",
    ask: "Since when, and why?",
    better: "Online shopping has grown rapidly in recent years, as it allows people to compare prices without leaving home.",
    why: [["has grown rapidly in recent years", "“In recent years” goes with “has grown”, because it’s still going on."], ["as it allows people to", "The reason comes right after, in the same sentence."]],
    other: "More and more people shop online, mainly because it is faster and often cheaper than going to a shop.",
  },
  {
    id: "homework", topic: "Education", plain: "Homework is useful for students.",
    ask: "Always? When is it useful?",
    better: "Homework is most useful when it is short and helps students to practise what they have learned in class.",
    why: [["is most useful when", "A condition makes a simple opinion look smart."], ["what they have learned in class", "It says what homework is for."]],
    other: "A reasonable amount of homework teaches students to manage their own time.",
  },
  {
    id: "traditions", topic: "Culture", plain: "Traditions are disappearing because of the modern life.",
    ask: "All of them? Who stops doing them? And is “the” right here?",
    better: "Some traditions are disappearing as younger generations adopt more modern lifestyles.",
    why: [["Some traditions", "Not all of them, so the idea is much easier to defend."], ["younger generations adopt", "Now we see who changes. By the way, it’s “modern life” without “the”."]],
    other: "Modern life leaves little time for traditional celebrations, so many of them are slowly being forgotten.",
  },
  {
    id: "success", topic: "Success", plain: "To be successful you need to work.",
    ask: "Is work the only thing?",
    better: "Success usually depends on hard work, although luck and family support also play a part.",
    why: [["usually depends on", "“Depend on”, never “depend from”. And “usually” leaves space for lucky people."], ["also play a part", "They are some of the reasons too. You can also say how big: “play a small part”, “play a major part”."]],
    other: "Talent helps, but few people succeed without years of hard work.",
  },
  {
    id: "art", topic: "Education", plain: "Some people think art is not important at school.",
    ask: "Why do they think that?",
    better: "Some people argue that art lessons take time away from subjects that are more useful for finding a job.",
    why: [["Some people argue that", "“Argue” means they have a reason. Good for an opinion that isn’t yours."], ["take time away from", "The reason itself: a school day has only so many hours."]],
    other: "When the school timetable is full, art is often seen as less essential than maths or science.",
  },
  {
    id: "things", topic: "Happiness", plain: "Happy people don’t need many things.",
    ask: "Is there a point where more things stop helping?",
    better: "Beyond a certain point, owning more things does not seem to make people any happier.",
    why: [["Beyond a certain point", "People do need some things, so this makes the idea more true."], ["does not seem to", "Careful, because nobody can measure it exactly."]],
    other: "Happiness tends to depend more on relationships than on possessions.",
  },
];

export interface Mine {
  id: string;
  day: string;
  text: string;
}
export interface GlowSave {
  v: 1;
  list: Mine[];
}
const BY_ID = new Map(GLOWS.map((g) => [g.id, g]));
export const glowOf = (id: string) => BY_ID.get(id)!;
export function readGlow(x: unknown): GlowSave {
  const list = (x as Partial<GlowSave> | null)?.list;
  const seen = new Set<string>();
  return {
    v: 1,
    list: (Array.isArray(list) ? list : [])
      .filter((m) => m && BY_ID.has(m.id) && typeof m.day === "string" && /^\d{4}-\d\d-\d\d$/.test(m.day) && typeof m.text === "string" && !seen.has(m.id) && seen.add(m.id))
      .map((m) => ({ id: m.id, day: m.day, text: m.text.slice(0, LONGEST) })),
  };
}
export const nextGlow = (s: GlowSave) => GLOWS.find((g) => !s.list.some((m) => m.id === g.id)) ?? null;
export const glowed = (id: string, text: string, day: string) => (s: GlowSave): GlowSave => ({
  v: 1,
  list: s.list.some((m) => m.id === id) ? s.list.map((m) => (m.id === id ? { ...m, text } : m)) : [...s.list, { id, day, text }],
});
// The better sentence in pieces, with the ones that "why" talks about marked.
export function pieces(g: Glow): { text: string; mark: number }[] {
  const out: { text: string; mark: number }[] = [];
  let at = 0;
  for (const { from, piece, n } of g.why.map(([piece], n) => ({ from: g.better.indexOf(piece), piece, n })).sort((a, b) => a.from - b.from)) {
    if (from < at) continue;
    out.push({ text: g.better.slice(at, from), mark: 0 }, { text: piece, mark: n + 1 });
    at = from + piece.length;
  }
  return [...out, { text: g.better.slice(at), mark: 0 }].filter((p) => p.text);
}
// Something to fix first, or null.
export function notYet(g: Glow, text: string): string | null {
  const plain = (s: string) => s.toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' ]/g, "").replace(/\s+/g, " ").trim();
  if (plain(text) === plain(g.plain)) return "That’s still the boring one. Change at least one thing!";
  if (plain(text).split(" ").length < 5) return "A little longer, so it’s a real sentence.";
  return null;
}
