import type { Metadata, Viewport } from "next";
import { Quicksand, Nunito, Caveat, Cormorant_Garamond, Montserrat } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { NewYearCelebration } from "@/components/NewYearCelebration";
import { APP_NAME, TAGLINE } from "@/lib/constants";

const quicksand = Quicksand({
  subsets: ["latin"],
  variable: "--font-quicksand",
  weight: ["400", "500", "600", "700"],
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  weight: ["400", "600", "700", "800"],
});

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  weight: ["500", "600", "700"],
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"],
  variable: "--font-cormorant",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const montserrat = Montserrat({
  subsets: ["latin", "cyrillic"],
  variable: "--font-montserrat",
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: `${APP_NAME} ♡ ${TAGLINE}`,
  description: "A little universe made for two.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#292747",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="mn"
      className={`${quicksand.variable} ${nunito.variable} ${caveat.variable} ${cormorant.variable} ${montserrat.variable}`}
    >
      <body>
        <NewYearCelebration>
          <AppShell>{children}</AppShell>
        </NewYearCelebration>
      </body>
    </html>
  );
}
