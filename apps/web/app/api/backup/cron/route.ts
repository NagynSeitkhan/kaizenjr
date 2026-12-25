import { NextResponse } from "next/server";
import { sendBackup } from "@/lib/backup";
import { sendPostcard } from "@/lib/postcard";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Called by Vercel every evening (vercel.json), but each of the two only sends
// something once a week. Asking daily means a failed one is tried again the next
// day. Public in middleware.ts because Vercel has no login cookie. That's fine:
// both only ever go to your own chat, and calling this more often sends nothing.
export async function GET() {
  const attempt = async (name: string, send: () => Promise<boolean>) => {
    try {
      return await send();
    } catch (err) {
      console.error(`[${name}] failed:`, err instanceof Error ? err.message : err);
      return null;
    }
  };
  const postcard = await attempt("postcard", sendPostcard);
  const sent = await attempt("backup", sendBackup);
  return NextResponse.json({ ok: sent !== null && postcard !== null, sent, postcard }, { status: sent === null || postcard === null ? 500 : 200 });
}
