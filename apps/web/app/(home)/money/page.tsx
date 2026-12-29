import { Cover } from "@/components/Brutal";
import { MoneyPage } from "@/components/Money";
import { Scene } from "@/components/Scene";
import { CHAT, readChat } from "@/lib/chat";
import { getPhone } from "@/lib/phone";
import { getSave } from "@/lib/saves";
import { MONEY, readMoney } from "@/lib/spending";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [first, chat, phone] = await Promise.all([getSave(MONEY, readMoney), getSave(CHAT, readChat), getPhone()]);
  return (
    <>
      <Scene title="Money" sub="Bun judges, nobody else sees it." />
      <main className="wrap stack">
        <Cover what="Money is covered.">
          <MoneyPage first={first} names={chat.value.names} phone={!!phone.pay} kaspi={!!phone.kaspi} bank={!!phone.bank} />
        </Cover>
      </main>
    </>
  );
}
