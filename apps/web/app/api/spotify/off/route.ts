import { NextRequest } from "next/server";
import { redirectAfterAction } from "@/lib/redirect";
import { disconnect } from "@/lib/spotify";

export async function POST(req: NextRequest) {
  await disconnect();
  return redirectAfterAction(new URL("/settings?spotify=off#spotify", req.url));
}
