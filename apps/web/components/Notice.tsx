"use client";

import { useEffect } from "react";
import { toast } from "@/lib/stage";

// "Task added." and the like, after a form sends you back here. Also cleans the
// address, so a reload doesn't say it again.
export function Notice({ text }: { text: string }) {
  useEffect(() => {
    toast(text);
    window.history.replaceState(null, "", window.location.pathname);
  }, [text]);
  return null;
}
