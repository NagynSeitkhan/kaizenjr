import { NextRequest, NextResponse } from "next/server";
import { getAuthUrl } from "@course-dashboard/shared";

// The cookie is how the way back knows that it's still you, like with Spotify.
export async function GET(req: NextRequest) {
  const state = crypto.randomUUID();
  const res = NextResponse.redirect(getAuthUrl(state));
  res.cookies.set("google_login", state, { httpOnly: true, secure: req.nextUrl.protocol === "https:", sameSite: "lax", path: "/api/auth/google", maxAge: 600 });
  return res;
}
