"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "@/lib/stage";

const NEWS: Record<string, string> = {
  on: "Spotify is connected.", off: "Spotify is disconnected, and its keys are deleted here.", cancel: "You pressed Cancel on Spotify, so nothing changed.", id: "That doesn’t look like a Client ID. It’s 32 letters and numbers.",
  again: "Spotify couldn’t connect. Check that the Client ID and the Redirect URI are exactly right, then try again.",
};
export function SpotifyPanel({ client, connected, problem, ends, soon, news }: { client: string | null; connected: boolean; problem: string | null; ends: string | null; soon: boolean; news?: string }) {
  const [home, setHome] = useState("");
  useEffect(() => setHome(window.location.origin), []);
  const back = `${home}/api/spotify/callback`;
  return (
    <section className="panel" aria-labelledby="spotify">
      <h2 id="spotify">Spotify</h2>
      {news && NEWS[news] && <p role="status">{NEWS[news]}</p>}
      <p className="sub">The squad dances to what you’re listening to, and you see your top songs. It can only read. It can’t play, change or save anything.</p>
      {connected ? (
        <>
          <p>
            Connected. <Link href="/music">Go to the dance floor</Link>.
          </p>
          <p className="sub">{soon ? `Spotify ends it on ${ends}, so connect it again now.` : `Spotify asks for a new login every 6 months, so it works until ${ends}.`}</p>
          <div className="row">
            {soon && client && (
              <form method="POST" action="/api/spotify/connect">
                <button className="btn" name="client" value={client}>
                  Connect again
                </button>
              </form>
            )}
            <form method="POST" action="/api/spotify/off">
              <button className="btn plain">Disconnect</button>
            </form>
          </div>
        </>
      ) : (
        <>
          {problem && <p className="wrong">{problem}</p>}
          <details className="fold" open={!client || undefined}>
            <summary>How to get a Client ID</summary>
            <ol className="steps">
              <li>
                Open <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer">Spotify’s page for apps</a>, log in with your own account and choose “Create app”. You need Premium.
              </li>
              <li>Any name and description work, like “Squad radio”. The name can’t have “Spotify” in it.</li>
              <li>
                Paste this as the Redirect URI:
                <code className="copy-line">{home ? back : "..."}</code>
                <button
                  className="link"
                  disabled={!home}
                  onClick={() =>
                    navigator.clipboard.writeText(back).then(
                      () => toast("Copied."),
                      () => toast("Couldn’t copy. Select the address and copy it yourself.")
                    )
                  }
                >
                  Copy it
                </button>
              </li>
              <li>If it asks which API, choose Web API. Then save.</li>
              <li>Copy the Client ID and paste it below. Leave the client secret there, it isn’t needed.</li>
            </ol>
          </details>
          <form method="POST" action="/api/spotify/connect" className="line-form">
            <label className="wide">
              Client ID
              <input className="field" name="client" defaultValue={client ?? ""} autoComplete="off" spellCheck={false} required />
            </label>
            <button className="btn">Connect Spotify</button>
          </form>
        </>
      )}
    </section>
  );
}
