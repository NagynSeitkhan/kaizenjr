"use client";

import { useEffect } from "react";
import { toast } from "@/lib/stage";

// "Task added." and the like, after a form sends you back here. Also cleans the
// address, so a reload doesn't say it again.
const MESSAGES = ["added", "quickAdded", "saved", "googleConnected", "deleted", "updated", "reminded", "restored", "purged"];

export function Notice({ text }: { text: string }) {
  useEffect(() => {
    toast(text);
    const url = new URL(window.location.href);
    MESSAGES.forEach((m) => url.searchParams.delete(m));
    window.history.replaceState(null, "", url.pathname + url.search);
  }, [text]);
  return null;
}
