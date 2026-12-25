import { NextRequest } from "next/server";
import { sendBackup } from "@/lib/backup";
import { redirectAfterAction } from "@/lib/redirect";

export const maxDuration = 60;

// The "Send to Telegram" button in Settings.
export async function POST(req: NextRequest) {
  try {
    await sendBackup({ now: true });
    return redirectAfterAction(new URL("/settings?saved=backup", req.url));
  } catch (err) {
    console.error("[backup] failed:", err instanceof Error ? err.message : err);
    return redirectAfterAction(new URL(`/settings?formError=${encodeURIComponent("Telegram didn't take the backup. Try again in a minute.")}`, req.url));
  }
}
