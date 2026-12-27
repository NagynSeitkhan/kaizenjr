// How long you really slept. Sleep Focus only knows when you went to bed, and nobody's
// phone can tell when you fall asleep, so that part is a guess you can correct in the
// morning. The save keeps the time in bed, so another guess counts all nights again.
export const SLEEP = "sleep"; // its row in FunSave
export const USUAL = 60; // minutes until you're asleep
export const GUESSES: [number, string][] = [[15, "Right away"], [30, "In 30 min"], [60, "In an hour"], [90, "In 1.5 hours"], [120, "In 2 hours"], [180, "In 3 hours"]];
export const isGuess = (n: unknown): n is number => GUESSES.some(([m]) => m === n);

export interface Night {
  from: number;
  to: number;
  minutes: number; // in bed, without the time you were up in between
  fell?: number; // minutes until you fell asleep, when you said so
}
export interface SleepLog {
  v: 2;
  since: number; // Sleep Focus is on since then, 0 when it's off
  usual: number;
  nights: Record<string, Night>;
}
export function readSleep(x: unknown): SleepLog {
  const s = (x ?? {}) as Partial<SleepLog>;
  return { v: 2, since: s.since || 0, usual: isGuess(s.usual) ? s.usual : USUAL, nights: s.nights ?? {} };
}
// Never less than half of the time in bed: a short night isn't no night.
export const asleep = (n: Night, usual: number) => Math.max(Math.round(n.minutes / 2), n.minutes - (n.fell ?? usual));

export type Slept = Night & { asleep: number };
export function nightsOf(x: unknown): Record<string, Slept> {
  const { nights, usual } = readSleep(x);
  return Object.fromEntries(Object.entries(nights).filter(([, n]) => n?.to && n.minutes).map(([day, n]) => [day, { ...n, asleep: asleep(n, usual) }]));
}
export const hoursText = (minutes: number) => [Math.floor(minutes / 60) && `${Math.floor(minutes / 60)} h`, (minutes % 60 || minutes < 60) && `${minutes % 60} min`].filter(Boolean).join(" ");
