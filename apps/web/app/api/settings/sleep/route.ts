import { NextRequest } from "next/server";
import { petChanged } from "@/lib/live";
import { redirectAfterAction } from "@/lib/redirect";
import { setUsual } from "@/lib/sleep";

export async function POST(req: NextRequest) {
  await setUsual(Number((await req.formData()).get("usual")));
  petChanged(); // the widget shows your sleep
  return redirectAfterAction(new URL("/settings?saved=sleep#phone", req.url));
}
