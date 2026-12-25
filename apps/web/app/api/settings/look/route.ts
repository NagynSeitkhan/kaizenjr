import { NextRequest } from "next/server";
import { prisma } from "@course-dashboard/db";
import { isLook } from "@/lib/look";
import { redirectAfterAction } from "@/lib/redirect";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const look = formData.get("look");
  const picture = formData.get("skyPicture");
  const save = (key: string, value: string) =>
    prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });

  if (isLook(look)) await save("look", look);
  if (picture === "on" || picture === "off") await save("skyPicture", picture);
  return redirectAfterAction(new URL("/settings?saved=look", req.url));
}
