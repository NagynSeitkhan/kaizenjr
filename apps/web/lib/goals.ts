// The 2027 board: a few goals, and once a month how each one is going.
// Used by the server and the browser, so no database in here.
export const GOALS = "goals"; // its row in FunSave
export const YEAR = 2027;
export const MOST = 5;

export type How = "great" | "slowly" | "stuck" | "done";
export const HOWS: { how: How; name: string }[] = [
  { how: "great", name: "Going great" },
  { how: "slowly", name: "Slowly" },
  { how: "stuck", name: "Stuck" },
  { how: "done", name: "Done!" },
];
export interface Goal {
  id: string;
  text: string;
  checks: Record<string, { how: How; note: string }>; // by month, "2027-02"
}
export interface Board {
  v: 1;
  list: Goal[];
}

export const MONTHS = Array.from({ length: 12 }, (_, i) => `${YEAR}-${String(i + 1).padStart(2, "0")}`);
export const monthName = (m: string, month: "long" | "short" = "long") => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month });

// Whatever was saved, made safe to show.
export function readBoard(x: unknown): Board {
  const list = (x as Partial<Board> | null)?.list;
  return {
    v: 1,
    list: (Array.isArray(list) ? list : [])
      .filter((g) => g && typeof g.id === "string" && typeof g.text === "string")
      .map((g) => ({
        id: g.id,
        text: g.text,
        checks: Object.fromEntries(
          Object.entries(g.checks ?? {})
            .filter(([m, c]) => MONTHS.includes(m) && HOWS.some(({ how }) => how === c?.how))
            .map(([m, c]) => [m, { how: c.how, note: String(c.note ?? "") }])
        ),
      })),
  };
}
export const doneIn = (g: Goal) => MONTHS.find((m) => g.checks[m]?.how === "done") ?? null;

// The squad asks in the last week of a month.
export const askMonth = (day: string) => (MONTHS.includes(day.slice(0, 7)) && Number(day.slice(8)) >= 25 ? day.slice(0, 7) : null);
export const unanswered = (x: unknown, month: string) => readBoard(x).list.filter((g) => !doneIn(g) && !g.checks[month]);
