"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, Check, Heart, X } from "lucide-react";
import { useRingEvents } from "@/hooks/useCloud";
import { useCouple } from "@/components/CoupleProvider";
import { isSupabaseConfigured } from "@/lib/config";
import { sounds } from "@/lib/sound";

const RING_MESSAGES = [
  "Чамтайгаа жаахан хамт баймаар байна ❤️",
  "Надад жаахан анхаарал хандуулаач 🥺",
  "Хоёулаа хамтдаа цаг өнгөрөөх үү? 💗",
  "Чамайгаа санаж байна ❤️",
];

export function RingBallButton() {
  const configured = isSupabaseConfigured();
  const { user } = useCouple();
  const { ring, pendingForMe, myLastRing } = useRingEvents();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(RING_MESSAGES[0]);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // play sound + count down cooldown when my ring is pending
  useEffect(() => {
    if (myLastRing?.status === "pending" && myLastRing.senderId === user?.id) {
      const elapsed = Date.now() - myLastRing.createdAt;
      const left = Math.max(0, 90 - Math.floor(elapsed / 1000));
      setCooldown(left);
      const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
      return () => clearInterval(t);
    }
    setCooldown(0);
  }, [myLastRing, user?.id]);

  const doRing = async () => {
    setBusy(true);
    sounds.ring();
    const res = await ring(message);
    setBusy(false);
    if (res.ok) setCooldown(90);
  };

  if (!configured) return null;

  return (
    <>
      <button
        onClick={() => { setOpen(true); sounds.click(); }}
        className="btn-ghost relative !px-4 !py-2 text-xs"
        title="Ring Ball"
      >
        <BellRing size={15} className={pendingForMe ? "animate-wiggle text-blush-deep" : "text-lavender-deep"} />
        Ring Ball
        {pendingForMe && (
          <span className="absolute -right-1 -top-1 flex h-4 w-4">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blush opacity-75" />
            <span className="relative inline-flex h-4 w-4 items-center justify-center rounded-full bg-blush-deep text-[9px] font-bold text-white">!</span>
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-night/60 p-4 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.8, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: "spring", stiffness: 220, damping: 20 }}
              className="card w-full max-w-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <motion.div
                  animate={{ rotate: [0, -10, 10, 0], scale: [1, 1.15, 1] }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blush to-lavender text-3xl shadow-glow"
                >
                  🔔
                </motion.div>
                <h3 className="mt-3 text-lg font-extrabold">Ring Ball</h3>
                <p className="text-xs text-night/60">Хайртаа "анхаарал хэрэгтэй" гэж нууцаар мэдэгдэх</p>
              </div>

              <div className="mt-4 space-y-2">
                <p className="label">Мессеж</p>
                <div className="flex flex-wrap gap-1.5">
                  {RING_MESSAGES.map((m) => (
                    <button
                      key={m}
                      onClick={() => { setMessage(m); sounds.click(); }}
                      className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${message === m ? "border-lavender-deep bg-lavender-light/70" : "border-lavender/40 bg-white/50"}`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <textarea
                  className="input min-h-[60px]"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={200}
                />
              </div>

              <button
                onClick={() => void doRing()}
                disabled={busy || cooldown > 0}
                className="btn-primary mt-4 w-full !py-3"
              >
                <Heart size={16} /> {cooldown > 0 ? `${cooldown} сек хүлээнэ үү` : busy ? "Дугарч байна..." : "Дунах ♡"}
              </button>
              {myLastRing && (
                <p className="mt-2 text-center text-[11px] text-night/50">
                  Сүүлийн дуган: {myLastRing.status === "pending" ? "хүлээж байна ⏳" : myLastRing.status === "accepted" ? "хүлээн авсан ❤️" : "цуцлагдсан"}
                </p>
              )}
              <button onClick={() => setOpen(false)} className="mt-2 w-full text-center text-xs font-bold text-night/50 hover:text-night">
                Болих
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Full-screen incoming ring alert — mount once in AppShell. */
export function RingAlert() {
  const configured = isSupabaseConfigured();
  const { user } = useCouple();
  const { pendingForMe, respond } = useRingEvents();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (pendingForMe) {
      setVisible(true);
      sounds.ring();
    }
  }, [pendingForMe?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!configured || !pendingForMe || !visible) return null;

  const senderName = pendingForMe.senderId === user?.id ? "Та" : "Хайртай";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-night/70 p-4 backdrop-blur-md"
    >
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 1.2, repeat: Infinity }}
        className="w-full max-w-xs rounded-3xl border border-blush/50 bg-gradient-to-b from-[#fff0f6] to-[#f3e8ff] p-6 text-center shadow-glow"
      >
        <motion.div
          animate={{ rotate: [0, -12, 12, 0] }}
          transition={{ duration: 0.8, repeat: Infinity }}
          className="mx-auto text-6xl"
        >
          📳
        </motion.div>
        <h2 className="mt-3 text-xl font-extrabold text-night">📞 {senderName} дугарч байна...</h2>
        {pendingForMe.message && (
          <p className="font-hand mt-2 text-2xl text-blush-deep">“{pendingForMe.message}”</p>
        )}
        <p className="mt-2 text-xs font-semibold text-night/60">Ring Ball — анхаарал хандуулах хүсэл</p>
        <div className="mt-5 flex gap-3">
          <button
            onClick={() => { sounds.kiss(); void respond(pendingForMe.id, true); setVisible(false); }}
            className="btn-primary flex-1 !py-3"
          >
            <Heart size={16} /> Боломж олгох
          </button>
          <button
            onClick={() => { sounds.click(); void respond(pendingForMe.id, false); setVisible(false); }}
            className="btn-ghost flex-1 !py-3"
          >
            <X size={16} /> Болаарай
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
