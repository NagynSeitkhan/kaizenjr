import type { Job } from "@/lib/jobs";
import type { AwardFacts } from "@/lib/wrapped";

// The Squad Awards, a show on December 31. Some awards come from your real numbers and some
// are pure drama. The winners aren't saved, only your vote and whether you've seen it. No
// server code in here.
export const AWARDS = "awards"; // its row in FunSave
export const OPENS = 18; // on December 31
export const LAST_NOTE = "-01-03"; // until then the front page reminds you

export interface AwardsSave {
  v: 1;
  votes: Record<string, number>; // the year, and who (the number of a character)
  seen: string[]; // years
}
const isYear = (x: unknown): x is string => typeof x === "string" && /^20\d\d$/.test(x);
export function readAwards(x: unknown): AwardsSave {
  const s = (x && typeof x === "object" ? x : {}) as Partial<AwardsSave>;
  return {
    v: 1,
    votes: Object.fromEntries(Object.entries(s.votes && typeof s.votes === "object" ? s.votes : {}).filter(([y, n]) => isYear(y) && Number.isInteger(n) && n >= 0 && n <= 5)),
    seen: [...new Set((Array.isArray(s.seen) ? s.seen : []).filter(isYear))],
  };
}
export const vote = (year: string, n: number) => (s: AwardsSave): AwardsSave => ({ ...s, votes: { ...s.votes, [year]: n } });
export const sawIt = (year: string) => (s: AwardsSave): AwardsSave => (s.seen.includes(year) ? s : { ...s, seen: [...s.seen, year] });

// From December 25 it's about this year, before that still about the last one.
export const seasonOf = (day: string) => (day.slice(5) >= "12-25" || day < "2026-12-25" ? day.slice(0, 4) : String(Number(day.slice(0, 4)) - 1));
export const isOpen = (year: string, day: string, hour: number) => day > `${year}-12-31` || (day === `${year}-12-31` && hour >= OPENS);
export const isNews = (day: string) => day.slice(5) >= "12-25" || day.slice(4) <= LAST_NOTE;

export interface Award {
  id: string;
  name: string;
  host: number; // who presents it
  intro: string;
  nominees: string[];
  winner: string;
  why: string; // the real number, or something that isn't one
  takes: number; // who comes up on the stage
  speech: string;
  then?: { by: number; text: string }; // somebody can't keep quiet
}
const num = (n: number) => n.toLocaleString("en-US");
const date = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });
const JOBS: Record<Job, string> = { reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking", mistakes: "Mistake review", sleep: "Going to bed on time" };
const FANS = ["thank you. i practiced this face in the mirror. this is the happy one.", "YOU VOTED FOR ME???? ME????? I’M GOING TO CRY AND THEN I’M GOING TO RUN AROUND THE BUILDING!!!", "I knew it. I didn’t want to say it, but I knew it, and I did say it. Many times.", "oh, sweetie, thank you. I made everyone cookies, just in case nobody won.", "the numbers were on my side. you were too. thank you, that’s the better part.", "is this mine. can i eat it. thank you for the shiny carrot"];

// {2} is the name of number 2. An award nobody can win yet stays out.
export function ceremony(f: AwardFacts, voted: number | undefined, worker: (job: Job) => number): Award[] {
  const y = f.year;
  const work = y.jobs.filter(([j]) => j !== "sleep").slice(0, 3);
  const mission = work[0];
  const drama = (id: string, a: Omit<Award, "id">): Award => ({ id, ...a });
  const all: (Award | false | undefined)[] = [
    f.nights.length > 0 && {
      id: "bed", name: "Best Bedtime", host: 3, intro: "I’m so proud of all of these nights. Even the short ones.",
      nominees: f.nights.map((n) => date(n.day)), winner: date(f.nights[0].day), why: `In bed at ${f.nights[0].at}. The earliest one we have on record.`,
      takes: 0, speech: "thank you. this award means a lot to me. i would like to go back to bed now.",
    },
    drama("dramatic", {
      name: "Most Dramatic", host: 4, intro: "the jury needed four seconds. three of them were for finding the envelope",
      nominees: ["{2} at breakfast", "{2} when it rained", "{2}, right now"], winner: "{2}, right now", why: "She stood up before the envelope was open.",
      takes: 2, speech: "I didn’t prepare anything. (She unfolds four pages.) Chapter one. I was born.",
    }),
    f.walks.length > 0 && {
      id: "walk", name: "Longest Walk", host: 1, intro: "MY FAVORITE ONE!!! LEGS!!! EVERYBODY HAS THEM!!!",
      nominees: f.walks.map((w) => date(w.day)), winner: date(f.walks[0].day), why: `${num(f.walks[0].n)} steps in one day.`,
      takes: 4, speech: "we walked all of it too. twelve feet, zero taxis. I’d like to thank my left shoe. the right one knows what it did",
    },
    drama("snack", {
      name: "Snack of the Year", host: 5, intro: "i am the jury for this one. i am also hungry",
      nominees: ["A carrot", "A big carrot", "The carrot from yesterday"], winner: "A big carrot", why: "It was bigger.",
      takes: 5, speech: "it can’t be here tonight. i ate it. it was very brave",
      then: { by: 3, text: "Sweetie, that was the prop." },
    }),
    f.apps.length > 1 && {
      id: "app", name: "App of the Year", host: 2, intro: "I’m not judging. I’m presenting. I’m also judging.",
      nominees: f.apps.map((a) => a.name), winner: f.apps[0].name, why: `Opened ${f.apps[0].n === 1 ? "once" : `${num(f.apps[0].n)} times`} since we started counting.`,
      takes: 1, speech: `${f.apps[0].name.toUpperCase()} COULDN’T COME SO I’M TAKING THIS!!! IT SAYS THANK YOU AND “JUST FIVE MORE MINUTES”!!!`,
    },
    mission && {
      id: "work", name: "Hardest Worker", host: 0, intro: "someone did this again and again. i saw it.",
      nominees: work.map(([j]) => JOBS[j]), winner: JOBS[mission[0]], why: `Done ${mission[1] === 1 ? "once" : `${num(mission[1])} times`} this year.`,
      takes: worker(mission[0]), speech: "I carried this with my own two hands. Well, you did it. I held the clipboard.",
    },
    drama("visual", {
      name: "Best Visual", host: 0, intro: "this one was close. i was told to say that.",
      nominees: ["{2}", "{2}, from the left", "{5}"], winner: "{5}", why: "Nobody voted. He was already on the stage.",
      takes: 5, speech: "i look like this for free",
      then: { by: 2, text: "I demand a recount. And a mirror." },
    }),
    f.days.length > 0 && {
      id: "day", name: "Performance of the Year", host: 4, intro: "three days. one winner. I have charts for all of them",
      nominees: f.days.map((d) => date(d.day)), winner: date(f.days[0].day), why: `${f.days[0].count} ${f.days[0].count === 1 ? "thing" : "things"} done in one day.`,
      takes: 1, speech: "I WAS THERE!!! I SAW ALL OF IT!!! I LOST MY VOICE AND FOUND A LOUDER ONE!!!",
    },
    voted !== undefined && {
      id: "fans", name: "Fans’ Choice", host: 3, intro: "This one is yours. We only counted.",
      nominees: [0, 1, 2, 3, 4, 5].map((n) => `{${n}}`), winner: `{${voted}}`, why: "100% of the votes. One vote, but still.",
      takes: voted, speech: FANS[voted],
      then: voted === 5 ? { by: 4, text: "that’s a trophy, not a carrot" } : { by: 5, text: "i also voted. for the carrot" },
    },
    {
      id: "daesang", name: "Artist of the Year", host: 0, intro: "the big one. everyone, stand up, please.",
      nominees: ["You", "You, but at 6 in the morning", "{5} (he signed up by himself)"], winner: "You",
      why: [y.things && `${num(y.things)} ${y.things === 1 ? "thing" : "things"} done`, y.full && `${num(y.full)} full ${y.full === 1 ? "day" : "days"}`, y.steps && `${y.steps.km.toFixed(1)} km on foot`].filter(Boolean).join(", ") || "For being here.",
      takes: 0, speech: "we voted. it took two seconds. thank you for this year.",
      then: { by: 1, text: "SPEECH!!! SPEECH!!! SPEECH!!!" },
    },
  ];
  return all.filter((a): a is Award => !!a);
}
