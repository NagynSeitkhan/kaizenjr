import { EssayDesk } from "@/components/EssayDesk";
import { dayKey } from "@/lib/items";
import { getPlan } from "@/lib/pet";

export const dynamic = "force-dynamic";

// The essays themselves live in the browser and sync (lib/essays.ts). The server
// only knows what the study plan says to write today.
export default async function EssaysPage() {
  const plan = await getPlan();
  return <EssayDesk today={plan.writing(dayKey(new Date()))} />;
}
