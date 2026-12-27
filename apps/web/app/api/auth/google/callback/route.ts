import { NextRequest, NextResponse } from "next/server";
import { storeTokensFromCode } from "@course-dashboard/shared";
import { secureCompare } from "@/lib/session";

export async function GET(req: NextRequest) {
  const back = (query: string) => {
    const res = NextResponse.redirect(new URL(`/settings?${query}`, req.url));
    res.cookies.set("google_login", "", { path: "/api/auth/google", maxAge: 0 });
    return res;
  };
  const q = req.nextUrl.searchParams;
  const state = req.cookies.get("google_login")?.value;
  if (!state || !secureCompare(q.get("state") ?? "", state)) return back("googleError=Start again from Settings");
  const code = q.get("code");
  if (!code) return back("googleError=missing_code");
  try {
    await storeTokensFromCode(code);
    return back("googleConnected=1");
  } catch (err) {
    return back(`googleError=${encodeURIComponent(err instanceof Error ? err.message : "unknown_error")}`);
  }
}
