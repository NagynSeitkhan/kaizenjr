"use client";

import Link from "next/link";
import { Avatar, memberOf } from "@/components/Face";
import { useDash } from "@/components/Dash";
import { ReportsPanel } from "@/components/Reports";
import { MissionLine } from "@/components/ChatRoom";
import { useChat } from "@/components/useChat";
import { YOU, type ChatSave, type Facts } from "@/lib/chat";
import type { Saved } from "@/lib/useSave";

// The end of the group chat, on the front page.
export function ChatPanel({ facts: start, first }: { facts: Facts; first: Saved<ChatSave> }) {
  const { brutal } = useDash();
  const chat = useChat(start, first);
  const { waiting, value, members, name, tell } = chat;
  const news = waiting.flatMap((t) => t.lines);
  const lines = news.length ? news.slice(0, 2) : (value.log.at(-1)?.lines.slice(-2) ?? []);
  if (brutal) return <ReportsPanel facts={start} />;
  return (
    <section className="panel chat-peek" aria-labelledby="chatH">
      <div className="panel-head">
        <h2 id="chatH">Squad chat</h2>
        <Link href="/chat">{news.length ? `Read ${news.length} new` : "Open chat"}</Link>
      </div>
      <div className="panel-body">
      {members.length > 0 && (
        <>
          <MissionLine chat={chat} />
          <ul className="peek">
            {lines.map((l, i) => (
              <li key={i}>
                {l.by !== YOU && <Avatar member={memberOf(members, l.by)} />}
                <p>
                  <b>{l.by === YOU ? "You" : name(l.by)}</b> {tell(l.text)}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
      </div>
    </section>
  );
}
