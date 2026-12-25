"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Checks Moodle in the background so the page itself never waits for it, then
// shows the new deadlines without a reload.
export function MoodleRefresh() {
  const router = useRouter();
  useEffect(() => {
    fetch("/api/moodle/sync", { method: "POST" })
      .then((r) => r.json())
      .then((r: { checked: boolean }) => r.checked && router.refresh())
      .catch(() => undefined);
  }, [router]);
  return null;
}
