import { Suspense } from "react";
import type { ReactNode } from "react";
import { FunGroups } from "@/components/FunGroups";
import { FunIndex } from "@/components/FunIndex";
import { Scene } from "@/components/Scene";
import { Sprite } from "@/components/Sprite";

import { getLook } from "@/lib/look";

export const dynamic = "force-dynamic";

// Self-contained pages in public/fun, behind the login like everything else
// (middleware.ts). The study pet and time capsule sync through /api/fun/[key];
// the others keep their data in the browser only. The ones with an "href" are
// pages of the dashboard itself.
const PAGES: { file: string; href?: string; name: string; about: string; icon: ReactNode }[] = [
  {
    file: "habit-pet",
    name: "Study pet",
    about: "The IELTS plan, with a pet that grows when you do it",
    icon: (
      <>
        <path d="M24 17C14 15 11 8 13 3C20 4 24 9 24 17ZM24 17C34 15 37 8 35 3C28 4 24 9 24 17Z" fill="#3a9a4f" />
        <path d="M24 15C35 15 41 22 41 30C41 39 34 43 24 46C14 43 7 39 7 30C7 22 13 15 24 15Z" fill="#d42656" />
        <path d="M18 28v4M30 28v4M20 36q4 4 8 0" fill="none" stroke="#2b1420" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  {
    file: "essays",
    href: "/essays",
    name: "Essay desk",
    about: "Task 1 and Task 2 with the exam clock and a word count",
    icon: (
      <>
        <path d="M8 3H32L40 11V45H8Z" fill="#fff" stroke="#22124d" strokeWidth="2.500" strokeLinejoin="round" />
        <path d="M15 16H30M15 23H33M15 30H24" stroke="#22124d" strokeWidth="3" strokeLinecap="round" />
        <path d="M27 41L29 33L41 18L47 23L35 38Z" fill="#ff4f9e" stroke="#22124d" strokeWidth="2.500" strokeLinejoin="round" />
      </>
    ),
  },
  {
    file: "speaking-roulette",
    name: "Speaking practice",
    about: "All three parts with new questions every day, timed like the test",
    icon: (
      <>
        <circle cx="24" cy="26" r="19" fill="#ffd45c" />
        <path d="M24 26V7A19 19 0 0 1 40.500 16.500ZM24 26L40.500 35.500A19 19 0 0 1 24 45ZM24 26L7.500 35.500A19 19 0 0 1 7.500 16.500Z" fill="#1fa2e6" />
        <circle cx="24" cy="26" r="5" fill="#fff" />
        <path d="M24 12L18 2H30Z" fill="#22124d" />
      </>
    ),
  },
  {
    file: "numbers",
    href: "/numbers",
    name: "Numbers",
    about: "Do you do better after good sleep? One chart, and everything we counted",
    icon: (
      <>
        <path d="M5 3V43H46" fill="none" stroke="#1fa2e6" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="14" cy="32" r="4.500" fill="#ff4f9e" />
        <circle cx="22" cy="23" r="4.500" fill="#ff4f9e" />
        <circle cx="32" cy="26" r="4.500" fill="#ff4f9e" />
        <circle cx="39" cy="10" r="4.500" fill="#ffd45c" />
      </>
    ),
  },
  {
    file: "goals",
    href: "/goals",
    name: "2027 board",
    about: "3 to 5 goals, and the squad asks about them once a month",
    icon: (
      <>
        <rect x="3" y="6" width="42" height="38" rx="4" fill="#fff" stroke="#22124d" strokeWidth="2.500" />
        <path d="M3 16V10a4 4 0 0 1 4-4H41a4 4 0 0 1 4 4V16Z" fill="#1fa2e6" stroke="#22124d" strokeWidth="2.500" />
        <path d="M24 39C15 33 13 29 13 26C13 23 15 21 18 21C21 21 23 23 24 25C25 23 27 21 30 21C33 21 35 23 35 26C35 29 33 33 24 39Z" fill="#ff4f9e" />
      </>
    ),
  },
  {
    file: "time-capsule",
    name: "Time capsule",
    about: "A letter, predictions and dares, locked until next December",
    icon: (
      <>
        <rect x="13" y="3" width="22" height="42" rx="11" fill="#9a6fe0" />
        <path d="M13 17H35V31H13Z" fill="#fff" />
        <circle cx="24" cy="22.500" r="3" fill="#22124d" />
        <path d="M22.500 23h3l1.500 6h-6Z" fill="#22124d" />
      </>
    ),
  },
  {
    file: "shelf",
    href: "/shelf",
    name: "Memory shelf",
    about: "Every month becomes an album, with your best day and one photo",
    icon: (
      <>
        <circle cx="31" cy="24" r="16" fill="#22124d" />
        <circle cx="31" cy="24" r="10" fill="#8fd3ff" />
        <circle cx="31" cy="24" r="3" fill="#fff" />
        <rect x="2" y="7" width="33" height="34" rx="2" fill="#ff8da0" />
        <path d="M2 9a2 2 0 0 1 2-2H11V41H4a2 2 0 0 1-2-2Z" fill="#fff" />
        <path d="M23 33C16 28 14 24 16 21C18 18 21 19 23 22C25 19 28 18 30 21C32 24 30 28 23 33Z" fill="#fff" />
      </>
    ),
  },
  {
    file: "life-in-weeks",
    name: "Life in weeks",
    about: "Every week of your life, with photos and notes",
    icon: [0, 1, 2, 3].flatMap((y) =>
      [0, 1, 2, 3].map((x) => (
        <rect key={`${x}${y}`} x={4 + x * 10.5} y={4 + y * 10.5} width="8" height="8" rx="2" fill={y * 4 + x < 6 ? "#ff4f9e" : y * 4 + x === 6 ? "#ffd45c" : "#c9bfe8"} />
      ))
    ),
  },
  {
    file: "youtube-wrapped",
    name: "YouTube Wrapped",
    about: "Drop your Google Takeout zip to see your year",
    icon: (
      <>
        <rect x="2" y="9" width="44" height="31" rx="9" fill="#e5303f" />
        <path d="M19 17L33 24.500L19 32Z" fill="#fff" />
      </>
    ),
  },
];

const NEW: typeof PAGES = [
  { file: "awards", href: "/awards", name: "Squad Awards", about: "A show on December 31 with drumrolls, envelopes and one crying winner", icon: <Sprite art="trophy" /> },
  { file: "wants", href: "/wants", name: "Sleep on it", about: "Want something? It sleeps here for a week, then Bun asks if you still do", icon: <Sprite art="pillow" /> },
  { file: "wheel", href: "/wheel", name: "Decision wheel", about: "Six opinions, one wheel. Bun cheats a little", icon: <Sprite art="wheel" /> },
  { file: "puzzle", href: "/puzzle", name: "Daily puzzle", about: "An idol to guess or a picture to find. The squad plays too, and Sunny hates losing", icon: <Sprite art="puzzle" /> },
  { file: "jar", href: "/jar", name: "Good things jar", about: "One nice thing a day. On a bad day you shake it, and an old one falls out", icon: <Sprite art="jar" /> },
  { file: "owes", href: "/owes", name: "Who owes me", about: "Split a bill and see who hasn’t paid back. Bun collects", icon: <Sprite art="suit" /> },
  { file: "graveyard", href: "/graveyard", name: "Screenshot graveyard", about: "Bun counts your screenshots and asks if you’ll ever look at them", icon: <Sprite art="tomb" /> },
  { file: "won", href: "/won", name: "Won to tenge", about: "What a price from Korea really costs, in tenge and in burgers", icon: <Sprite art="burger" /> },
  { file: "kazakh", href: "/kazakh", name: "Kazakh words", about: "A Kazakh word a day with its Korean twin. True sentence or total nonsense?", icon: <Sprite art="yurt" /> },
  { file: "news", href: "/news", name: "News", about: "Headlines about what you like: K-pop, AI, Astana, or your own words", icon: <Sprite art="paper" /> },
  { file: "space", href: "/space", name: "Space", about: "When the space station flies over Astana, and NASA’s photo of the day", icon: <Sprite art="station" /> },
  { file: "quakes", href: "/quakes", name: "Earthquake desk", about: "Real earthquakes, read by a very serious newsroom", icon: <Sprite art="globe" /> },
  { file: "year", href: "/year", name: "2027 in pixels", about: "One tiny photo and one mood color a day. In December it’s one big picture", icon: <Sprite art="mosaic" /> },
  { file: "twins", href: "/twins", name: "Twin days", about: "Finds two days of yours that were almost the same", icon: <Sprite art="twins" /> },
  { file: "qc", href: "/qc", name: "QC department", about: "Bun inspects your sleep, steps and Instagram with real control charts", icon: <Sprite art="clipboard" /> },
  { file: "photobooth", href: "/photobooth", name: "Photobooth", about: "Four poses, one strip, like the ones in Seoul", icon: <Sprite art="strip" /> },
  { file: "badges", href: "/badges", name: "Secret badges", about: "Hidden badges. You find them by living your life", icon: <Sprite art="medal" /> },
  { file: "patch-notes", href: "/patch-notes", name: "Patch notes", about: "What changed on the dashboard, told like a game update", icon: <Sprite art="scroll" /> },
  { file: "wrapped", href: "/wrapped", name: "Wrapped", about: "Your weeks and months as a story, and one for IELTS", icon: <Sprite art="stars" /> },
  { file: "phone-time", href: "/phone-time", name: "Phone time", about: "How often you open Instagram and friends. Violet judges", icon: <Sprite art="apps" /> },
  { file: "music", href: "/music", name: "Music", about: "The squad dances to your Spotify and counts down your top five", icon: <Sprite art="vinyl" /> },
  { file: "walk", href: "/walk", name: "Walk to Seoul", about: "Your steps move the squad from Astana to Seoul", icon: <Sprite art="boot" /> },
  { file: "money", href: "/money", name: "Money", about: "What you bought, judged by a bunny, with a Wrapped every month", icon: <Sprite art="wallet" /> },
  { file: "fan-call", href: "/fan-call", name: "Fan call", about: "Speaking Part 1. Six calls, 30 seconds each, then time’s up", icon: <Sprite art="phone" /> },
  { file: "talk-show", href: "/talk-show", name: "Squad talk show", about: "Speaking Part 3 with six hosts and a new subject every day", icon: <Sprite art="sofa" /> },
  { file: "glow-up", href: "/glow-up", name: "Sentence glow-up", about: "Make one boring sentence better, two minutes a day", icon: <Sprite art="bulb" /> },
  { file: "timer", href: "/timer", name: "Timer", about: "Food, laundry, friends. The squad waits with you", icon: <Sprite art="stopwatch" /> },
  { file: "chat", href: "/chat", name: "Squad chat", about: "The six of them talk about your day", icon: <Sprite art="chat" /> },
  { file: "claw", href: "/claw", name: "Claw machine", about: "Full days and missions are coins. Catch plushies!", icon: <Sprite item="plush-bun" /> },
  { file: "lightsticks", href: "/lightsticks", name: "Lightstick game", about: "One minute, one song, hit every note", icon: <Sprite art="stick" /> },
  { file: "fancam", href: "/fancam", name: "Fancam mode", about: "A full screen edit of your bias, with zooms and sparkles", icon: <Sprite art="camera" /> },
  { file: "karaoke", href: "/karaoke", name: "Word karaoke", about: "IELTS words fly by like lyrics. Catch what they mean", icon: <Sprite item="mic" /> },
  { file: "dressing-room", href: "/dressing-room", name: "Dressing room", about: "Dress everyone one by one, and pick the colors", icon: <Sprite art="mirror" /> },
  { file: "room", href: "/room", name: "Pixel room", about: "Full days turn into furniture for the squad", icon: <Sprite item="arcade" /> },
  { file: "mail", href: "/mail", name: "Mailbox", about: "The squad writes when something good happens", icon: <Sprite art="letter" /> },
  { file: "words", href: "/words", name: "Words", about: "A useful IELTS word a day, and your sentences", icon: <Sprite item="dictionary" /> },
];

// Every page is in one of these. One that was forgotten here comes with the helpers.
const GROUPS: [name: string, files: string][] = [
  ["IELTS", "habit-pet essays speaking-roulette talk-show fan-call words glow-up karaoke"],
  ["The squad", "chat room dressing-room mail photobooth fancam awards"],
  ["Games", "puzzle claw lightsticks badges"],
  ["Your numbers", "numbers walk phone-time graveyard money qc twins wrapped youtube-wrapped"],
  ["The world", "kazakh news space quakes music"],
  ["Memories and plans", "jar year goals shelf life-in-weeks time-capsule"],
  ["Small helpers", "wheel wants owes timer won patch-notes"],
];
const ALL = [...PAGES, ...NEW].map(({ file, href, ...p }) => ({ file, href: href ?? `/fun/${file}.html`, ...p }));
const groups = GROUPS.map(([name, files], i) => {
  const mine = files.split(" ");
  const rest = i === GROUPS.length - 1 ? ALL.filter((p) => !GROUPS.some(([, f]) => f.split(" ").includes(p.file))) : [];
  return { name, pages: [...mine.flatMap((file) => ALL.filter((p) => p.file === file)), ...rest].map(({ href, name, about, icon }) => ({ href, name, about, icon })) };
});

export default async function FunPage() {
  const { look } = await getLook();
  if (look === "brutal")
    return (
      <>
        <Scene title="Fun" sub="Breaks count too." />
        <Suspense>
          <main className="wrap">
            <FunIndex groups={groups.map((g) => ({ name: g.name, pages: g.pages.map(({ href, name, about }) => ({ href, name, about })) }))} />
          </main>
        </Suspense>
      </>
    );
  return (
    <>
      <Scene title="Fun" sub="Breaks count too." />
      <Suspense>
      <main className="wrap">
        <FunGroups groups={groups} />
        <p className="aside">
          The pet, your essays, the albums, your goals, words, Kazakh words, graveyard, sentences, timers, steps, phone time, inspections, the year in pixels, news topics, money, puzzles, the jar, who owes you, what you want, songs you caught, letters, the group chat, the room, plushies, high scores and the time capsule are the same on all your devices. Life in weeks, your recordings and YouTube Wrapped stay in the
          browser you used, because photos and audio are too big to sync.
        </p>
      </main>
      </Suspense>
    </>
  );
}
