// The squad talk show: Speaking Part 3, with the six of them as the hosts. The
// subjects are ones that people reported from tests in autumn 2026, but the questions
// are written for this page, not taken from anywhere. Your own questions are only in
// your save. No database in here, the browser uses it too.
export const SHOW = "talkshow"; // its row in FunSave
export const TALK = 60; // seconds for a good answer
export const PUSH = 25; // and for the question after it
export const LONGEST = 300;
export const MOST = 60; // your own questions
const OWN_IN_A_SHOW = 2;

export interface Episode {
  id: string;
  name: string;
  qs: [number, string, string][]; // who asks, what, and what they say to any answer
  bun: string; // the bonus question
}
const ep = (id: string, name: string, bun: string, ...qs: Episode["qs"]): Episode => ({ id, name, bun, qs });
// One a day in this order, so none comes back for 26 days.
export const EPISODES: Episode[] = [
  ep("fame", "Being famous", "Why don’t people respect carrots?", [2, "What are the good and bad sides of being famous?", "And which side is stronger, the good or the bad?"], [4, "Why do some people stay famous for decades, while others are forgotten in a year?", "Can you think of an example of each?"], [3, "Should famous people behave well because children copy them?", "Is it fair to expect that from a twenty-year-old singer?"], [0, "Do famous people have the same right to privacy as everyone else?", "What about politicians? Should it be the same for them?"]),
  ep("friends", "Friends and strangers", "If a stranger gives me a carrot, are we friends now?", [2, "Why do some people find it so easy to talk to strangers?", "Can a shy person learn to do that?"], [4, "Do people make friends differently now compared with thirty years ago?", "Are friendships today as strong as they were then?"], [3, "What can parents do to help a shy child make friends?", "What if the child is happy alone?"], [0, "Some people say you only need one or two close friends. Do you agree?", "What can a big group give you that two friends can’t?"]),
  ep("happiness", "Happiness", "Can a person be sad while holding a snack?", [3, "What makes children happy, and is it different for adults?", "Do adults forget how to enjoy small things?"], [4, "How much does money change the way people feel about their lives?", "Is there a point where more money stops helping?"], [1, "Do you think people in the future will be happier than we are today?", "What could prove you wrong?"], [0, "Some people think happiness is a choice. What’s your view?", "What would you say to someone who’s going through a hard time?"]),
  ep("older", "Older people", "At what age is a carrot too old?", [3, "How could cities be made easier for older people to live in?", "Who should pay for that?"], [4, "What problems can a country have when its population gets older?", "How could a country prepare for that?"], [2, "Are older people respected as much now as they were in the past?", "Can you give an example from your own life?"], [0, "Some people say older workers should retire early to give jobs to the young. Do you agree?", "Who should decide when a person stops working?"]),
  ep("minds", "Changing your mind", "I wanted soup. Now I want rice. Am I a new person?", [4, "Is it better to decide quickly or to think for a long time?", "How long should someone think before choosing a job?"], [2, "Why do some people find it hard to admit that they were wrong?", "Is it harder at work or at home?"], [3, "Which decisions should parents let teenagers make by themselves?", "And what if the teenager chooses badly?"], [0, "Is a leader who often changes their mind a weak leader?", "When should a leader refuse to change their mind?"]),
  ep("social", "Social media", "If I eat a salad and don’t post it, did I eat it?", [2, "Why do so many people want to be popular online?", "Is there anything good about wanting that?"], [4, "How has social media changed the way companies sell things?", "Does that kind of selling work on you?"], [3, "At what age should children be allowed to use social media?", "How would you check that in real life?"], [0, "Some people believe social media makes us less honest. What do you think?", "Are people more honest face to face?"]),
  ep("neighbours", "Neighbours", "My neighbour has a garden. Is it also my garden?", [4, "What are the benefits of knowing the people who live near you?", "Are there any disadvantages?"], [1, "What could bring people in big apartment buildings closer together?", "Would you join in yourself?"], [3, "How can children learn to help other people?", "Is that the job of the school or the family?"], [0, "Do most people help others only when they get something back?", "Is it wrong to expect something back?"]),
  ep("rules", "Rules", "Who decided that dessert comes last?", [4, "Why do people sometimes break rules that they agree with?", "Does punishment stop them?"], [3, "Should parents explain their rules, or just expect children to follow them?", "Does that work with a three-year-old?"], [1, "Which rules from today will seem strange to people in the future?", "Then why do we still have them?"], [0, "Are strict rules the best way to make a school better?", "What happens when the rules are too strict?"]),
  ep("organised", "Being organised", "I keep a carrot in every pocket. Is that a system?", [4, "What are the advantages of planning every day in detail?", "And what do you lose when you plan everything?"], [1, "Have phones made us better or worse at remembering things?", "What should we still remember without a phone?"], [3, "Should schools teach children how to manage their time?", "What happens to children who never learn it?"], [0, "Can a person be too organised?", "What’s it like to live with someone who plans everything?"]),
  ep("shopping", "Shopping", "Why is there no shop that sells only carrots?", [2, "Why do people buy expensive brands when cheaper things work just as well?", "Is that always a bad decision?"], [4, "What effect do sales and discounts have on the way people shop?", "Are discounts always fair to customers?"], [3, "How can parents teach children to spend money carefully?", "At what age would you start?"], [1, "Will there still be shops in fifty years, or will everything be online?", "What would people miss if all the shops closed?"]),
  ep("success", "Success", "I ate the whole cake. Is that success?", [2, "What do people in your country see as signs of success?", "Is that what success means to you too?"], [4, "Which matters more for success, education or experience?", "Is that true for every job?"], [3, "How should parents react when their child fails at something?", "Is it good for children to fail sometimes?"], [0, "Can someone be successful and unhappy at the same time?", "So which would you choose, success or happiness?"]),
  ep("polite", "Being polite", "Do I have to say thank you to the fridge?", [4, "Are people less polite online than they are face to face? Why?", "What could websites do about rude people?"], [2, "How can you show respect to someone without using words?", "Is that the same in every country?"], [3, "Who should teach children good manners, parents or teachers?", "What if the parents are rude themselves?"], [0, "Is it ever better to be honest than to be polite?", "Can you be both at the same time?"]),
  ep("stress", "Health and stress", "Is running healthy if I’m running to the kitchen?", [4, "What are the main causes of stress for people in your country?", "Is it getting better or worse?"], [1, "Do you think technology is making people healthier?", "Is it the same for people with less money?"], [3, "What can schools do to help students who feel under pressure?", "Isn’t a little pressure useful?"], [0, "Is people’s health their own responsibility or the government’s?", "What about people who smoke? Who should pay for their treatment?"]),
  ep("school", "School and skills", "Why is there no exam for naps?", [3, "What should children learn at school that they can’t learn at home?", "What about children who study at home?"], [4, "Are exams a fair way to measure what a student knows?", "What could we use instead of exams?"], [1, "What will a normal classroom look like in twenty years?", "Will there still be a teacher in it?"], [0, "Some people think everyone should go to university. Do you agree?", "What happens to a country when almost everyone has a degree?"]),
  ep("clothes", "Clothes", "Why don’t all hats have ear holes?", [2, "How much can you really tell about someone from their clothes?", "Have you ever been wrong about someone because of their clothes?"], [4, "How does cheap fashion affect the environment?", "Is it fair to blame the people who buy it?"], [3, "Do school uniforms make life easier for families?", "And how do the children feel about them?"], [1, "How might the way people dress change in the future?", "Will people care more about comfort or about looks?"]),
  ep("nature", "Nature and parks", "Does grass know that it’s food?", [4, "How does it affect people when their city has very little nature?", "Would planting a few trees really help?"], [3, "Why is it good for children to spend time outdoors?", "What if it’s minus thirty outside?"], [1, "What could young people do to protect nature where they live?", "Do small actions like that really matter?"], [0, "If a city needs more homes, is it acceptable to build them where a park is now?", "How should a city make a decision like that?"]),
  ep("travel", "Travel", "Do suitcases go on holiday, or are they at work?", [4, "How does tourism change life in a small town?", "Is it worth it for the people who live there?"], [2, "Do people travel to see the world, or to show others that they’ve seen it?", "Is there anything wrong with showing off a little?"], [1, "Will people travel more or less in the future?", "What could change that?"], [0, "Some people say you learn more from travelling than from books. Do you agree?", "Can someone travel a lot and still learn nothing?"]),
  ep("food", "Food and cooking", "Is cereal a soup? Be honest.", [3, "Why do many families eat together less often now?", "Is that a real problem, or just a change?"], [4, "Why is healthy food often more expensive than fast food?", "Should the government do something about it?"], [1, "How might our food be different in thirty years?", "Would you eat that yourself?"], [0, "Should schools teach every student to cook?", "Which is more useful in life, cooking or maths?"]),
  ep("money", "Money", "How much is one carrot in euros?", [4, "Why do some people save money easily, while others find it difficult?", "Can anyone learn to save, or is it part of your personality?"], [3, "When should children start to look after their own money?", "What if they spend it all on the first day?"], [1, "Will people still use cash in the future?", "Who would have a problem if cash disappeared?"], [0, "Is it a good idea to lend money to a friend?", "Is it different with someone in your family?"]),
  ep("traditions", "Traditions", "I eat soup every Tuesday. Is that culture?", [3, "How do families pass traditions on to their children?", "Does that still work with children who are always online?"], [4, "Why do some traditions survive while others disappear?", "Is it sad when a tradition disappears, or just normal?"], [2, "Can new traditions be as meaningful as old ones?", "Can you give an example of a new one?"], [0, "Should a country try to keep a tradition that young people don’t care about?", "Who should decide that?"]),
  ep("news", "The news", "Why is there never any good carrot news?", [4, "How has the way people get their news changed?", "Is the new way better?"], [1, "Do young people care about what happens in other countries?", "Should they care more?"], [3, "Should parents talk to their children about serious news?", "What if the children have already seen it online?"], [0, "Do you think the news shows too many bad things?", "Would people watch a channel with only good news?"]),
  ep("music", "Music and art", "Is chewing a kind of drums?", [4, "Why do people in every culture make music?", "Could a society live without music?"], [2, "What makes a song stay popular for many years?", "Will people still know today’s hits in fifty years?"], [3, "What do children gain from learning an instrument?", "What if the child hates the lessons?"], [0, "Should governments pay for art when hospitals also need money?", "Who else could pay for it?"]),
  ep("waste", "Rubbish and recycling", "If food falls into my mouth, is that recycling?", [4, "Why do some people recycle, while others never do?", "Would a fine change their behaviour?"], [3, "How can children learn to waste less?", "Do children learn more from words, or from what adults do?"], [1, "Which everyday things might we stop using because of the environment?", "Would it be hard for you to give those things up?"], [0, "Who is more responsible for waste, companies or their customers?", "And what could each of them do better?"]),
  ep("weather", "Weather and climate", "Is snow just ice cream that gave up?", [4, "How does the weather affect the way people live in your country?", "What would change if the winters became much warmer?"], [2, "Can the weather change someone’s mood for a whole day?", "Is that a real effect, or just an excuse?"], [1, "What should people do about climate change in the next ten years?", "What’s stopping us from doing that now?"], [0, "Can one person really make a difference to the climate?", "So who should act first?"]),
  ep("apps", "Apps and websites", "Websites keep asking if I want cookies. Where are they?", [4, "Have apps made daily life simpler or more complicated?", "Could you live without them for a week?"], [1, "What kind of app doesn’t exist yet, but should?", "Why has nobody made it yet?"], [3, "How can older people be helped to use new apps?", "What if they don’t want to use them?"], [0, "Should people pay for websites, or should everything online be free?", "If a website is free, what do we really pay with?"]),
  ep("time", "Time", "What time is it in lunch?", [4, "Why do so many people feel busy all the time?", "Are they really busy, or do they just feel busy?"], [3, "Do children today have too many activities after school?", "Who usually wants those activities, the child or the parents?"], [2, "What does it say about a person if they’re always late?", "Is it the same in every culture?"], [0, "Is doing nothing a waste of time?", "When did you last do nothing at all?"]),
];
export const episodeOf = (id: string) => EPISODES.find((e) => e.id === id);

// What they say before a question. {5} is the name of number 5.
const BEFORE: string[][] = [
  ["ok. serious question.", "i’ll be the difficult one today.", "no wrong answers. some are just better.", "i don’t blink. go.", "let’s disagree a little."],
  ["MY TURN MY TURN MY TURN!!!", "THE FUTURE!!! LET’S GO!!!", "I PRACTISED THIS QUESTION IN THE SHOWER!!!", "OKAY THIS ONE IS SO GOOD!!!"],
  ["Good evening to me. And to you.", "I wrote this one myself. In a mirror.", "Is this about me? A little.", "Look into the camera. No, that’s mine."],
  ["take your time, sweetie", "I brought you water. ready?", "you’re doing so well already", "this one is close to my heart"],
  ["i want one reason and one example. minimum", "i have a form for your answer", "question from the spreadsheet", "please be specific. i’m counting"],
  ["BONUS ROUND. this one is the important one"],
];
// "But why?" What they say to your answer. They can't hear it, so nothing here judges it.
const PUSHES: string[][] = [
  ["mm. go on.", "not so fast.", "ok, but."],
  ["WAIT WAIT WAIT!!!", "BUT!!!", "ONE MORE THING!!!"],
  ["Hold on. The camera loves a follow-up.", "Interesting. Almost as interesting as me. But tell me.", "Don’t leave yet."],
  ["one more tiny thing, sweetie", "i’m curious now", "stay with me, sweetie"],
  ["the form has one more box", "follow-up. it’s in the plan", "noted. next line"],
];
// For your own questions, because nobody knows what those are about.
const ANY = ["Why do you think so?", "Can you give an example?", "What would someone who disagrees say?"];
export const pushOf = (by: number, day: string, n: number) => PUSHES[by][(dayNumber(day) + n) % PUSHES[by].length];
export const dayNumber = (day: string) => Math.round(Date.parse(day) / (24 * 60 * 60 * 1000));
const START = dayNumber("2026-12-27");
export const placeOf = (day: string) => (((dayNumber(day) - START) % EPISODES.length) + EPISODES.length) % EPISODES.length;
export const beforeOf = (by: number, day: string, n: number) => BEFORE[by][(dayNumber(day) + n) % BEFORE[by].length];

/* ---------- What's saved ---------- */
export interface OwnQuestion {
  id: string;
  text: string;
  asked: string; // the day, or ""
}
export interface ShowSave {
  v: 2;
  push: boolean; // do they ask more after your answer?
  done: { day: string; id: string; secs: number }[];
  mine: OwnQuestion[];
}
const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x);
export function readShow(x: unknown): ShowSave {
  const s = (x ?? {}) as Partial<ShowSave>;
  const seen = new Set<string>();
  return {
    v: 2,
    push: s.push !== false,
    done: (Array.isArray(s.done) ? s.done : []).filter((d) => d && isDay(d.day) && episodeOf(d.id)).map((d) => ({ day: d.day, id: d.id, secs: Number.isFinite(d.secs) && d.secs > 0 ? Math.round(d.secs) : 0 })),
    mine: (Array.isArray(s.mine) ? s.mine : [])
      .filter((q) => q && typeof q.id === "string" && typeof q.text === "string" && q.text.trim() && !seen.has(q.id) && seen.add(q.id))
      .slice(0, MOST)
      .map((q) => ({ id: q.id, text: q.text.slice(0, LONGEST), asked: isDay(q.asked) ? q.asked : "" })),
  };
}
// Another episode after today's: one that's not done and wouldn't come soon anyway.
export function moreShow(s: ShowSave, day: string): Episode {
  const at = placeOf(day);
  const order = EPISODES.map((_, i) => EPISODES[(at - 1 - i + EPISODES.length * 2) % EPISODES.length]);
  return order.find((e) => !s.done.some((d) => d.id === e.id)) ?? order[0];
}
export const todaysShow = (s: ShowSave, day: string) => (s.done.some((d) => d.day === day && d.id === EPISODES[placeOf(day)].id) ? moreShow(s, day) : EPISODES[placeOf(day)]);

export interface Ask {
  by: number;
  text: string;
  push?: string; // the question after your answer
  own?: string; // the id of your own question
  bonus?: boolean;
}
// Yours come second and third, so the show can start with something easy to talk about.
export function script(e: Episode, s: ShowSave): Ask[] {
  const [first, ...rest] = e.qs.map(([by, text, push]): Ask => ({ by, text, push }));
  const own = s.mine.filter((q) => !q.asked).slice(0, OWN_IN_A_SHOW).map((q, i): Ask => ({ by: i ? 3 : 1, text: q.text, own: q.id, push: ANY[(q.id.length + q.text.length) % ANY.length] }));
  return [first, ...own, ...rest, { by: 5, text: e.bun, bonus: true }];
}
export const showDone = (id: string, secs: number, day: string, own: string[]) => (s: ShowSave): ShowSave => ({
  ...s,
  done: s.done.some((d) => d.day === day && d.id === id) ? s.done.map((d) => (d.day === day && d.id === id ? { ...d, secs: Math.max(d.secs, secs) } : d)) : [...s.done, { day, id, secs }],
  mine: s.mine.map((q) => (own.includes(q.id) ? { ...q, asked: day } : q)),
});
// Pasted questions, one in a line. Numbers and dots in front of them go away.
export const split = (text: string): string[] =>
  text
    .split(/\n+/)
    .map((l) => l.replace(/^\s*(?:[-*•–]|\(?\d{1,2}[.)])\s*/, "").replace(/\s+/g, " ").trim().slice(0, LONGEST))
    .filter((l) => l.length > 3);
export const addOwn = (list: { id: string; text: string }[]) => (s: ShowSave): ShowSave => {
  const same = (t: string) => t.toLowerCase().replace(/\W/g, "");
  const have = new Set(s.mine.map((q) => same(q.text)));
  return { ...s, mine: [...s.mine, ...list.filter((q) => !s.mine.some((m) => m.id === q.id) && !have.has(same(q.text)) && have.add(same(q.text))).map((q) => ({ ...q, asked: "" }))].slice(0, MOST) };
};
export const setPush = (push: boolean) => (s: ShowSave): ShowSave => ({ ...s, push });
export const dropOwn = (id: string) => (s: ShowSave): ShowSave => ({ ...s, mine: s.mine.filter((q) => q.id !== id) });
