import { NextResponse } from "next/server";
import { backupName, makeBackup } from "@/lib/backup";

export const dynamic = "force-dynamic";

// Protected by middleware like every other non-public route. Without pictures,
// which would make the answer bigger than Vercel allows. The one on Telegram
// has them.
export async function GET() {
  return new NextResponse(await makeBackup({ pictures: false }), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${backupName()}"` },
  });
}
