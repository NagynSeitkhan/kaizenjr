import type { ReactNode } from "react";
import Link from "next/link";
import { cookies as cookieJar } from "next/headers";
import { prisma } from "@course-dashboard/db";
import { AddBar } from "@/components/AddBar";
import { BadgeCheck } from "@/components/Badges";
import { Cold } from "@/components/Brutal";
import { AppsToday } from "@/components/PhoneTime";
import { ChatPanel } from "@/components/ChatPanel";
import { CookieToday } from "@/components/Cookie";
import { ComingUp } from "@/components/ComingUp";
import { ExamGate } from "@/components/ExamGate";
import { GlowToday } from "@/components/GlowUp";
import { GoalAsk } from "@/components/GoalAsk";
import { MoodleRefresh } from "@/components/MoodleRefresh";
import { MusicToday } from "@/components/Music";
import { NewsToday } from "@/components/News";
import { PartyNote } from "@/components/PartyNote";
import { NewYear, type Recap } from "@/components/NewYear";
import { Notice } from "@/components/Notice";
import { PetFrame } from "@/components/PetFrame";
import { QcToday } from "@/components/Qc";
import { QuakesToday } from "@/components/Quakes";
import { Scene } from "@/components/Scene";
import { SpaceToday } from "@/components/Space";
import { SpeakToday } from "@/components/SpeakToday";
import { TodayBoxes } from "@/components/TodayBoxes";
import { TodayPanel } from "@/components/TodayPanel";
import { TwinToday } from "@/components/Twins";
import { WalkToday } from "@/components/Walk";
import { WordToday } from "@/components/WordToday";
import { WrappedReady } from "@/components/Wrapped";
import { PixelToday } from "@/components/Year";
import { APPS, lateOpen, NAMES, readApps } from "@/lib/apps";
import { getBoard } from "@/lib/board";
import { LAYOUT, readLayout, type BoxId } from "@/lib/boxes";
import { GLOW, readGlow } from "@/lib/glow";
import { KazakhToday } from "@/components/Kazakh";
import { JarToday } from "@/components/Jar";
import { OwesToday } from "@/components/Owes";
import { PuzzleToday } from "@/components/Puzzle";
import { JAR, readJar } from "@/lib/jar";
import { debtors, OWES, readOwes } from "@/lib/owes";
import { PUZZLE, readPuzzle } from "@/lib/puzzle";
import { KAZAKH, readKazakh } from "@/lib/kazakh";
import { ShotsToday } from "@/components/Graveyard";
import { asking, plots, readShots, SHOTS } from "@/lib/shots";
import { askMonth, unanswered } from "@/lib/goals";
import { NEWS, readNews } from "@/lib/news";
import { getChatter } from "@/lib/chatter";
import { DAY, dayKey, deadlineItem, GROUPS, groupOf, show, taskItem, when } from "@/lib/items";
import { getPost, unopened } from "@/lib/mailbox";
import { moodleStatus } from "@/lib/moodle";
import { getNumbers } from "@/lib/numbers";
import { getPlan } from "@/lib/pet";
import { lineOf, openAlarms, QC, readQc } from "@/lib/qc";
import { readRoom, ROOM } from "@/lib/room";
import { getSave } from "@/lib/saves";
import { getSleep, lastNight } from "@/lib/sleep";
import { getSpeaking, speakingToday } from "@/lib/speaking";
import { CHAT, readChat } from "@/lib/chat";
import { COOKIE, readCookies } from "@/lib/cookies";
import { hasSpotify } from "@/lib/spotify";
import { getDays } from "@/lib/twinDays";
import { closeTwin } from "@/lib/twins";
import { moveDay, readWalk, STEPS } from "@/lib/walk";
import { readWords, WORDS_KEY } from "@/lib/words";
import { freshOnes } from "@/lib/wrapped";
import { AwardsNote } from "@/components/Awards";
import { WantsToday } from "@/components/Wants";
import { AWARDS, isNews, readAwards } from "@/lib/awards";
import { readWants, ready, WANTS } from "@/lib/wants";
import { MoodToday } from "@/components/Mood";
import { MOOD, readMood } from "@/lib/mood";
import { FIRST } from "@/lib/year";
import { getTile } from "@/lib/yearSaves";

export const dynamic = "force-dynamic";

async function getRecap(): Promise<Recap> {
  const { totals, since } = await getNumbers();
  const day = since && new Date(`${since}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });
  return { since: day || "you started", facts: totals.filter((t) => !/^0( |$)/.test(t.value)) };
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ added?: string; formError?: string; quickAdded?: string; q?: string; preview?: string }>;
}) {
  const params = await searchParams;
  const now = new Date();
  const today = dayKey(now);
  const query = params.q?.trim() || null;
  const pixels = today >= `${FIRST}`;

  // A search widens scope to everything matching the title (past deadlines,
  // completed tasks included) instead of just what's currently upcoming/open
  // - otherwise something you're trying to find because it's already done or
  // overdue would be invisible exactly when you're looking for it.
  const title = { contains: query ?? "", mode: "insensitive" as const };
  const [deadlines, tasks, courses, moodle, plan, sleep, speaking, post, words, room, chatter, glow, walk, spotify, chat, layout, apps, cookies, qc, topics, tile, days, kazakh, shots, puzzle, jar, owes, wants, awards, mood] = await Promise.all([
    prisma.deadline.findMany({
      where: query ? { deletedAt: null, title } : { dueAt: { gte: now }, deletedAt: null, completedAt: null },
      include: { course: true },
      orderBy: { dueAt: "asc" },
      take: 30,
    }),
    prisma.task.findMany({
      where: query ? { deletedAt: null, title } : { status: { state: { not: "DONE" } }, deletedAt: null },
      include: { status: true },
      orderBy: [{ dueAt: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
      take: 30,
    }),
    prisma.course.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    moodleStatus(),
    getPlan(),
    getSleep(),
    getSpeaking(),
    getPost(now),
    getSave(WORDS_KEY, readWords),
    getSave(ROOM, readRoom),
    getChatter(now),
    getSave(GLOW, readGlow),
    getSave(STEPS, readWalk),
    hasSpotify(),
    getSave(CHAT, readChat),
    getSave(LAYOUT, readLayout),
    getSave(APPS, readApps),
    getSave(COOKIE, readCookies),
    getSave(QC, readQc),
    getSave(NEWS, readNews),
    pixels ? getTile(today) : null,
    getDays(now),
    getSave(KAZAKH, readKazakh),
    getSave(SHOTS, readShots),
    getSave(PUZZLE, readPuzzle),
    getSave(JAR, readJar),
    getSave(OWES, readOwes),
    getSave(WANTS, readWants),
    isNews(today) ? getSave(AWARDS, readAwards) : null,
    pixels ? getSave(MOOD, readMood) : null,
  ]);
  const night = lastNight(sleep, now);
  const late = night && lateOpen(apps.value, night.from, night.to);
  const slept = night && {
    asleep: night.asleep,
    fell: night.fell ?? null,
    opened: late ? `You opened ${NAMES[late[1]]} at ${show(new Date(late[0]), { hour: "numeric", minute: "2-digit" })}.` : "",
  };
  const month = askMonth(today);
  const goals = month && !query ? await getBoard() : null;

  const all = [
    ...deadlines.map((d) => ({ due: d.dueAt as Date | null, item: deadlineItem(d, when(d.dueAt, now)) })),
    ...tasks.map((t) => ({ due: t.dueAt, item: taskItem(t, when(t.dueAt, now)) })),
  ].sort((a, b) => (a.due?.getTime() ?? Infinity) - (b.due?.getTime() ?? Infinity) || 0);
  const groups = query
    ? [
        { name: "Not done", items: all.filter((x) => !x.item.done).map((x) => x.item) },
        { name: "Done", items: all.filter((x) => x.item.done).map((x) => x.item) },
      ]
    : GROUPS.map((name) => ({ name, items: all.filter((x) => groupOf(x.due, now) === name).map((x) => x.item) }));

  const soon = deadlines[0];
  const snack = soon?.title.replace(/\s+(closes|is due)$/i, "");
  const nextUp = !query && soon && soon.dueAt.getTime() - now.getTime() < 2 * DAY && snack.length <= 30 ? snack : null;
  const wrapped = query ? null : freshOnes(now);
  const party = params.preview === "party";
  const recap = !query && (party || /-(12-31|01-01)$/.test(today)) ? await getRecap() : null;
  const news =
    params.quickAdded ?? (params.added === "deadline" ? "Deadline added." : params.added === "task" ? "Task added." : null);

  const line = lineOf({ sleep, steps: walk.value, apps: apps.value }, today);

  const twin = closeTwin(days, today);

  // What's on the page today. Where each one is, is up to you (lib/boxes.ts).
  const boxes: { id: BoxId; node: ReactNode }[] = [
    { id: "today", node: <TodayPanel slept={slept} picks={Math.max(0, post.fullDays - room.value.own.length)} /> },
    // Only while something is waiting for a reason.
    ...(openAlarms(line, qc.value).length ? [{ id: "qc" as const, node: <QcToday line={line} first={qc} names={chat.value.names} /> }] : []),
    // Only when Bun has a question about last week's screenshots.
    ...(asking(plots(shots.value, today)) ? [{ id: "shots" as const, node: <ShotsToday first={shots} /> }] : []),
    // Only while somebody owes you.
    ...(debtors(owes.value, today).length ? [{ id: "owes" as const, node: <OwesToday first={owes} /> }] : []),
    // Only when something you wanted slept for a week.
    ...(ready(wants.value, today).length ? [{ id: "wants" as const, node: <WantsToday first={wants} /> }] : []),
    // Only when yesterday was almost a copy of another day.
    ...(twin ? [{ id: "twin" as const, node: <TwinToday yesterday={moveDay(today, -1)} twin={twin} names={chat.value.names} /> }] : []),
    ...(mood ? [{ id: "mood" as const, node: <MoodToday first={mood} /> }] : []),
    ...(pixels ? [{ id: "pixel" as const, node: <PixelToday key={today} day={today} first={tile} /> }] : []),
    { id: "walk", node: <WalkToday first={walk} /> },
    { id: "news", node: <NewsToday first={topics} /> },
    { id: "space", node: <SpaceToday /> },
    ...(Object.keys(apps.value.days).length ? [{ id: "apps" as const, node: <AppsToday first={apps} names={chat.value.names} /> }] : []),
    ...(spotify ? [{ id: "music" as const, node: <MusicToday names={chat.value.names} /> }] : []),
    { id: "chat", node: <ChatPanel facts={chatter.facts} first={chatter.first} /> },
    ...(plan.exam && today < plan.exam.day ? [{ id: "speak" as const, node: <SpeakToday {...speakingToday(speaking, today, plan.speaking(today))} /> }] : []),
    ...(month && goals && unanswered(goals.value, month).length > 0 ? [{ id: "goals" as const, node: <GoalAsk first={goals} month={month} /> }] : []),
    {
      id: "next",
      node: (
        <section className="panel next" aria-labelledby="nextH">
          <div className="panel-head">
            <h2 id="nextH">
              <Cold>Coming up</Cold>
            </h2>
            <Link href="/week">
              <Cold>See the week</Cold>
            </Link>
          </div>
          <div className="panel-body">
            <p className="sub">{moodle.connected ? "Moodle and your own tasks, together" : "Your deadlines and tasks"}</p>
            {moodle.error && <p className="sub">Moodle isn’t updating right now. See Settings.</p>}
            <ComingUp groups={groups} />
          </div>
        </section>
      ),
    },
    { id: "cookie", node: <CookieToday first={cookies} /> },
    { id: "jar", node: <JarToday first={jar} /> },
    { id: "puzzle", node: <PuzzleToday first={puzzle} /> },
    { id: "kazakh", node: <KazakhToday first={kazakh} names={chat.value.names} /> },
    { id: "word", node: <WordToday first={words} /> },
    { id: "glow", node: <GlowToday first={glow} /> },
    { id: "desk", node: <QuakesToday names={chat.value.names} /> },
  ];

  return (
    <ExamGate exam={query ? null : plan.exam} preview={params.preview}>
      <Scene nextUp={nextUp} mail={unopened(post)} />
      <main className="wrap">
        {news && <Notice text={news} />}
        {params.formError && (
          <p className="problem" role="alert">
            {params.formError}
          </p>
        )}
        {recap && <NewYear recap={recap} preview={party} />}
        {!query && <PartyNote />}
        {moodle.stale && <MoodleRefresh />}
        <BadgeCheck />
        {query ? (
          <section className="panel results" aria-labelledby="foundH">
            <div className="panel-head">
              <h2 id="foundH">Results for “{query}”</h2>
              <Link href="/">Back to today</Link>
            </div>
            <ComingUp key={query} groups={groups} />
            <PetFrame hidden />
          </section>
        ) : (
          <>
            <AddBar courses={courses} />
            {awards && <AwardsNote first={awards} />}
            {wrapped && <WrappedReady {...wrapped} />}
            <TodayBoxes first={layout} boxes={boxes} three={(await cookieJar()).get("dash-cols")?.value === "3"} />
          </>
        )}
        <form className="search" method="GET" action="/" role="search">
          <input className="field" name="q" aria-label="Search" placeholder="Search tasks and deadlines, done ones too" defaultValue={query ?? ""} key={query} required />
          <button className="btn plain">Search</button>
        </form>
      </main>
    </ExamGate>
  );
}
