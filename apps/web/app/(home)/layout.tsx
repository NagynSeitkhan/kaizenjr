import type { ReactNode } from "react";
import { Archivo, Atkinson_Hyperlegible, Black_Han_Sans, Grandstander, Jersey_15, Mochiy_Pop_One, Nunito, Handjet } from "next/font/google";
import { USER_TIMEZONE } from "@course-dashboard/shared";
import { Dash } from "@/components/Dash";
import { cssUrl, getLook } from "@/lib/look";
import { skyColors, sunAt } from "@/lib/sun";
import "./home.css";

// Every page shows the look you chose, so none may be made once at build time.
export const dynamic = "force-dynamic";

// Not preloaded, because each look uses only two of them.
const jersey = Jersey_15({ weight: "400", subsets: ["latin"], display: "swap", preload: false, variable: "--f-jersey" });
const mochiy = Mochiy_Pop_One({ weight: "400", subsets: ["latin"], display: "swap", preload: false, variable: "--f-mochiy" });
const grandstander = Grandstander({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-grandstander" });
const atkinson = Atkinson_Hyperlegible({ weight: ["400", "700"], subsets: ["latin"], display: "swap", preload: false, variable: "--f-atkinson" });
const nunito = Nunito({ subsets: ["latin", "cyrillic"], display: "swap", preload: false, variable: "--f-nunito" });
const hanSans = Black_Han_Sans({ weight: "400", subsets: ["latin"], display: "swap", preload: false, variable: "--f-han" });
const handjet = Handjet({ subsets: ["latin", "cyrillic"], display: "swap", preload: false, variable: "--f-handjet" });
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap", preload: false, variable: "--f-archivo" });
const fonts = [archivo, handjet, jersey, mochiy, grandstander, hanSans, atkinson, nunito].map((f) => f.variable).join(" ");

export async function generateViewport() {
  const { look } = await getLook();
  return { themeColor: skyColors(look, sunAt(Date.now()))?.[0] ?? (look === "brutal" ? "#0a0a0a" : "#070c33") };
}

export default async function HomeLayout({ children }: { children: ReactNode }) {
  const { look, before, cover, skyPicture, crown } = await getLook();
  return (
    <Dash look={look} before={before} cover={cover} crown={crown} picture={skyPicture && cssUrl(skyPicture)} now={Date.now()} timeZone={USER_TIMEZONE} fonts={fonts}>
      {children}
    </Dash>
  );
}
