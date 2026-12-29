"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Heart, MailOpen } from "lucide-react";
import { sounds } from "@/lib/sound";

interface EnvelopeProps {
  title: string;
  subtitle?: string;
  featured?: boolean;
  onOpen?: () => void;
}

export function Envelope({ title, subtitle, featured, onOpen }: EnvelopeProps) {
  const [opened, setOpened] = useState(false);

  const open = () => {
    if (opened) return;
    sounds.kiss();
    setOpened(true);
    setTimeout(() => onOpen?.(), 650);
  };

  return (
    <div className={`relative mx-auto w-full max-w-md ${featured ? "max-w-lg" : ""}`}>
      {!opened ? (
        <motion.button
          onClick={open}
          whileHover={{ y: -4, scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="relative block w-full cursor-pointer"
          aria-label="Захидлыг нээх"
        >
          {/* envelope body */}
          <div
            className={`relative h-56 w-full rounded-2xl border-2 shadow-xl ${
              featured
                ? "border-blush-deep/60 bg-gradient-to-br from-blush-light to-lavender-light"
                : "border-lavender/60 bg-gradient-to-br from-white to-lavender-light/70"
            }`}
          >
            {/* side folds */}
            <div className="absolute inset-0 overflow-hidden rounded-2xl">
              <div className="absolute left-0 top-0 h-full w-1/2 bg-gradient-to-r from-black/5 to-transparent" style={{ clipPath: "polygon(0 0, 100% 0, 0 100%)" }} />
              <div className="absolute right-0 top-0 h-full w-1/2 bg-gradient-to-l from-black/5 to-transparent" style={{ clipPath: "polygon(100% 0, 0 0, 100% 100%)" }} />
            </div>
            {/* letter peeking */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 2.4, repeat: Infinity }}
              className="absolute left-1/2 top-3 h-40 w-[85%] -translate-x-1/2 rounded-lg bg-cream shadow-md"
            >
              <div className="p-3">
                <p className="font-hand text-xl leading-tight text-night/80">{title}</p>
                {subtitle && <p className="mt-1 text-[10px] text-night/40">{subtitle}</p>}
                <div className="mt-2 space-y-1.5">
                  {[100, 90, 95].map((w, i) => (
                    <div key={i} className="h-1 rounded-full bg-lavender/40" style={{ width: `${w}%` }} />
                  ))}
                </div>
              </div>
            </motion.div>
            {/* flap */}
            <motion.div
              className="absolute inset-x-0 top-0 h-[55%] origin-top rounded-t-2xl"
              style={{
                background: "linear-gradient(135deg, #E9DFFD 0%, #B9A5E8 100%)",
                clipPath: "polygon(0 0, 100% 0, 50% 100%)",
              }}
              animate={{ rotateX: 0 }}
            />
            {/* heart seal */}
            <motion.div
              className="seal-pulse absolute left-1/2 top-[46%] z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gradient-to-br from-blush to-blush-deep text-white shadow-heart"
              animate={{ scale: [1, 1.06, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
            >
              <Heart size={24} fill="currentColor" />
            </motion.div>
          </div>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-sm font-bold text-lavender-deep">
            <MailOpen size={15} /> Даржнаа... даржнаа!
          </p>
        </motion.button>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex h-56 items-center justify-center rounded-2xl border-2 border-dashed border-lavender/50 bg-white/40"
        >
          <p className="text-sm font-bold text-night/50">✉️ Захидал нээгдлээ!</p>
        </motion.div>
      )}
    </div>
  );
}
