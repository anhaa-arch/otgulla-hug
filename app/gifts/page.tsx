"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Gift as GiftIcon, PartyPopper, Send, Timer } from "lucide-react";
import { useGifts } from "@/hooks/useCloud";
import { useCouple } from "@/components/CoupleProvider";
import { isSupabaseConfigured } from "@/lib/config";
import { sounds } from "@/lib/sound";
import type { Gift } from "@/lib/types";

const GIFT_TYPES: { id: Gift["type"]; label: string; emoji: string; desc: string }[] = [
  { id: "rose", label: "Гэрэл", emoji: "🌹", desc: "Нэг шилтэй гэрэл" },
  { id: "teddy", label: "Мишка", emoji: "🧸", desc: "Жижиг нандин мишка" },
  { id: "cake", label: "Бялуу", emoji: "🍰", desc: "Болзоо бялуу" },
  { id: "letter", label: "Захидал", emoji: "💌", desc: "Хайрын захидал" },
  { id: "stars", label: "Од", emoji: "⭐", desc: "Оддын галаа" },
];

function timeAgo(ts: number) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return "яг одоо";
  if (s < 3600) return `${Math.floor(s / 60)} мин өмнө`;
  if (s < 86400) return `${Math.floor(s / 3600)} цаг өмнө`;
  return `${Math.floor(s / 86400)} өдөр өмнө`;
}

export default function GiftsPage() {
  const configured = isSupabaseConfigured();
  const { user } = useCouple();
  const { received, sent, unreadGifts, send, open, loading } = useGifts();
  const [type, setType] = useState<Gift["type"]>("rose");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [openedId, setOpenedId] = useState<string | null>(null);

  const doSend = async () => {
    setBusy(true);
    const id = await send(type, message.trim());
    setBusy(false);
    if (id) {
      sounds.win();
      setMessage("");
    }
  };

  const doOpen = async (g: Gift) => {
    setOpenedId(g.id);
    sounds.kiss();
    if (!g.openedAt) await open(g.id);
    setTimeout(() => setOpenedId(null), 2600);
  };

  if (!configured) {
    return (
      <div className="card text-center">
        <GiftIcon className="mx-auto text-lavender-deep" size={40} />
        <p className="mt-3 font-bold">Бэлэг илгээх нь серверт холбогдсоны дараа идэвхжинэ.</p>
        <p className="mt-1 text-sm text-night/60">Одоогоор local горимд ажиллахгүй.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold">
          <GiftIcon className="text-lavender-deep" size={26} /> Бэлэгнүүд ♡
        </h1>
        <p className="mt-1 text-sm text-night/60">Хайртаа бэлэг илгээ. Хүлээн авсан бэлэгнүүдийг нээж үз.</p>
      </div>

      {/* send box */}
      <div className="card space-y-4">
        <h2 className="flex items-center gap-2 font-extrabold"><Send size={16} className="text-lavender-deep" /> Бэлэг илгээх</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {GIFT_TYPES.map((g) => (
            <button
              key={g.id}
              onClick={() => { setType(g.id); sounds.click(); }}
              className={`rounded-2xl border-2 p-3 text-center transition-all ${type === g.id ? "border-lavender-deep bg-lavender-light/60" : "border-lavender/30 bg-white/50 hover:bg-white/80"}`}
            >
              <span className="text-2xl">{g.emoji}</span>
              <p className="mt-1 text-xs font-extrabold">{g.label}</p>
              <p className="text-[10px] text-night/50">{g.desc}</p>
            </button>
          ))}
        </div>
        <textarea
          className="input min-h-[70px]"
          placeholder="Бэлэгийн мессеж (заавал биш)..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={500}
        />
        <button onClick={() => void doSend()} disabled={busy} className="btn-primary w-full">
          <Send size={15} /> {busy ? "Илгээж байна..." : "Бэлэг илгээх ♡"}
        </button>
      </div>

      {/* received */}
      <div className="card space-y-3">
        <h2 className="flex items-center gap-2 font-extrabold">
          <PartyPopper size={16} className="text-blush-deep" /> Хүлээн авсан ({unreadGifts > 0 && <span className="chip !bg-blush/50">{unreadGifts} шинэ</span>})
        </h2>
        {received.length === 0 && !loading && (
          <p className="text-sm text-night/60">Одоогоор хүлээн авсан бэлэг байхгүй. ✨</p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <AnimatePresence>
            {received.map((g) => (
              <motion.div
                key={g.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative rounded-2xl border border-lavender/30 bg-white/50 p-4"
              >
                {!g.openedAt && (
                  <span className="absolute -right-1 -top-1 flex h-5 w-5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blush opacity-75" />
                    <span className="relative inline-flex h-5 w-5 items-center justify-center rounded-full bg-blush-deep text-[10px] font-bold text-white">!</span>
                  </span>
                )}
                <div className="flex items-start gap-3">
                  <span className="text-3xl">{GIFT_TYPES.find((t) => t.id === g.type)?.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold">{GIFT_TYPES.find((t) => t.id === g.type)?.label} — {g.senderName}</p>
                    <p className="text-[11px] text-night/50">{timeAgo(g.createdAt)}</p>
                    {g.message && <p className="mt-1 text-sm text-night/80">“{g.message}”</p>}
                  </div>
                </div>
                <button onClick={() => void doOpen(g)} className="btn-ghost mt-3 w-full !py-1.5 text-xs">
                  {g.openedAt ? "Дахин нээх" : "Нээх ♡"}
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* sent history */}
      {sent.length > 0 && (
        <div className="card space-y-3">
          <h2 className="flex items-center gap-2 font-extrabold"><Timer size={16} className="text-lavender-deep" /> Илгээсэн түүх</h2>
          <div className="space-y-2">
            {sent.slice(0, 20).map((g) => (
              <div key={g.id} className="flex items-center gap-3 rounded-2xl bg-white/50 px-4 py-2.5 text-sm">
                <span className="text-xl">{GIFT_TYPES.find((t) => t.id === g.type)?.emoji}</span>
                <span className="flex-1 font-bold">{GIFT_TYPES.find((t) => t.id === g.type)?.label}</span>
                <span className="text-[11px] text-night/50">{timeAgo(g.createdAt)}</span>
                <span className={`chip !text-[10px] ${g.openedAt ? "" : "!bg-blush/40"}`}>{g.openedAt ? "Нээгдсэн" : "Хүлээж байна"}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* open overlay */}
      <AnimatePresence>
        {openedId && (() => {
          const g = [...received, ...sent].find((x) => x.id === openedId);
          if (!g) return null;
          const meta = GIFT_TYPES.find((t) => t.id === g.type)!;
          return (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-night/60 p-4 backdrop-blur-sm"
              onClick={() => setOpenedId(null)}
            >
              <motion.div
                initial={{ scale: 0.6, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.8, opacity: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 18 }}
                className="card w-full max-w-sm text-center"
                onClick={(e) => e.stopPropagation()}
              >
                <motion.div
                  animate={{ rotate: [0, -8, 8, 0], scale: [1, 1.1, 1] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                  className="text-7xl"
                >
                  {g.type === "teddy" ? "🧸" : meta.emoji}
                </motion.div>
                <h3 className="mt-3 text-xl font-extrabold">{meta.label}</h3>
                <p className="mt-1 text-sm text-night/60">{g.senderName}-с</p>
                {g.message && <p className="font-hand mt-3 text-2xl text-lavender-deep">“{g.message}”</p>}
                <button onClick={() => setOpenedId(null)} className="btn-primary mt-4 w-full">Болсон</button>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
