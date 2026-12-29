"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, Heart, MailOpen } from "lucide-react";
import { FEATURED_LETTER_BODY, FEATURED_LETTER_TITLE } from "@/lib/constants";
import { sounds } from "@/lib/sound";

export function FeaturedLetter() {
  const [phase, setPhase] = useState<"sealed" | "opening" | "open">("sealed");

  const open = () => {
    if (phase !== "sealed") return;
    sounds.kiss();
    setPhase("opening");
    setTimeout(() => setPhase("open"), 900);
  };

  const paragraphs = FEATURED_LETTER_BODY.split(/\n+/).filter((p) => p.trim());

  return (
    <div className="relative">
      {/* floating hearts */}
      {[...Array(8)].map((_, i) => (
        <motion.span
          key={i}
          className="pointer-events-none absolute text-blush-deep/60"
          style={{ left: `${8 + i * 12}%`, top: `${10 + (i % 3) * 25}%` }}
          animate={{ y: [0, -14, 0], opacity: [0.4, 0.9, 0.4] }}
          transition={{ duration: 3 + i * 0.4, repeat: Infinity }}
        >
          ♡
        </motion.span>
      ))}

      {phase !== "open" ? (
        <div className="relative mx-auto max-w-lg">
          {/* envelope */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative"
          >
            <motion.div
              animate={phase === "opening" ? { rotateX: -160, opacity: 0 } : { rotateX: 0 }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              style={{ transformOrigin: "top center", transformStyle: "preserve-3d" }}
              className="relative h-64 w-full rounded-2xl border-2 border-blush-deep/50 bg-gradient-to-br from-blush-light via-cream to-lavender-light shadow-xl"
            >
              {/* inner letter */}
              <motion.div
                animate={phase === "opening" ? { y: -70, opacity: 0 } : { y: 0, opacity: 1 }}
                transition={{ duration: 0.7 }}
                className="letter-paper absolute left-1/2 top-6 h-44 w-[88%] -translate-x-1/2 rounded-lg p-4 shadow-md"
              >
                <p className="font-hand text-lg leading-snug text-night/80">{FEATURED_LETTER_TITLE}</p>
                <div className="mt-2 space-y-1.5">
                  {[95, 88, 92, 70].map((w, i) => (
                    <div key={i} className="h-1 rounded-full bg-lavender/40" style={{ width: `${w}%` }} />
                  ))}
                </div>
              </motion.div>
              {/* flap */}
              <div
                className="absolute inset-x-0 top-0 h-[58%] rounded-t-2xl"
                style={{
                  background: "linear-gradient(140deg, #F4C9DD 0%, #B9A5E8 100%)",
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                }}
              />
              {/* seal */}
              <motion.div
                className="seal-pulse absolute left-1/2 top-[50%] z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gradient-to-br from-blush to-blush-deep text-white shadow-heart"
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 1.6, repeat: Infinity }}
              >
                <Heart size={28} fill="currentColor" />
              </motion.div>
            </motion.div>
          </motion.div>

          <div className="mt-6 flex flex-col items-center gap-3">
            <motion.button
              onClick={open}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              disabled={phase === "opening"}
              className="btn-primary !px-8 !py-3 !text-base"
            >
              <MailOpen size={18} /> Захидлыг нээх ♡
            </motion.button>
            <p className="text-xs text-night/50">Зүрхний тамга — {FEATURED_LETTER_TITLE}</p>
          </div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative mx-auto max-w-2xl"
        >
          {/* opened envelope base */}
          <div className="relative">
            <div className="h-10 rounded-b-2xl border-2 border-t-0 border-blush-deep/50 bg-gradient-to-b from-blush-light to-lavender-light" />
            <div className="letter-paper relative -mt-2 rounded-2xl border border-lavender/40 p-6 shadow-soft sm:p-10">
              <div className="mb-6 flex items-center justify-between border-b border-lavender/30 pb-4">
                <h2 className="font-hand text-3xl text-night sm:text-4xl">{FEATURED_LETTER_TITLE}</h2>
                <BookOpen size={22} className="shrink-0 text-blush-deep" />
              </div>
              <div className="space-y-4">
                {paragraphs.map((p, i) => (
                  <motion.p
                    key={i}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 + i * 0.55, duration: 0.6 }}
                    className="font-hand text-2xl leading-relaxed text-night/85 sm:text-[1.7rem]"
                  >
                    {p}
                  </motion.p>
                ))}
              </div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 + paragraphs.length * 0.55 }}
                className="mt-8 flex justify-end"
              >
                <p className="font-hand text-3xl text-blush-deep">∞ ♡</p>
              </motion.div>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-center gap-3">
            <button onClick={() => { sounds.click(); setPhase("sealed"); }} className="btn-primary !px-8 !py-3">
              <MailOpen size={17} /> Дахин унших
            </button>
            <p className="text-xs text-night/45">Энэ захидал байнга хадгалагдана ♡</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
