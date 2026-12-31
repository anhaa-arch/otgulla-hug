"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

export type CharacterState = "idle" | "walking" | "sitting" | "sleeping" | "hugging" | "dancing";

interface CharacterSpriteProps {
  avatar: string;
  state?: CharacterState;
  x?: number;
  y?: number;
  scale?: number;
  flip?: boolean;
  onClick?: () => void;
}

export function CharacterSprite({
  avatar,
  state = "idle",
  x = 0,
  y = 0,
  scale = 1,
  flip = false,
  onClick,
}: CharacterSpriteProps) {
  const [bounce, setBounce] = useState(0);

  // Idle breathing animation
  useEffect(() => {
    if (state === "idle" || state === "sitting") {
      const interval = setInterval(() => {
        setBounce((prev) => (prev + 1) % 2);
      }, 1500);
      return () => clearInterval(interval);
    }
  }, [state]);

  const getAnimation = () => {
    switch (state) {
      case "walking":
        return {
          y: [0, -5, 0],
          transition: { duration: 0.4, repeat: Infinity, ease: "easeInOut" },
        };
      case "idle":
        return {
          y: bounce === 0 ? 0 : -3,
          scale: [1, 1.02, 1],
          transition: { duration: 1.5, ease: "easeInOut" },
        };
      case "sitting":
        return {
          y: bounce === 0 ? 0 : -2,
          transition: { duration: 2, ease: "easeInOut" },
        };
      case "sleeping":
        return {
          y: [0, 2, 0],
          transition: { duration: 2, repeat: Infinity, ease: "easeInOut" },
        };
      case "hugging":
        return {
          scale: [1, 1.1, 1],
          rotate: [-5, 5, -5],
          transition: { duration: 0.8, repeat: Infinity, ease: "easeInOut" },
        };
      case "dancing":
        return {
          y: [0, -10, 0],
          rotate: [-10, 10, -10],
          transition: { duration: 0.5, repeat: Infinity, ease: "easeInOut" },
        };
      default:
        return {};
    }
  };

  const getZIndex = () => {
    // Lower y values should be behind (higher z-index)
    return Math.floor(100 - y);
  };

  const getShadow = () => {
    if (state === "sleeping") return "w-16 h-3 bg-black/10 rounded-full blur-sm";
    if (state === "sitting") return "w-12 h-2 bg-black/10 rounded-full blur-sm";
    return "w-10 h-2 bg-black/10 rounded-full blur-sm";
  };

  return (
    <motion.div
      className="absolute cursor-pointer"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        transform: `scaleX(${flip ? -1 : 1})`,
        zIndex: getZIndex(),
      }}
      animate={getAnimation()}
      onClick={onClick}
    >
      {/* Shadow */}
      <div className={`absolute -bottom-2 left-1/2 -translate-x-1/2 ${getShadow()}`} />

      {/* Character body */}
      <motion.div
        className="relative"
        style={{ transform: `scale(${scale})` }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      >
        {/* Cute cartoon character base */}
        <div className="relative w-16 h-20">
          {/* Body */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-14 bg-gradient-to-b from-pink-200 to-pink-300 rounded-3xl" />

          {/* Head */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-14 h-14 bg-gradient-to-b from-pink-100 to-pink-200 rounded-full">
            {/* Eyes */}
            <div className="absolute top-5 left-3 w-2.5 h-3 bg-gray-800 rounded-full">
              <div className="absolute top-0.5 left-0.5 w-1 h-1 bg-white rounded-full" />
            </div>
            <div className="absolute top-5 right-3 w-2.5 h-3 bg-gray-800 rounded-full">
              <div className="absolute top-0.5 left-0.5 w-1 h-1 bg-white rounded-full" />
            </div>

            {/* Blush */}
            <div className="absolute top-7 left-1 w-2 h-1 bg-pink-400 rounded-full opacity-60" />
            <div className="absolute top-7 right-1 w-2 h-1 bg-pink-400 rounded-full opacity-60" />

            {/* Mouth */}
            {state === "sleeping" ? (
              <div className="absolute top-9 left-1/2 -translate-x-1/2 w-2 h-0.5 bg-gray-400 rounded-full" />
            ) : (
              <div className="absolute top-8 left-1/2 -translate-x-1/2 w-2 h-1 bg-pink-400 rounded-full" />
            )}
          </div>

          {/* Avatar overlay */}
          <div className="absolute top-1 left-1/2 -translate-x-1/2 text-2xl">
            {avatar}
          </div>

          {/* Arms (state-dependent) */}
          {state === "hugging" && (
            <>
              <motion.div
                className="absolute top-8 -left-2 w-4 h-6 bg-pink-200 rounded-full"
                animate={{ rotate: [-20, 20, -20] }}
                transition={{ duration: 0.8, repeat: Infinity }}
              />
              <motion.div
                className="absolute top-8 -right-2 w-4 h-6 bg-pink-200 rounded-full"
                animate={{ rotate: [20, -20, 20] }}
                transition={{ duration: 0.8, repeat: Infinity }}
              />
            </>
          )}

          {/* Feet (hidden when sitting/sleeping) */}
          {state !== "sitting" && state !== "sleeping" && (
            <>
              <div className="absolute bottom-0 left-2 w-3 h-2 bg-pink-300 rounded-full" />
              <div className="absolute bottom-0 right-2 w-3 h-2 bg-pink-300 rounded-full" />
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
