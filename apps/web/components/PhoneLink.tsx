"use client";

import { useEffect, useState } from "react";
import { toast } from "@/lib/stage";
import { widgetScript } from "@/lib/widget-script";

// Copies one of your private links, or the widget with the link already in it.
export function PhoneLink({ secret, what, children }: { secret: string; what: "sleep" | "wake" | "widget" | "steps" | "pay"; children: string }) {
  const [home, setHome] = useState("");
  const [byHand, setByHand] = useState(false);
  useEffect(() => setHome(window.location.origin), []);
  const link = `${home}/api/phone/${secret}/${what}`;
  const text = what === "widget" ? widgetScript(link, home) : link;
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied. Now paste it on your iPhone.");
    } catch {
      setByHand(true); // this browser doesn't allow it
    }
  }
  return (
    <>
      <button className="btn" onClick={copy} disabled={!home}>
        {children}
      </button>
      {byHand && <textarea className="field" readOnly rows={3} value={text} aria-label="Select all of this and copy it" onFocus={(e) => e.currentTarget.select()} autoFocus />}
    </>
  );
}
