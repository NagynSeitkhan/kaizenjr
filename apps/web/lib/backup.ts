import { prisma, Prisma } from "@course-dashboard/db";
import { USER_TIMEZONE, sendTelegramFile } from "@course-dashboard/shared";
import { dayKey } from "@/lib/items";

// Everything that's yours, in one file: the "Download" button in Settings, and
// once a week a message from your Telegram bot. Deliberately leaves out
// IntegrationCredential and Setting (tokens and private links) and
// NotificationLog. Includes the trash too, since a backup that can't recover
// something you deleted by mistake isn't much of a safety net.
const KEY = "lastBackup";
const DAY = 24 * 60 * 60 * 1000;
const EVERY = 6.5 * DAY; // the timer isn't exact to the minute, so not a full 7
const TELEGRAM_MAX = 49 * 1024 * 1024; // bots can send files up to 50 MB

export async function makeBackup({ pictures, money = true }: { pictures: boolean; money?: boolean }): Promise<string> {
  const [courses, deadlines, tasks, notes, funSaves] = await Promise.all([
    prisma.course.findMany(),
    prisma.deadline.findMany({ include: { course: true } }),
    prisma.task.findMany({ include: { status: true } }),
    prisma.note.findMany(),
    prisma.funSave.findMany({ where: { NOT: [...(pictures ? [] : [{ key: { startsWith: "pic-" } }]), ...(money ? [] : [{ key: { in: ["money", "owes", "wants"] } }])] } }),
  ]);
  return JSON.stringify(
    { exportedAt: new Date().toISOString(), courses, deadlines, tasks, notes, funSaves: funSaves.map((f) => ({ ...f, value: JSON.parse(f.value) })) },
    null,
    2
  );
}
export const backupName = () => `course-dashboard-backup-${dayKey(new Date())}.json`;

export async function lastBackup(): Promise<Date | null> {
  const row = await prisma.setting.findUnique({ where: { key: KEY } });
  return row?.value ? new Date(row.value) : null;
}
// So Settings can say when the weekly one stopped coming.
export const isLate = (last: Date | null) => !!last && Date.now() - last.getTime() > 9 * DAY;

// Says "I'm sending it" before sending, so two at the same moment can't both do it.
async function claim(old: string | null, value: string): Promise<boolean> {
  if (old !== null) return (await prisma.setting.updateMany({ where: { key: KEY, value: old }, data: { value } })).count > 0;
  try {
    await prisma.setting.create({ data: { key: KEY, value } });
    return true;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return false;
    throw err;
  }
}

// Sends it to your Telegram. Without "now" only if the last one is a week old.
export async function sendBackup({ now = false } = {}): Promise<boolean> {
  const old = (await prisma.setting.findUnique({ where: { key: KEY } }))?.value ?? null;
  if (!now && old && Date.now() - Date.parse(old) < EVERY) return false;
  const mine = new Date().toISOString();
  if (!(await claim(old, mine))) return false;
  try {
    let file = await makeBackup({ pictures: true, money: false }); // what you paid for, what you want and who owes you doesn't go to a chat
    const fits = Buffer.byteLength(file) <= TELEGRAM_MAX;
    if (!fits) file = await makeBackup({ pictures: false, money: false });
    const day = new Date().toLocaleDateString("en", { timeZone: USER_TIMEZONE, month: "long", day: "numeric" });
    await sendTelegramFile(backupName(), file, `Your dashboard backup from ${day}. Keep it here, you only need it if something breaks.${fits ? "" : " Your pictures didn't fit this time."}`);
    return true;
  } catch (err) {
    // Not sent, so put the old date back and tomorrow's check tries again.
    if (old === null) await prisma.setting.deleteMany({ where: { key: KEY, value: mine } });
    else await prisma.setting.updateMany({ where: { key: KEY, value: mine }, data: { value: old } });
    throw err;
  }
}
