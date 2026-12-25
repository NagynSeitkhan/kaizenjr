import { NextRequest } from "next/server";
import { prisma } from "@course-dashboard/db";
import { redirectAfterAction } from "@/lib/redirect";

export async function POST(req: NextRequest) {
  await prisma.setting.deleteMany({ where: { key: { in: ["backgroundUrl", "skyPicture"] } } });
  return redirectAfterAction(new URL("/settings", req.url));
}
