import { cache } from "react";
import { prisma } from "@course-dashboard/db";

export const LOOKS = { pixel: "Pixel heroes", bunny: "Bunny", garden: "Garden", concert: "Concert", y2k: "Y2K", brutal: "Brutal" } as const;
export type Look = keyof typeof LOOKS;
export const isLook = (x: unknown): x is Look => typeof x === "string" && Object.hasOwn(LOOKS, x);

// The layouts use this, and a crash there takes down every page. So a database
// hiccup must never be fatal: worst case, one request shows the default look.
export const getLook = cache(async () => {
  let rows: { key: string; value: string }[] = [];
  try {
    rows = await prisma.setting.findMany({ where: { key: { in: ["look", "lookBefore", "brutalCover", "skyPicture", "backgroundUrl", "biasCrown"] } } });
  } catch {}
  const get = (key: string) => rows.find((r) => r.key === key)?.value ?? null;
  const look = get("look");
  const before = get("lookBefore");
  const backgroundUrl = get("backgroundUrl");
  return {
    look: isLook(look) ? look : ("pixel" as Look),
    before: isLook(before) && before !== "brutal" ? before : ("pixel" as Look), // what comes back after the brutal one
    cover: get("brutalCover") !== "off", // the brutal one covers private things
    backgroundUrl,
    crown: get("biasCrown") !== "off", // what the bias of the day wears
    skyPicture: get("skyPicture") === "on" ? backgroundUrl : null,
  };
});

export const cssUrl = (url: string) => `url("${url.replace(/["\\\n]/g, encodeURIComponent)}")`;
