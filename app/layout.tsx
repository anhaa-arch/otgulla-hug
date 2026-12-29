import type { Metadata, Viewport } from "next";
import { Quicksand, Nunito, Caveat } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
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
    <html lang="mn" className={`${quicksand.variable} ${nunito.variable} ${caveat.variable}`}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
