import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "Course Dashboard",
  icons: {
    icon: [{ url: "/favicon.gif", type: "image/gif" }],
  },
  manifest: "/manifest.json",
};

// Every page is in (home), whose layout adds the look you picked. The brackets
// aren't in the URL. Only the "not found" and error pages use just this.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", lineHeight: 1.55, WebkitFontSmoothing: "antialiased" }}>{children}</body>
    </html>
  );
}
