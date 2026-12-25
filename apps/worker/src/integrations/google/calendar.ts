import { google, type calendar_v3 } from "googleapis";
import { prisma } from "@course-dashboard/db";
import { getAuthorizedGoogleClient, markGoogleSyncResult } from "@course-dashboard/shared";

// Strips trailing room/session noise so recurring lecture/lab/section events
// of the same course collapse into one Course row, e.g.
// "CSCI 152 - Lecture (SSH 208)" -> "CSCI 152".
function normalizeCourseName(summary: string): string {
  return summary
    .replace(/\(.*?\)/g, "")
    .replace(/[-–—:].*$/, "")
    .trim();
}

// A calendar added by link ("Other calendars" -> "From URL") is separate from
// the main one, so it has to be asked for by id. That's how Moodle gets here:
// Moodle doesn't answer GitHub's servers directly, but Google can read it.
// Holidays, birthdays and calendars other people shared are left out.
function isAddedByUrl(c: calendar_v3.Schema$CalendarListEntry): boolean {
  if (!c.id || c.primary || c.deleted) return false;
  return (
    c.id.endsWith("@import.calendar.google.com") ||
    /moodle/i.test([c.summary, c.summaryOverride, c.description].filter(Boolean).join(" "))
  );
}

async function urlCalendarIds(calendar: calendar_v3.Calendar): Promise<string[]> {
  const res = await calendar.calendarList.list({ maxResults: 250, showHidden: true });
  const all = res.data.items ?? [];
  const ids = all.filter(isAddedByUrl).map((c) => c.id as string);
  console.log(`[syncCalendar] reading the main calendar and ${ids.length} added by URL, out of ${all.length}`);
  return ids;
}

export async function syncCalendar(): Promise<void> {
  try {
    const auth = await getAuthorizedGoogleClient();
    const calendar = google.calendar({ version: "v3", auth });

    const now = new Date();
    const horizon = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000); // 60 days out

    const eventsIn = async (calendarId: string) => {
      const res = await calendar.events.list({
        calendarId,
        timeMin: now.toISOString(),
        timeMax: horizon.toISOString(),
        singleEvents: true,
        orderBy: "startTime",
        maxResults: 250,
      });
      return res.data.items ?? [];
    };

    const events = await eventsIn("primary");
    // Trouble with an added calendar must not stop the main one from syncing,
    // but it should still show up as an error on the dashboard.
    let addedError: string | undefined;
    try {
      for (const id of await urlCalendarIds(calendar)) events.push(...(await eventsIn(id)));
    } catch (err) {
      addedError = `Couldn't read a calendar added by URL: ${err instanceof Error ? err.message : String(err)}`;
      console.error("[syncCalendar] couldn't read a calendar added by URL");
    }
    let courseCount = 0;
    let deadlineCount = 0;

    for (const event of events) {
      if (!event.id || !event.summary) continue;
      const start = event.start?.dateTime ?? event.start?.date;
      if (!start) continue;

      if (event.recurringEventId) {
        // A recurring class session -> only used to keep the Course list current,
        // not stored as its own Deadline (a weekly lecture isn't a deadline).
        await prisma.course.upsert({
          where: {
            source_externalId: { source: "GOOGLE_CALENDAR", externalId: event.recurringEventId },
          },
          create: {
            name: normalizeCourseName(event.summary),
            source: "GOOGLE_CALENDAR",
            externalId: event.recurringEventId,
          },
          update: { name: normalizeCourseName(event.summary) },
        });
        courseCount++;
        continue;
      }

      // A one-off event (assignment due date, exam, meeting, etc.) - store as a Deadline
      // so it shows up on the dashboard. notifyEnabled defaults to false here (unlike
      // manually-added deadlines) since a calendar can have plenty of one-off events
      // that aren't actually worth a Telegram ping - the user opts each one in from
      // the dashboard rather than getting notified for everything automatically.
      await prisma.deadline.upsert({
        where: { source_externalId: { source: "GOOGLE_CALENDAR", externalId: event.id } },
        create: {
          title: event.summary,
          description: event.description ?? null,
          dueAt: new Date(start),
          source: "GOOGLE_CALENDAR",
          externalId: event.id,
          url: event.htmlLink ?? null,
          notifyEnabled: false,
        },
        update: {
          title: event.summary,
          description: event.description ?? null,
          dueAt: new Date(start),
          url: event.htmlLink ?? null,
        },
      });
      deadlineCount++;
    }

    await markGoogleSyncResult(addedError);
    console.log(
      `[syncCalendar] processed ${events.length} events (${courseCount} course sessions, ${deadlineCount} one-off deadlines)`
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await markGoogleSyncResult(message).catch(() => undefined);
    console.error("[syncCalendar] failed:", message);
  }
}
