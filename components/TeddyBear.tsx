"use client";

import type { TeddyConfig } from "@/lib/types";
import { motion } from "framer-motion";

export type BearMood =
  | "idle"
  | "happy"
  | "sleeping"
  | "hugging"
  | "blushing";

interface TeddyBearProps {
  config: TeddyConfig;
  mood?: BearMood;
  className?: string;
  size?: number;
}

export function TeddyBear({ config, mood = "idle", className = "", size = 180 }: TeddyBearProps) {
  const { furColor, bellyColor, shirtColor, accessory, accessoryColor, name } = config;

  const animProps = (() => {
    switch (mood) {
      case "happy":
        return {
          animate: { y: [0, -14, 0], rotate: [0, -3, 3, 0] },
          transition: { duration: 0.9, repeat: Infinity, repeatDelay: 0.6 },
        };
      case "sleeping":
        return {
          animate: { y: 0, rotate: 0 },
          transition: { duration: 2, repeat: Infinity },
          opacity: 0.9,
        };
      case "hugging":
        return {
          animate: { scale: [1, 1.04, 1], rotate: [0, 2, -2, 0] },
          transition: { duration: 1.1, repeat: Infinity },
        };
      case "blushing":
        return {
          animate: { scale: [1, 1.03, 1] },
          transition: { duration: 1.4, repeat: Infinity },
        };
      default:
        return {
          animate: { y: [0, -6, 0], rotate: [0, 1.5, -1.5, 0] },
          transition: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
        };
    }
  })();

  const eyeOpen = mood !== "sleeping";
  const blush = mood === "blushing" || mood === "hugging" || mood === "happy";

  return (
    <motion.div
      className={`relative inline-block ${className}`}
      style={{ width: size, height: size }}
      {...animProps}
      aria-label={`Teddy bear ${name}`}
    >
      <svg viewBox="0 0 200 200" width={size} height={size} className="drop-shadow-xl">
        {/* ears */}
        <circle cx="55" cy="45" r="20" fill={furColor} />
        <circle cx="145" cy="45" r="20" fill={furColor} />
        <circle cx="55" cy="45" r="10" fill={bellyColor} opacity="0.7" />
        <circle cx="145" cy="45" r="10" fill={bellyColor} opacity="0.7" />

        {/* head */}
        <circle cx="100" cy="80" r="52" fill={furColor} />
        {/* muzzle */}
        <ellipse cx="100" cy="98" rx="22" ry="16" fill={bellyColor} />
        {/* nose */}
        <ellipse cx="100" cy="88" rx="7" ry="5" fill="#5A4A6B" />
        <path d="M100 93 q0 6 -6 8 M100 93 q0 6 6 8" stroke="#5A4A6B" strokeWidth="2" fill="none" strokeLinecap="round" />

        {/* eyes */}
        {eyeOpen ? (
          <>
            <circle cx="78" cy="70" r="5" fill="#292747" />
            <circle cx="122" cy="70" r="5" fill="#292747" />
            <circle cx="79.5" cy="68.5" r="1.6" fill="#fff" />
            <circle cx="123.5" cy="68.5" r="1.6" fill="#fff" />
          </>
        ) : (
          <>
            <path d="M72 70 q6 5 12 0" stroke="#292747" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M116 70 q6 5 12 0" stroke="#292747" strokeWidth="3" fill="none" strokeLinecap="round" />
          </>
        )}

        {/* blush cheeks */}
        {blush && (
          <>
            <ellipse cx="62" cy="88" rx="9" ry="5" fill="#F4A9C4" opacity="0.65" />
            <ellipse cx="138" cy="88" rx="9" ry="5" fill="#F4A9C4" opacity="0.65" />
          </>
        )}

        {/* body */}
        <ellipse cx="100" cy="152" rx="42" ry="36" fill={furColor} />
        <ellipse cx="100" cy="156" rx="26" ry="24" fill={bellyColor} />

        {/* shirt */}
        <path
          d="M62 138 q38 -18 76 0 l6 22 q-44 18 -88 0 z"
          fill={shirtColor}
        />
        <rect x="94" y="132" width="12" height="10" rx="3" fill={bellyColor} opacity="0.8" />

        {/* arms */}
        <ellipse cx="52" cy="150" rx="13" ry="18" fill={furColor} transform="rotate(18 52 150)" />
        <ellipse cx="148" cy="150" rx="13" ry="18" fill={furColor} transform="rotate(-18 148 150)" />
        <ellipse cx="148" cy="152" rx="8" ry="11" fill={bellyColor} transform="rotate(-18 148 152)" />
        <ellipse cx="52" cy="152" rx="8" ry="11" fill={bellyColor} transform="rotate(18 52 152)" />

        {/* legs */}
        <ellipse cx="78" cy="184" rx="15" ry="11" fill={furColor} />
        <ellipse cx="122" cy="184" rx="15" ry="11" fill={furColor} />
        <ellipse cx="78" cy="185" rx="9" ry="7" fill={bellyColor} />
        <ellipse cx="122" cy="185" rx="9" ry="7" fill={bellyColor} />

        {/* accessory */}
        {accessory === "bow" && (
          <g transform="translate(135 32) rotate(20)">
            <path d="M0 0 L-18 -10 Q-24 0 -18 10 Z" fill={accessoryColor} />
            <path d="M0 0 L18 -10 Q24 0 18 10 Z" fill={accessoryColor} />
            <circle r="5" fill={accessoryColor} stroke="#fff" strokeWidth="1.5" />
          </g>
        )}
        {accessory === "hat" && (
          <g>
            <ellipse cx="100" cy="36" rx="34" ry="8" fill={accessoryColor} />
            <path d="M72 36 q4 -26 28 -26 q24 0 28 26 z" fill={accessoryColor} />
            <circle cx="100" cy="12" r="7" fill="#fff" opacity="0.8" />
          </g>
        )}
        {accessory === "glasses" && (
          <g stroke="#4A3B5C" strokeWidth="3" fill="none">
            <circle cx="78" cy="70" r="13" />
            <circle cx="122" cy="70" r="13" />
            <path d="M91 70 h18 M65 68 l-12 -4 M135 68 l12 -4" />
          </g>
        )}
        {accessory === "scarf" && (
          <g>
            <path d="M58 128 q42 20 84 0 l4 14 q-46 22 -92 0 z" fill={accessoryColor} />
            <rect x="112" y="136" width="14" height="30" rx="6" fill={accessoryColor} />
            <line x1="113" y1="146" x2="125" y2="146" stroke="#fff" strokeWidth="2" opacity="0.5" />
          </g>
        )}
      </svg>

      {/* sleeping Zzz */}
      {mood === "sleeping" && (
        <div className="absolute -top-4 -right-2 font-bold text-lavender">
          {["Z", "z", "z"].map((z, i) => (
            <motion.span
              key={i}
              className="absolute"
              style={{ left: i * 14, top: -i * 10, fontSize: 14 + i * 5 }}
              animate={{ y: [0, -18], opacity: [0, 1, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.6 }}
            >
              {z}
            </motion.span>
          ))}
        </div>
      )}
    </motion.div>
  );
}
