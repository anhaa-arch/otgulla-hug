"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Gamepad2,
  Gift,
  Heart,
  Mail,
  Moon,
  Sparkles,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useApp } from "@/components/AppContext";
import { useCouple } from "@/components/CoupleProvider";
import { useActivity, useBears, useInteractions, useLetters, usePresence } from "@/hooks/useCloud";
import { TeddyBear } from "@/components/TeddyBear";
import { TIMEZONES } from "@/lib/constants";
import { formatDateInZone, formatTimeInZone, timeAgo } from "@/lib/utils";
import { sounds } from "@/lib/sound";
import { isSupabaseConfigured } from "@/lib/config";

function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export default function HomePage() {
  const { settings } = useApp();
  const { configured, member, partner } = useCouple();
  const now = useNow();
  const { bears } = useBears();
  const { items: activities } = useActivity();
  const { send: sendInteraction, unread: unreadHugs, partnerId } = useInteractions();
  const { unreadIncoming: unreadLetters } = useLetters();
  const { isOnline } = usePresence();
  const [pulse, setPulse] = useState<"hug" | "kiss" | null>(null);

  const yourName = member?.display_name ?? settings.yourName;
  const partnerName = partner?.display_name ?? settings.partnerName;
  const yourAvatar = member?.avatar ?? settings.yourAvatar;
  const partnerAvatar = partner?.avatar ?? settings.partnerAvatar;
  const partnerOnline = isOnline(partnerId);
  const totalUnread = unreadLetters + unreadHugs;

  const quickAction = (kind: "hug" | "kiss") => {
    void sendInteraction(kind);
    sounds[kind === "kiss" ? "kiss" : "hug"]();
    setPulse(kind);
    setTimeout(() => setPulse(null), 1200);
  };

  return (
    <div className="space-y-8">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="card relative overflow-hidden"
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-lavender-light/60 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-14 -left-10 h-48 w-48 rounded-full bg-blush/60 blur-3xl" />

        <div className="relative flex flex-col items-center gap-6 text-center sm:flex-row sm:items-center sm:text-left">
          <motion.div
            className="text-6xl"
            animate={{ rotate: [0, 10, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
          >
            {yourAvatar} <span className="text-blush-deep">♡</span> {partnerAvatar}
          </motion.div>
          <div className="flex-1">
            <h1 className="text-2xl font-extrabold sm:text-3xl">
              Сайн уу, {partnerName}? ♡
            </h1>
            <p className="mt-1 text-sm text-night/60">
              {yourName} ↔ {partnerName} — өнөөдөр чамд зориулсан жаахан хайр энд байна.
            </p>
            <p className="mt-1 text-xs uppercase tracking-[0.25em] text-lavender-deep/70">
              A LITTLE UNIVERSE MADE FOR TWO
            </p>
            {configured && partner && (
              <p className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                partnerOnline ? "bg-emerald-100 text-emerald-700" : "bg-night/10 text-night/50"
              }`}>
                {partnerOnline ? <Wifi size={11} /> : <WifiOff size={11} />}
                {partnerName} {partnerOnline ? "онлайн" : "офлайн"}
              </p>
            )}
            {totalUnread > 0 && (
              <Link href="/letters" className="ml-2 inline-flex items-center gap-1 rounded-full bg-blush px-3 py-1 text-[11px] font-extrabold text-night">
                <Mail size={11} /> {totalUnread} шинэ
              </Link>
            )}
          </div>
          <div className="glass rounded-2xl px-5 py-4 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-night/50">Өнөөдөр</p>
            <p className="text-lg font-extrabold">
              {now ? formatDateInZone(TIMEZONES.mongolia, now) : "—"}
            </p>
          </div>
        </div>
      </motion.section>

      {/* Clocks + Bears */}
      <div className="grid gap-5 lg:grid-cols-5">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="glass flex items-center gap-4 rounded-3xl p-5 lg:col-span-2"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lavender-light text-xl">{yourAvatar}</div>
          <div>
            <p className="text-sm font-bold">Монгол — {settings.yourLocation}</p>
            <p className="font-hand text-3xl text-night/80 tabular-nums">
              {now ? formatTimeInZone(TIMEZONES.mongolia, now) : "--:--"}
            </p>
          </div>
          <Clock size={18} className="ml-auto text-lavender-deep" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
          className="glass flex items-center gap-4 rounded-3xl p-5 lg:col-span-2"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blush text-xl">{partnerAvatar}</div>
          <div>
            <p className="text-sm font-bold">Солонгос — {settings.partnerLocation}</p>
            <p className="font-hand text-3xl text-night/80 tabular-nums">
              {now ? formatTimeInZone(TIMEZONES.seoul, now) : "--:--"}
            </p>
          </div>
          <Moon size={18} className="ml-auto text-blush-deep" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass flex items-center justify-around rounded-3xl p-4 lg:col-span-1"
        >
          <div className="text-center">
            <TeddyBear config={bears.yours} size={86} />
            <p className="mt-1 text-xs font-bold text-night/70">{bears.yours.name}</p>
          </div>
          <motion.span
            className="text-2xl text-blush-deep"
            animate={{ scale: [1, 1.25, 1] }}
            transition={{ duration: 1.8, repeat: Infinity }}
          >
            ♡
          </motion.span>
          <div className="text-center">
            <TeddyBear config={bears.partner} size={86} mood="blushing" />
            <p className="mt-1 text-xs font-bold text-night/70">{bears.partner.name}</p>
          </div>
        </motion.div>
      </div>

      {/* Quick actions */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.26 }}
        className="grid gap-4 sm:grid-cols-3"
      >
        {[
          { kind: "hug" as const, emoji: "🤗", title: "Тэврэлт", desc: "Шууд л хадгална", ring: "hug" as const },
          { kind: "kiss" as const, emoji: "💋", title: "Үнсэлт", desc: "Шууд л явуулна", ring: "kiss" as const },
          { kind: "iloveyou" as const, emoji: "💗", title: "Чамдаа хайртай шүү", desc: "Хамгийн чухал үг", ring: null },
        ].map((a) => (
          <button
            key={a.kind}
            onClick={() => {
              void sendInteraction(a.kind);
              sounds[a.kind === "kiss" ? "kiss" : "love"]();
              if (a.ring) {
                setPulse(a.ring);
                setTimeout(() => setPulse(null), 1200);
              }
            }}
            className={`card group flex items-center justify-between transition-transform hover:scale-[1.02] ${pulse === a.ring ? "ring-4 ring-lavender/60" : ""}`}
          >
            <div className="text-left">
              <p className="text-lg font-extrabold">{a.emoji} {a.title}</p>
              <p className="text-xs text-night/50">{a.desc}</p>
            </div>
            <span className="text-2xl transition-transform group-hover:scale-125">♡</span>
          </button>
        ))}
      </motion.section>

      {/* Recent activity + shortcuts */}
      <div className="grid gap-5 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32 }}
          className="card"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <Sparkles size={18} className="text-lavender-deep" />
              Сүүлд хийсэн зүйлс
            </h2>
            <Link href="/hug" className="text-xs font-bold text-lavender-deep hover:underline">
              Бүгдийг харах →
            </Link>
          </div>
          {activities.length === 0 ? (
            <p className="text-sm text-night/50">
              Одоогоор бичлэг байхгүй. Хайр илгээж, тоглоом тоглож эхлээрэй! ♡
            </p>
          ) : (
            <ul className="space-y-2.5">
              {activities.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center gap-3 rounded-xl bg-white/50 px-3 py-2 text-sm">
                  <Heart size={13} className="shrink-0 text-blush-deep" />
                  <span className="flex-1">{a.text}</span>
                  <span className="text-[11px] text-night/40">{timeAgo(a.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.38 }}
          className="grid grid-cols-2 gap-4"
        >
          {[
            { href: "/letters", icon: Mail, title: "Захидал", desc: unreadLetters > 0 ? `${unreadLetters} шинэ` : "Сэтгэлийн үгс", color: "from-blush/40", badge: unreadLetters },
            { href: "/games", icon: Gamepad2, title: "Тоглоомууд", desc: "4 тоглоом", color: "from-lavender-light/60", badge: 0 },
            { href: "/teddy", icon: "🧸", title: "Мишмүүд", desc: "Realtime sync", color: "from-lavender-light/50", badge: 0 },
            { href: "/christmas", icon: Gift, title: "Цагаан", desc: "Шинэ жил", color: "from-blush/50", badge: 0 },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`card group relative flex flex-col items-center gap-1.5 bg-gradient-to-br ${item.color} to-white/60 text-center transition-transform hover:scale-[1.03]`}
            >
              {item.badge > 0 && (
                <span className="absolute right-3 top-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-blush-deep px-1 text-[10px] font-extrabold text-white">
                  {item.badge}
                </span>
              )}
              <span className="text-2xl transition-transform group-hover:scale-125">
                {typeof item.icon === "string" ? item.icon : <item.icon size={22} className="text-lavender-deep" />}
              </span>
              <p className="text-sm font-extrabold">{item.title}</p>
              <p className="text-[11px] text-night/50">{item.desc}</p>
              <ArrowRight size={14} className="mt-1 text-night/30 transition-transform group-hover:translate-x-1" />
            </Link>
          ))}
        </motion.div>
      </div>

      {!isSupabaseConfigured() && (
        <p className="text-center text-[11px] text-night/40">
          Local горим — Supabase тохируулагдаагүй тул өгөгдөл зөвхөн энэ төхөөрөмжид хадгалагдана.
        </p>
      )}
    </div>
  );
}
