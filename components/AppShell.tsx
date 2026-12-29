"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  Gamepad2,
  Gift,
  Heart,
  Home,
  Mail,
  Snowflake,
  ToyBrick,
  User,
} from "lucide-react";
import { AppProvider, useApp } from "@/components/AppContext";
import { CoupleProvider, useCouple } from "@/components/CoupleProvider";
import { FloatingHearts, Starfield } from "@/components/Starfield";
import { APP_NAME, TAGLINE } from "@/lib/constants";
import { setSoundEnabled } from "@/lib/sound";

const NAV = [
  { href: "/", label: "Нүүр", icon: Home },
  { href: "/teddy", label: "Мишмүүд", icon: ToyBrick },
  { href: "/hug", label: "Тэврэлт", icon: Heart },
  { href: "/games", label: "Тоглоом", icon: Gamepad2 },
  { href: "/letters", label: "Захидал", icon: Mail },
  { href: "/christmas", label: "Цагаан", icon: Snowflake },
  { href: "/profile", label: "Профайл", icon: User },
];

const BARE_PATHS = ["/login", "/signup", "/forgot-password", "/reset-password", "/onboarding"];

function ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { settings } = useApp();
  const { configured, loading, user, coupleId, member, partner } = useCouple();

  const isChristmas = pathname.startsWith("/christmas");
  const isBare = BARE_PATHS.some((p) => pathname.startsWith(p));

  useEffect(() => {
    setSoundEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  useEffect(() => {
    document.body.classList.remove("theme-blush", "theme-night");
    if (settings.theme !== "moonlight") {
      document.body.classList.add(`theme-${settings.theme}`);
    }
    return () => document.body.classList.remove("theme-blush", "theme-night");
  }, [settings.theme]);

  // couple-mode routing guards
  useEffect(() => {
    if (!configured || loading || isBare) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!coupleId && !pathname.startsWith("/onboarding")) {
      router.replace("/onboarding");
    }
  }, [configured, loading, user, coupleId, isBare, pathname, router]);

  if (configured && loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <motion.div
          className="h-14 w-14 rounded-full border-4 border-lavender border-t-transparent"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        />
      </div>
    );
  }

  if (isBare) {
    return (
      <div className="relative min-h-screen">
        <Starfield />
        <FloatingHearts count={6} />
        <main className="relative z-10">{children}</main>
      </div>
    );
  }

  // cloud mode but not joined yet → onboarding only
  if (configured && user && !coupleId) {
    return (
      <div className="relative min-h-screen">
        <Starfield />
        <main className="relative z-10 flex min-h-screen items-center justify-center p-4">
          {children}
        </main>
      </div>
    );
  }

  const yourName = member?.display_name ?? settings.yourName;
  const partnerName = partner?.display_name ?? settings.partnerName;
  const yourAvatar = member?.avatar ?? settings.yourAvatar;
  const partnerAvatar = partner?.avatar ?? settings.partnerAvatar;

  return (
    <div className={`relative min-h-screen ${isChristmas ? "christmas-scope" : ""}`}>
      {!isChristmas && <Starfield />}
      {!isChristmas && settings.showFloatingHearts && <FloatingHearts />}

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-lavender/30 bg-white/40 backdrop-blur-xl lg:flex">
        <Link href="/" className="flex flex-col items-center gap-1 px-6 py-8">
          <motion.span
            className="text-3xl"
            animate={{ scale: [1, 1.12, 1] }}
            transition={{ duration: 2.4, repeat: Infinity }}
          >
            ♡
          </motion.span>
          <span className="text-lg font-extrabold tracking-wide">{APP_NAME}</span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-night/50">
            {TAGLINE}
          </span>
        </Link>

        <nav className="flex-1 space-y-1 px-3">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-semibold transition-all ${
                  active ? "navlink-active shadow-sm" : "text-night/60 hover:bg-white/50 hover:text-night"
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="px-6 pb-8 text-center">
          <p className="text-lg">
            {yourAvatar} <span className="text-blush-deep">♡</span> {partnerAvatar}
          </p>
          <p className="font-hand text-2xl text-lavender-deep">
            {yourName} ↔ {partnerName}
          </p>
        </div>
      </aside>

      {/* Main */}
      <main className="relative z-10 pb-24 lg:pl-64 lg:pb-8">
        <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-10">{children}</div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex overflow-x-auto border-t border-lavender/30 bg-white/70 backdrop-blur-xl no-scrollbar lg:hidden">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-w-[62px] flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-bold transition-colors ${
                active ? "text-lavender-deep" : "text-night/50"
              }`}
            >
              <Icon size={19} className={active ? "text-blush-deep" : ""} />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <CoupleProvider>
        <ShellInner>{children}</ShellInner>
      </CoupleProvider>
    </AppProvider>
  );
}
