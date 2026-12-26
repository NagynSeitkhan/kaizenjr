import { NextRequest } from "next/server";
import { prisma } from "@course-dashboard/db";
import { redirectAfterAction } from "@/lib/redirect";

// Does the bias of the day wear a crown?
export async function POST(req: NextRequest) {
  const value = (await req.formData()).get("crown") === "off" ? "off" : "on";
  await prisma.setting.upsert({ where: { key: "biasCrown" }, create: { key: "biasCrown", value }, update: { value } });
  return redirectAfterAction(new URL("/chat", req.url));
}
