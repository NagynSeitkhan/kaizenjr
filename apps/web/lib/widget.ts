import { unstable_cache } from "next/cache";
import { prisma } from "@course-dashboard/db";
import { DAY, dayKey, groupOf, show } from "@/lib/items";
import { LIST, PET } from "@/lib/live";
import { getLook, type Look } from "@/lib/look";
import { getPlan } from "@/lib/pet";
import { heardFrom } from "@/lib/phone";
import { hoursText } from "@/lib/nights";
import { getSleep, lastNight } from "@/lib/sleep";

const COLORS: Record<Look, { back: string; ink: string; mute: string; accent: string }> = {
  pixel: { back: "#2b1766", ink: "#ffffff", mute: "#c9b8f5", accent: "#ff8fc4" },
  bunny: { back: "#24346f", ink: "#ffffff", mute: "#c3d0ff", accent: "#ff9dbb" },
  garden: { back: "#47272f", ink: "#fff2f5", mute: "#e3c3cc", accent: "#ffd45c" },
  concert: { back: "#0e1346", ink: "#ffffff", mute: "#bcc6f4", accent: "#7fe3ff" },
  brutal: { back: "#0a0a0a", ink: "#ffffff", mute: "#b0b0ad", accent: "#ff3b30" },
  y2k: { back: "#1f2069", ink: "#ffffff", mute: "#c5c9ff", accent: "#ff9ad0" },
};

// Everything the iPhone widget shows. The script that draws it is widgetScript().
// Counted again after a change, on a new day, and every 3 hours because deadlines pass.
export const widgetFacts = (today: string) => unstable_cache(count, ["widget", today], { tags: [PET, LIST], revalidate: 3 * 60 * 60 })(today);
async function count(today: string) {
  const now = new Date();
  await heardFrom("widget", ""); // so Settings can say that it works
  const [plan, { look }, sleep, deadline] = await Promise.all([
    getPlan(),
    getLook(),
    getSleep(),
    prisma.deadline.findFirst({ where: { dueAt: { gte: now }, deletedAt: null, completedAt: null }, orderBy: { dueAt: "asc" }, select: { title: true, dueAt: true } }),
  ]);
  const days = plan.exam ? Math.round((Date.parse(plan.exam.day) - Date.parse(today)) / DAY) : -1;
  const what = plan.exam?.day === "2027-01-06" ? "IELTS" : "your exam";
  const { tasks } = plan.on(today);
  const night = lastNight(sleep, now);
  const group = deadline && groupOf(deadline.dueAt, now);
  return {
    days: days >= 0 ? { number: days, words: days === 0 ? `${what} is today` : `${days === 1 ? "day" : "days"} until ${what}` } : null,
    tasks,
    slept: night ? hoursText(night.asleep) : null,
    next: deadline && {
      title: deadline.title,
      when: group === "Today" || group === "Tomorrow" ? `${group}, ${show(deadline.dueAt, { hour: "numeric", minute: "2-digit" })}` : show(deadline.dueAt, { weekday: "short", month: "short", day: "numeric" }),
    },
    colors: COLORS[look],
  };
}
