import { NextRequest } from "next/server";
import { forgetPhone, newPhoneKey } from "@/lib/phone";
import { redirectAfterAction } from "@/lib/redirect";

export async function POST(req: NextRequest) {
  const todo = (await req.formData()).get("do");
  if (todo === "new") await newPhoneKey();
  if (todo === "off") await forgetPhone();
  return redirectAfterAction(new URL("/settings?saved=phone#phone", req.url));
}
