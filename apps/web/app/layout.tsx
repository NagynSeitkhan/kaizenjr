import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata = {
  title: "Course Dashboard",
  icons: {
    icon: [{ url: "/favicon.gif", type: "image/gif" }],
  },
  manifest: "/manifest.json",
};

// Two kinds of pages share this: (home) is the front page and Settings, in the
// look you picked, and (plain) is everything else. The brackets aren't in the URL.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.className}>
      <body style={{ margin: 0, lineHeight: 1.55, WebkitFontSmoothing: "antialiased" }}>{children}</body>
    </html>
  );
}
