import { NextRequest } from "next/server";
import { SESSION_COOKIE, expectedSessionToken, secureCompare } from "@/lib/session";
import { redirectAfterAction } from "@/lib/redirect";
import { countTry, forgetTries } from "@/lib/login";

export async function POST(req: NextRequest) {
  const minutes = await countTry(req.headers);
  if (minutes) return redirectAfterAction(new URL(`/login?wait=${minutes}`, req.url));

  const formData = await req.formData();
  const password = String(formData.get("password") ?? "");
  const expected = process.env.DASHBOARD_PASSWORD ?? "";

  if (!expected || !secureCompare(password, expected)) {
    return redirectAfterAction(new URL("/login?error=1", req.url));
  }

  await forgetTries(req.headers);
  const res = redirectAfterAction(new URL("/", req.url));
  res.cookies.set(SESSION_COOKIE, await expectedSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
