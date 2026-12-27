import { NextRequest, NextResponse } from "next/server";
import { isClient, startLogin } from "@/lib/spotify";

// Off to Spotify's own login page. The cookie is how the way back knows it's still you.
export async function POST(req: NextRequest) {
  const client = String((await req.formData()).get("client") ?? "").trim();
  if (!isClient(client)) return NextResponse.redirect(new URL("/settings?spotify=id#spotify", req.url), 303);
  const { url, cookie } = await startLogin(client, req.nextUrl.origin);
  const res = NextResponse.redirect(url, 303);
  res.cookies.set("spotify_login", cookie, { httpOnly: true, secure: req.nextUrl.protocol === "https:", sameSite: "lax", path: "/api/spotify", maxAge: 600 });
  return res;
}
