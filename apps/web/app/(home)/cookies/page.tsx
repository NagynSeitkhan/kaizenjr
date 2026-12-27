import { CookieBook } from "@/components/Cookie";
import { Scene } from "@/components/Scene";
import { COOKIE, readCookies } from "@/lib/cookies";
import { getSave } from "@/lib/saves";

export const dynamic = "force-dynamic";

export default async function CookiesPage() {
  return (
    <>
      <Scene title="Old fortunes" sub="Bun bakes them. Nobody checks them." />
      <main className="wrap stack">
        <CookieBook first={await getSave(COOKIE, readCookies)} />
      </main>
    </>
  );
}
