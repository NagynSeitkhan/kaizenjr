import { prisma } from "@course-dashboard/db";
import { parseMoodleCalendar, type MoodleDeadline } from "@course-dashboard/shared";
import { listChanged } from "@/lib/live";

// Moodle deadlines, read from the link in MOODLE_ICS_URL (Moodle > Calendar >
// Export calendar > Get calendar URL). This runs on Vercel and not in the
// worker because Moodle doesn't answer GitHub's servers. The link works like a
// password: never log it, and never put it in an error message.
const SETTING_KEY = "moodleSync";
const CHECK_EVERY_MS = 30 * 60 * 1000;

interface SyncState {
  triedAt: string;
  okAt: string | null;
  error: string | null;
  count: number;
  // The due date Moodle last gave for each deadline. A snooze here is only
  // replaced when Moodle's own date changes.
  seen: Record<string, string>;
}

class MoodleError extends Error {}

async function readState(): Promise<SyncState | null> {
  const row = await prisma.setting.findUnique({ where: { key: SETTING_KEY } });
  try {
    return row ? (JSON.parse(row.value) as SyncState) : null;
  } catch {
    return null;
  }
}

export async function moodleStatus() {
  const connected = Boolean(process.env.MOODLE_ICS_URL?.trim());
  const state = connected ? await readState().catch(() => null) : null;
  return {
    connected,
    okAt: state?.okAt ? new Date(state.okAt) : null,
    error: state?.error ?? null,
    count: state?.count ?? 0,
    stale: connected && (!state || Date.now() - Date.parse(state.triedAt) > CHECK_EVERY_MS),
  };
}

async function download(): Promise<MoodleDeadline[]> {
  let url: URL;
  try {
    url = new URL(process.env.MOODLE_ICS_URL?.trim() ?? "");
  } catch {
    throw new MoodleError("The link in MOODLE_ICS_URL isn't a full link. It should start with https://moodle.nu.edu.kz");
  }
  if (url.protocol !== "https:" || url.hostname !== "moodle.nu.edu.kz") {
    throw new MoodleError("The link in MOODLE_ICS_URL should start with https://moodle.nu.edu.kz");
  }

  let text: string;
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new MoodleError(`Moodle answered with an error (${res.status}). Will try again later.`);
    text = await res.text();
  } catch (err) {
    if (err instanceof MoodleError) throw err;
    throw new MoodleError("Moodle didn't answer. Will try again later.");
  }
  const events = parseMoodleCalendar(text);
  if (!events) throw new MoodleError("Moodle didn't send a calendar. The link may be wrong or expired, so export a new one.");
  return events;
}

async function courseIdFor(name: string): Promise<string> {
  const linked = await prisma.course.findUnique({ where: { source_externalId: { source: "MOODLE", externalId: name } } });
  if (linked) return linked.id;
  // Use the course you already added by hand, if there is one.
  const own = await prisma.course.findFirst({
    where: { OR: [{ name: { equals: name, mode: "insensitive" } }, { code: { equals: name, mode: "insensitive" } }] },
  });
  if (own) return own.id;
  return (await prisma.course.create({ data: { name, source: "MOODLE", externalId: name } })).id;
}

async function save(e: MoodleDeadline, before: string | undefined): Promise<void> {
  const where = { source_externalId: { source: "MOODLE" as const, externalId: e.uid } };
  const old = await prisma.deadline.findUnique({ where });
  if (!old) {
    // Nothing to do about a deadline that had already passed when we first saw it.
    if (e.dueAt.getTime() < Date.now()) return;
    await prisma.deadline.create({
      data: {
        title: e.title,
        description: e.description,
        dueAt: e.dueAt,
        source: "MOODLE",
        externalId: e.uid,
        courseId: e.course ? await courseIdFor(e.course) : null,
      },
    });
    return;
  }

  const moved = before !== e.dueAt.toISOString() && old.dueAt.getTime() !== e.dueAt.getTime();
  if (!moved && old.title === e.title && old.description === e.description) return;
  await prisma.$transaction([
    // Same as snoozing: a new due date gets its own reminders.
    ...(moved
      ? [prisma.notificationLog.deleteMany({ where: { deadlineId: old.id, kind: { in: ["T24H", "T2H", "T10M", "T0"] } } })]
      : []),
    prisma.deadline.update({
      where,
      data: { title: e.title, description: e.description, ...(moved ? { dueAt: e.dueAt, nagAcknowledgedAt: null } : {}) },
    }),
  ]);
}

// Safe to call often: it only asks Moodle again after CHECK_EVERY_MS.
export async function syncMoodle(): Promise<{ checked: boolean }> {
  if (!(await moodleStatus()).stale) return { checked: false };

  const old = await readState();
  const state: SyncState = {
    triedAt: new Date().toISOString(),
    okAt: old?.okAt ?? null,
    error: old?.error ?? null,
    count: old?.count ?? 0,
    seen: old?.seen ?? {},
  };
  const write = () => {
    const value = JSON.stringify(state);
    return prisma.setting.upsert({ where: { key: SETTING_KEY }, create: { key: SETTING_KEY, value }, update: { value } });
  };
  await write(); // first, so two open tabs don't both ask Moodle

  try {
    const events = await download();
    for (const e of events) await save(e, state.seen[e.uid]);
    state.seen = Object.fromEntries(events.map((e) => [e.uid, e.dueAt.toISOString()]));
    state.count = events.filter((e) => e.dueAt.getTime() > Date.now()).length;
    state.okAt = new Date().toISOString();
    state.error = null;
  } catch (err) {
    state.error = err instanceof MoodleError ? err.message : "Couldn't save the Moodle deadlines. Will try again later.";
    console.error("[moodle] sync failed:", err instanceof MoodleError ? err.message : (err as Error)?.name);
  }
  await write();
  listChanged();
  return { checked: true };
}
