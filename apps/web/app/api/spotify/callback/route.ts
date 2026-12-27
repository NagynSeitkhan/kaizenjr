import { NextRequest, NextResponse } from "next/server";
import { secureCompare } from "@/lib/session";
import { finishLogin } from "@/lib/spotify";

export async function GET(req: NextRequest) {
  const back = (how: string) => {
    const res = NextResponse.redirect(new URL(`/settings?spotify=${how}#spotify`, req.url), 303);
    res.cookies.set("spotify_login", "", { path: "/api/spotify", maxAge: 0 });
    return res;
  };
  const q = req.nextUrl.searchParams;
  const [state, verifier] = (req.cookies.get("spotify_login")?.value ?? "").split(".");
  if (!state || !verifier || !secureCompare(q.get("state") ?? "", state)) return back("again");
  const code = q.get("code");
  if (!code) return back(q.get("error") === "access_denied" ? "cancel" : "again");
  try {
    await finishLogin(code, verifier, req.nextUrl.origin);
    return back("on");
  } catch (err) {
    console.error("[spotify] login:", err instanceof Error ? err.message : "failed");
    return back("again");
  }
}
