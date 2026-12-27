import { NextRequest } from "next/server";
import { prisma } from "@course-dashboard/db";
import { isLook } from "@/lib/look";
import { redirectAfterAction } from "@/lib/redirect";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const look = formData.get("look");
  const picture = formData.get("skyPicture");
  const cover = formData.get("cover");
  const save = (key: string, value: string) =>
    prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });

  if (look === "brutal") {
    // So the surprise knows which look to come back to.
    const now = await prisma.setting.findUnique({ where: { key: "look" } });
    if (now?.value !== "brutal") await save("lookBefore", now?.value ?? "pixel");
  }
  if (isLook(look)) await save("look", look);
  if (picture === "on" || picture === "off") await save("skyPicture", picture);
  if (cover === "on" || cover === "off") await save("brutalCover", cover);
  return redirectAfterAction(new URL("/settings?saved=look", req.url));
}
