"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCheck, Heart, Wifi, WifiOff } from "lucide-react";
import { useInteractions, usePresence } from "@/hooks/useCloud";
import { useCouple } from "@/components/CoupleProvider";
import { INTERACTION_LABELS } from "@/lib/constants";
import type { InteractionType } from "@/lib/supabase/database.types";
import { formatDateTime, timeAgo } from "@/lib/utils";
import { sounds } from "@/lib/sound";

const ACTIONS: {
  kind: InteractionType;
  emoji: string;
  label: string;
  desc: string;
  sound: "hug" | "kiss" | "love" | "goodnight" | "pop";
  big?: boolean;
}[] = [
  { kind: "hug", emoji: "🤗", label: "Тэврэлт", desc: "Чамайг тэврэхийг хүсэж байна", sound: "hug", big: true },
  { kind: "love", emoji: "❤️", label: "Хайртай", desc: "Энгийн, гүнзгий", sound: "love" },
  { kind: "kiss", emoji: "💋", label: "Үнсэлт", desc: "Шууд л явуулна", sound: "kiss" },
  { kind: "iloveyou", emoji: "💗", label: "Чамдаа хайртай шүү", desc: "Хамгийн чухал үг", sound: "love" },
  { kind: "missyou", emoji: "🥺", label: "Санаж байна", desc: "Хоёрынхоор дунд", sound: "love" },
  { kind: "goodnight", emoji: "🌙", label: "Сайхан амраарай", desc: "Өнөө шөнө", sound: "goodnight" },
  { kind: "goodmorning", emoji: "☀️", label: "Өглөөний мэнд", desc: "Өглөөний нар", sound: "pop" },
];

const SOUND_MAP: Record<string, keyof typeof sounds> = {
  hug: "hug",
  kiss: "kiss",
  love: "love",
  goodnight: "goodnight",
  pop: "pop",
};

export default function HugPage() {
  const { items, send, markAllRead, unread, senderName, partnerName, partnerId } = useInteractions();
  const { partner, member, configured } = useCouple();
  const { isOnline } = usePresence();
  const [burst, setBurst] = useState<{ id: number; emoji: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "week">("all");

  const partnerOnline = isOnline(partnerId);
  const memberNames = useMemo(() => {
    const map = new Map<string, string>();
    if (member) map.set(member.user_id, member.display_name);
    if (partner) map.set(partner.user_id, partner.display_name);
    return map;
  }, [member, partner]);

  const shown = useMemo(() => {
    const now = Date.now();
    const day = 86400000;
    return items.filter((i) => {
      if (filter === "unread" && i.read) return false;
      if (dateFilter === "today" && now - i.createdAt > day) return false;
      if (dateFilter === "week" && now - i.createdAt > 7 * day) return false;
      return true;
    });
  }, [items, filter, dateFilter]);

  const doSend = async (kind: InteractionType, emoji: string, soundKey: string) => {
    await send(kind);
    sounds[SOUND_MAP[soundKey] ?? "pop"]();
    setBurst({ id: Date.now(), emoji });
    setTimeout(() => setBurst(null), 1400);
    const meta = INTERACTION_LABELS[kind];
    setToast(`${meta.notify} — ${senderName ?? "Чи"}`);
    setTimeout(() => setToast(null), 2600);
  };

  return (
    <div className="space-y-6">
      <header className="text-center">
        <h1 className="text-2xl font-extrabold sm:text-3xl">🤗 Тэврэлт ба хайр</h1>
        <p className="mt-1 text-sm text-night/60">
          {senderName ?? "Чи"} ↔ {partnerName ?? "Тэр"}
          {configured && partner && (
            <span className={`ml-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
              partnerOnline ? "bg-emerald-100 text-emerald-700" : "bg-night/10 text-night/50"
            }`}>
              {partnerOnline ? <Wifi size={10} /> : <WifiOff size={10} />}
              {partnerOnline ? "Онлайн" : "Офлайн"}
            </span>
          )}
        </p>
      </header>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {ACTIONS.map((a) => (
          <motion.button
            key={a.kind}
            whileTap={{ scale: 0.92 }}
            onClick={() => void doSend(a.kind, a.emoji, a.sound)}
            className={`card group flex flex-col items-center gap-1.5 py-6 transition-transform hover:scale-[1.04] ${
              a.big ? "col-span-2 bg-gradient-to-br from-lavender-light/70 to-blush/60 sm:col-span-1" : ""
            }`}
          >
            <motion.span
              className="text-4xl"
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, delay: a.kind.length * 0.2 }}
            >
              {a.emoji}
            </motion.span>
            <span className="text-sm font-extrabold">{a.label}</span>
            <span className="text-[11px] text-night/50">{a.desc}</span>
          </motion.button>
        ))}
      </div>

      {/* Heart burst overlay */}
      <AnimatePresence>
        {burst && (
          <motion.div
            key={burst.id}
            className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {[...Array(12)].map((_, i) => (
              <motion.span
                key={i}
                className="absolute text-3xl"
                initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                animate={{
                  x: Math.cos((i / 12) * Math.PI * 2) * (120 + (i % 3) * 60),
                  y: Math.sin((i / 12) * Math.PI * 2) * (120 + (i % 3) * 60),
                  scale: [0, 1.2, 0.8],
                  opacity: [1, 1, 0],
                  rotate: i * 30,
                }}
                transition={{ duration: 1.2, ease: "easeOut" }}
              >
                {i % 2 ? "💗" : "💖"}
              </motion.span>
            ))}
            <motion.span
              className="text-8xl"
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: [0, 1.3, 1], rotate: 0 }}
              transition={{ duration: 0.6 }}
            >
              {burst.emoji}
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 30, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 10, x: "-50%" }}
            className="fixed bottom-20 left-1/2 z-50 flex items-center gap-2 rounded-full bg-night px-5 py-2.5 text-sm font-bold text-cream shadow-glow lg:bottom-8"
          >
            <Bell size={15} /> {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* History */}
      <section className="card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Heart size={18} className="text-blush-deep" />
            Түүх ({items.length})
            {unread > 0 && (
              <span className="rounded-full bg-blush px-2 py-0.5 text-[11px] font-extrabold text-night">
                {unread} шинэ
              </span>
            )}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-full bg-white/60 p-1 text-xs font-bold">
              {(["all", "unread"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => { setFilter(f); sounds.click(); }}
                  className={`rounded-full px-3 py-1 ${filter === f ? "bg-night text-cream" : "text-night/60"}`}
                >
                  {f === "all" ? "Бүгд" : "Уншаагүй"}
                </button>
              ))}
            </div>
            <div className="flex rounded-full bg-white/60 p-1 text-xs font-bold">
              {([["all", "Бүгд"], ["today", "Өнөөдөр"], ["week", "7 хоног"]] as const).map(([f, label]) => (
                <button
                  key={f}
                  onClick={() => { setDateFilter(f); sounds.click(); }}
                  className={`rounded-full px-3 py-1 ${dateFilter === f ? "bg-lavender text-night" : "text-night/60"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button onClick={() => { void markAllRead(); sounds.click(); }} className="btn-ghost !px-3 !py-1.5 text-xs">
              <CheckCheck size={14} /> Бүгдийг уншсан
            </button>
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="py-8 text-center text-sm text-night/50">
            Хайрын түүх байхгүй байна. Дээрх товчлууруудаар эхлээрэй! ♡
          </p>
        ) : (
          <ul className="divide-y divide-lavender/20">
            {shown.map((i) => {
              const meta = INTERACTION_LABELS[i.kind] ?? { label: i.kind, emoji: "💌", notify: "" };
              const who = i.senderId ? memberNames.get(i.senderId) ?? (i.from === "you" ? senderName : partnerName) : i.from === "you" ? senderName : partnerName;
              const to = i.from === "you" ? partnerName : senderName;
              return (
                <li key={i.id} className={`flex items-center gap-3 py-3 ${!i.read ? "bg-lavender-light/40 -mx-2 rounded-xl px-2" : ""}`}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/70 text-lg">
                    {meta.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">
                      {who}
                      <span className="mx-1.5 text-night/40">→</span>
                      {meta.label}
                      {!i.read && <span className="ml-2 inline-block h-2 w-2 rounded-full bg-blush-deep align-middle" />}
                    </p>
                    {i.message && <p className="truncate text-xs text-night/50">{i.message}</p>}
                    <p className="text-[10px] text-night/40">{to}-д</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-night/50">{timeAgo(i.createdAt)}</p>
                    <p className="text-[10px] text-night/35">{formatDateTime(i.createdAt)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
