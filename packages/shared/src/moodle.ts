import { parseUserLocalDateTime } from "./time";

export interface MoodleDeadline {
  uid: string;
  title: string;
  description: string | null;
  dueAt: Date;
  course: string | null;
}

const unescape = (s: string) => s.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1").trim();

function parseDate(value: string): Date | null {
  const m = value.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z?))?$/);
  if (!m) return null;
  const day = `${m[1]}-${m[2]}-${m[3]}`;
  // A date without a time means "by the end of that day".
  if (!m[4]) return parseUserLocalDateTime(`${day}T23:59:00`);
  const time = `${day}T${m[4]}:${m[5]}:${m[6]}`;
  if (!m[7]) return parseUserLocalDateTime(time);
  const date = new Date(`${time}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Reads the file behind Moodle's "Export calendar" link. Returns null if it
// isn't a complete calendar, so a login page or a half-loaded answer is never
// mistaken for "no deadlines".
export function parseMoodleCalendar(ics: string): MoodleDeadline[] | null {
  // Long lines are split in the file: a line starting with a space continues the one before.
  const lines = ics.replace(/^\uFEFF/, "").replace(/\r?\n[ \t]/g, "").trim().split(/\r?\n/);
  if (lines[0] !== "BEGIN:VCALENDAR" || lines[lines.length - 1] !== "END:VCALENDAR") return null;

  const out: MoodleDeadline[] = [];
  let event: Record<string, string> | null = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") event = {};
    else if (line === "END:VEVENT" && event) {
      const title = unescape(event.SUMMARY ?? "");
      const dueAt = parseDate(event.DTSTART ?? "");
      // Moodle lists a quiz twice, "opens" and "closes". Only closing is a deadline.
      if (event.UID && title && dueAt && !/\bopens$/i.test(title)) {
        out.push({
          uid: event.UID,
          title,
          description: unescape(event.DESCRIPTION ?? "").slice(0, 1000) || null,
          dueAt,
          // "EMEM 539_L-37378_S:1" -> "EMEM 539"
          course: unescape(event.CATEGORIES ?? "").split("_")[0].trim() || null,
        });
      }
      event = null;
    } else if (event) {
      const m = line.match(/^([A-Z-]+)(?:;[^:]*)?:(.*)$/);
      if (m && !(m[1] in event)) event[m[1]] = m[2];
    }
  }
  return out;
}
