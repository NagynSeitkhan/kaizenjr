import { store } from "@/lib/stage";

// The windows of the Y2K look that you closed or made small. They come back when you
// reload, except the ones from Today: closing those takes the box off the page for good.
export interface Gone {
  id: string;
  path: string;
  css: string; // how to find it on the page
  name: string;
  how: "small" | "trash";
  box?: string; // a box of Today (lib/boxes.ts), which isn't on the page any more
}
export const goneStore = store<Gone[]>([]);
export const restore = (test: (g: Gone) => boolean) => {
  // On another page a box of Today can't come back, so it stays in the trash.
  const now = (g: Gone) => test(g) && (!g.box || !!onToday.show);
  const back = goneStore.get().filter(now);
  goneStore.set(goneStore.get().filter((g) => !now(g)));
  for (const g of back) if (g.box) onToday.show?.(g.box, true);
};
// From TodayBoxes, while it's on the page.
export const onToday: { show: ((box: string, on: boolean) => void) | null } = { show: null };
