"use client";

import { useEffect, useState } from "react";
import { NAMES, type App } from "@/lib/apps";
import { toast } from "@/lib/stage";
import { widgetScript } from "@/lib/widget-script";

// Copies one of your private links, or the widget with the link already in it.
export function PhoneLink({ secret, what, children }: { secret: string; what: "sleep" | "wake" | "widget" | "steps" | "pay" | "kaspi" | "bank" | "screenshot" | `${App}-${"open" | "close"}`; children: string }) {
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

// The two links of one app.
export function AppLinks({ secret }: { secret: string }) {
  const [app, setApp] = useState<App>("instagram");
  return (
    <>
      <label>
        App
        <select className="field" value={app} onChange={(e) => setApp(e.target.value as App)}>
          {(Object.keys(NAMES) as App[]).map((a) => (
            <option key={a} value={a}>
              {NAMES[a]}
            </option>
          ))}
        </select>
      </label>
      <div className="row" key={app}>
        <PhoneLink secret={secret} what={`${app}-open`}>
          Copy link for “opened”
        </PhoneLink>
        <PhoneLink secret={secret} what={`${app}-close`}>
          Copy link for “closed”
        </PhoneLink>
      </div>
    </>
  );
}
