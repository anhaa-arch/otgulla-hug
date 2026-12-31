"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Gamepad2,
  Gift,
  Heart,
  House,
  Mail,
  Snowflake,
  ToyBrick,
  Menu,
  X,
} from "lucide-react";
import { AppProvider, useApp } from "@/components/AppContext";
import { CoupleProvider } from "@/components/CoupleProvider";
import { FloatingHearts, Starfield } from "@/components/Starfield";
import { APP_NAME } from "@/lib/constants";
import { setSoundEnabled } from "@/lib/sound";

const GAME_NAV = [
  { href: "/house", label: "Гэр", icon: House, color: "bg-amber-100" },
  { href: "/games", label: "Тоглоом", icon: Gamepad2, color: "bg-rose-100" },
  { href: "/gifts", label: "Бэлэг", icon: Gift, color: "bg-pink-100" },
  { href: "/letters", label: "Захидал", icon: Mail, color: "bg-purple-100" },
  { href: "/teddy", label: "Мишмүүд", icon: ToyBrick, color: "bg-orange-100" },
];

function ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { settings } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  const isChristmas = pathname.startsWith("/christmas");
  const isGameRoute = GAME_NAV.some(({ href }) => pathname.startsWith(href)) || pathname === "/hug";
  const isScrollableGameRoute = ["/gifts", "/letters", "/teddy"].some((route) =>
    pathname.startsWith(route)
  );

  useEffect(() => {
    setSoundEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  useEffect(() => {
    document.body.classList.remove("theme-blush", "theme-night", "theme-dark");
    if (settings.theme === "blush") document.body.classList.add("theme-blush");
    if (settings.theme === "night" || settings.theme === "dark") document.body.classList.add("theme-night");
    return () => document.body.classList.remove("theme-blush", "theme-night", "theme-dark");
  }, [settings.theme]);

  const yourAvatar = settings.yourAvatar;
  const partnerAvatar = settings.partnerAvatar;

  // Game-style immersive viewport
  if (isGameRoute) {
    return (
      <div className={`relative min-h-screen overflow-hidden bg-gradient-to-b from-pink-50 via-amber-50 to-teal-50 ${isChristmas ? "christmas-scope" : ""}`}>
        {!isChristmas && <Starfield />}
        {!isChristmas && settings.showFloatingHearts && <FloatingHearts />}

        {/* Game-style top bar */}
        <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 bg-white/80 backdrop-blur-md border-b border-pink-200/50">
          <Link href="/house" className="flex items-center gap-2">
            <motion.span
              className="text-2xl"
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              🏠
            </motion.span>
            <span className="font-hand text-xl text-pink-600">{APP_NAME}</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="text-lg">{yourAvatar}</span>
            <motion.span
              className="text-pink-500"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              ♡
            </motion.span>
            <span className="text-lg">{partnerAvatar}</span>
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-2 rounded-full hover:bg-pink-100 transition-colors"
          >
            {menuOpen ? <X size={24} className="text-pink-600" /> : <Menu size={24} className="text-pink-600" />}
          </button>
        </div>

        {/* Game-style menu overlay */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="fixed top-16 left-4 right-4 z-40 bg-white/95 backdrop-blur-xl rounded-3xl p-4 shadow-2xl border border-pink-200"
            >
              <div className="grid grid-cols-3 gap-3">
                {GAME_NAV.map(({ href, label, icon: Icon, color }) => {
                  const active = pathname.startsWith(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMenuOpen(false)}
                      className={`flex flex-col items-center gap-2 p-3 rounded-2xl transition-all ${
                        active ? `${color} ring-2 ring-pink-400 shadow-lg` : "hover:bg-pink-50"
                      }`}
                    >
                      <Icon size={24} className={active ? "text-pink-600" : "text-gray-500"} />
                      <span className={`text-xs font-bold ${active ? "text-pink-700" : "text-gray-600"}`}>
                        {label}
                      </span>
                    </Link>
                  );
                })}
                <Link
                  href="/hug"
                  onClick={() => setMenuOpen(false)}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-pink-50 transition-all"
                >
                  <Heart size={24} className="text-gray-500" />
                  <span className="text-xs font-bold text-gray-600">Тэврэлт</span>
                </Link>
                <Link
                  href="/christmas"
                  onClick={() => setMenuOpen(false)}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-pink-50 transition-all"
                >
                  <Snowflake size={24} className="text-gray-500" />
                  <span className="text-xs font-bold text-gray-600">Цагаан</span>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Game viewport */}
        <main
          className={`relative z-10 pt-16 h-screen ${
            isScrollableGameRoute ? "overflow-y-auto" : "overflow-hidden"
          }`}
        >
          {children}
        </main>
      </div>
    );
  }

  // Traditional layout for non-game routes (home, etc.)
  return (
    <div className={`relative min-h-screen bg-gradient-to-b from-pink-50 to-amber-50 ${isChristmas ? "christmas-scope" : ""}`}>
      {!isChristmas && <Starfield />}
      {!isChristmas && settings.showFloatingHearts && <FloatingHearts />}

      {/* Simple top nav for non-game routes */}
      <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 bg-white/80 backdrop-blur-md border-b border-pink-200/50">
        <Link href="/" className="flex items-center gap-2">
          <motion.span
            className="text-2xl"
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            ♡
          </motion.span>
          <span className="font-hand text-xl text-pink-600">{APP_NAME}</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="text-lg">{yourAvatar}</span>
          <motion.span
            className="text-pink-500"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            ♡
          </motion.span>
          <span className="text-lg">{partnerAvatar}</span>
        </div>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="p-2 rounded-full hover:bg-pink-100 transition-colors"
        >
          {menuOpen ? <X size={24} className="text-pink-600" /> : <Menu size={24} className="text-pink-600" />}
        </button>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-16 left-4 right-4 z-40 bg-white/95 backdrop-blur-xl rounded-3xl p-4 shadow-2xl border border-pink-200"
          >
            <div className="grid grid-cols-3 gap-3">
              {GAME_NAV.map(({ href, label, icon: Icon, color }) => {
                const active = pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-2xl transition-all ${
                      active ? `${color} ring-2 ring-pink-400 shadow-lg` : "hover:bg-pink-50"
                    }`}
                  >
                    <Icon size={24} className={active ? "text-pink-600" : "text-gray-500"} />
                    <span className={`text-xs font-bold ${active ? "text-pink-700" : "text-gray-600"}`}>
                      {label}
                    </span>
                  </Link>
                );
              })}
              <Link
                href="/hug"
                onClick={() => setMenuOpen(false)}
                className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-pink-50 transition-all"
              >
                <Heart size={24} className="text-gray-500" />
                <span className="text-xs font-bold text-gray-600">Тэврэлт</span>
              </Link>
              <Link
                href="/christmas"
                onClick={() => setMenuOpen(false)}
                className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-pink-50 transition-all"
              >
                <Snowflake size={24} className="text-gray-500" />
                <span className="text-xs font-bold text-gray-600">Цагаан</span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="relative z-10 pt-16 pb-24 px-4">
        <div className="mx-auto max-w-2xl">{children}</div>
      </main>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <CoupleProvider>
      <AppProvider>
        <ShellInner>{children}</ShellInner>
      </AppProvider>
    </CoupleProvider>
  );
}
