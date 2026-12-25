import type { ReactNode } from "react";
import { cssUrl, getLook } from "@/lib/look";

export const viewport = {
  themeColor: "#0b0d12",
};

export default async function PlainLayout({ children }: { children: ReactNode }) {
  const { backgroundUrl } = await getLook();
  return (
    <div
      style={{
        minHeight: "100vh",
        color: "#e6e8ec",
        colorScheme: "dark",
        background: backgroundUrl
          ? `linear-gradient(rgba(11,13,18,0.85), rgba(11,13,18,0.85)), ${cssUrl(backgroundUrl)} center/cover fixed no-repeat`
          : "#0b0d12",
      }}
    >
      <div style={{ maxWidth: 1080, margin: "0 auto", padding: "24px 16px" }}>{children}</div>
    </div>
  );
}
