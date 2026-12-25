"use client";

import { GOALS, readBoard, type Board } from "@/lib/goals";
import { useSave, type Saved } from "@/lib/useSave";

export type SavedBoard = Saved<Board>;
export function useBoard(first: SavedBoard) {
  const { value: board, change, problem } = useSave(GOALS, readBoard, first);
  return { board, change, problem };
}

export const setCheck = (id: string, month: string, check: Board["list"][number]["checks"][string] | null) => (b: Board): Board => ({
  ...b,
  list: b.list.map((g) => {
    if (g.id !== id) return g;
    const checks = { ...g.checks };
    if (check) checks[month] = check;
    else delete checks[month];
    return { ...g, checks };
  }),
});
