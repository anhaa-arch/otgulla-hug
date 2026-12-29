"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";

export function Starfield({ density = 70 }: { density?: number }) {
  const stars = useMemo(
    () =>
      Array.from({ length: density }, (_, i) => ({
        id: i,
        left: `${(i * 37.7 + 13) % 100}%`,
        top: `${(i * 53.3 + 7) % 100}%`,
        size: 1 + ((i * 7) % 3),
        delay: (i % 10) * 0.4,
        duration: 2.4 + (i % 5) * 0.7,
      })),
    [density]
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      {stars.map((s) => (
        <span
          key={s.id}
          className="absolute rounded-full bg-lavender animate-twinkle"
          style={{
            left: s.left,
            top: s.top,
            width: s.size,
            height: s.size,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
            boxShadow: "0 0 6px rgba(185,165,232,0.8)",
          }}
        />
      ))}
      {/* a soft moon */}
      <div className="absolute -top-10 -right-10 h-56 w-56 rounded-full bg-gradient-to-br from-lavender-light/80 to-blush/60 blur-2xl" />
    </div>
  );
}

export function FloatingHearts({ count = 10 }: { count?: number }) {
  const hearts = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: `${(i * 29 + 11) % 100}%`,
        size: 10 + ((i * 13) % 18),
        delay: (i % 12) * 1.7,
        duration: 9 + (i % 6) * 3,
        opacity: 0.25 + ((i * 7) % 40) / 100,
      })),
    [count]
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      {hearts.map((h) => (
        <motion.span
          key={h.id}
          className="absolute bottom-[-40px] text-blush"
          style={{
            left: h.left,
            fontSize: h.size,
            opacity: h.opacity,
            animation: `drift ${h.duration}s linear ${h.delay}s infinite`,
          }}
          animate={{ y: [0, -20, 0], rotate: [0, 10, -8, 0] }}
          transition={{ duration: 5 + (h.id % 4), repeat: Infinity, ease: "easeInOut" }}
        >
          ♡
        </motion.span>
      ))}
    </div>
  );
}
