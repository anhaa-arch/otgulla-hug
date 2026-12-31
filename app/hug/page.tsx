"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, ArrowLeft } from "lucide-react";
import { useInteractions, usePresence } from "@/hooks/useCloud";
import { useCouple } from "@/components/CoupleProvider";
import { CharacterSprite, CharacterState } from "@/components/game/CharacterSprite";
import { INTERACTION_LABELS } from "@/lib/constants";
import type { InteractionType } from "@/lib/supabase/database.types";
import { sounds } from "@/lib/sound";
import { RingBallButton } from "@/components/RingBall";
import { useRouter } from "next/navigation";

const ACTIONS: {
  kind: InteractionType;
  emoji: string;
  label: string;
  state: CharacterState;
}[] = [
  { kind: "hug", emoji: "🤗", label: "Тэврэлт", state: "hugging" },
  { kind: "love", emoji: "❤️", label: "Хайртай", state: "idle" },
  { kind: "kiss", emoji: "💋", label: "Үнсэлт", state: "idle" },
  { kind: "iloveyou", emoji: "💗", label: "Чамдаа хайртай", state: "hugging" },
  { kind: "missyou", emoji: "🥺", label: "Санаж байна", state: "idle" },
  { kind: "goodnight", emoji: "🌙", label: "Сайхан амраарай", state: "idle" },
  { kind: "goodmorning", emoji: "☀️", label: "Өглөөний мэнд", state: "idle" },
];

export default function HugPage() {
  const { send, senderName, partnerName, partnerId } = useInteractions();
  const { partner, member, configured } = useCouple();
  const { isOnline } = usePresence();
  const router = useRouter();
  const [yourState, setYourState] = useState<CharacterState>("idle");
  const [partnerState, setPartnerState] = useState<CharacterState>("idle");
  const [showHearts, setShowHearts] = useState(false);
  const [currentEmoji, setCurrentEmoji] = useState<string>("");

  const yourAvatar = member?.avatar ?? "👤";
  const partnerAvatar = partner?.avatar ?? "👤";

  const partnerOnline = isOnline(partnerId);

  const doSend = async (kind: InteractionType, emoji: string, state: CharacterState) => {
    await send(kind);
    sounds.pop();
    setCurrentEmoji(emoji);
    setYourState(state);
    setPartnerState(state);
    setShowHearts(true);

    setTimeout(() => {
      setYourState("idle");
      setPartnerState("idle");
      setShowHearts(false);
    }, 3000);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-pink-100 via-rose-100 to-pink-200">
      {/* Back button */}
      <button
        onClick={() => router.push("/house")}
        className="absolute top-4 left-4 z-30 p-2 bg-white/80 backdrop-blur-md rounded-full shadow-lg hover:bg-white transition-colors"
      >
        <ArrowLeft size={24} className="text-pink-600" />
      </button>

      {/* Ring ball */}
      <div className="absolute top-4 right-4 z-30">
        <RingBallButton />
      </div>

      {/* Characters */}
      <div className="absolute inset-0 flex items-center justify-center">
        {/* Your character */}
        <CharacterSprite
          avatar={yourAvatar}
          state={yourState}
          x={35}
          y={55}
          scale={1.5}
        />

        {/* Partner character */}
        <CharacterSprite
          avatar={partnerAvatar}
          state={partnerState}
          x={65}
          y={55}
          scale={1.5}
          flip={true}
        />
      </div>

      {/* Heart burst overlay */}
      <AnimatePresence>
        {showHearts && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {[...Array(16)].map((_, i) => (
              <motion.span
                key={i}
                className="absolute text-4xl"
                initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                animate={{
                  x: Math.cos((i / 16) * Math.PI * 2) * (150 + (i % 4) * 50),
                  y: Math.sin((i / 16) * Math.PI * 2) * (150 + (i % 4) * 50),
                  scale: [0, 1.5, 0.5],
                  opacity: [1, 1, 0],
                  rotate: i * 22.5,
                }}
                transition={{ duration: 2, ease: "easeOut" }}
              >
                {i % 2 ? "💗" : "💖"}
              </motion.span>
            ))}
            <motion.span
              className="text-9xl"
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: [0, 1.5, 1], rotate: 0 }}
              transition={{ duration: 0.8 }}
            >
              {currentEmoji}
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action buttons */}
      <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-30 w-full max-w-lg px-4">
        <div className="bg-white/90 backdrop-blur-md rounded-3xl p-4 shadow-xl">
          <div className="grid grid-cols-4 gap-2">
            {ACTIONS.map((a) => (
              <motion.button
                key={a.kind}
                whileTap={{ scale: 0.9 }}
                whileHover={{ scale: 1.05 }}
                onClick={() => void doSend(a.kind, a.emoji, a.state)}
                className="flex flex-col items-center gap-1 p-3 rounded-2xl bg-gradient-to-b from-pink-50 to-pink-100 hover:from-pink-100 hover:to-pink-200 transition-all"
              >
                <motion.span
                  className="text-3xl"
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 2, repeat: Infinity, delay: a.kind.length * 0.1 }}
                >
                  {a.emoji}
                </motion.span>
                <span className="text-[10px] font-bold text-gray-700">{a.label}</span>
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Partner status */}
      {partner && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 backdrop-blur-md shadow-lg ${
            partnerOnline ? "border-2 border-green-300" : "border-2 border-gray-300"
          }`}>
            <span className="text-lg">{partnerAvatar}</span>
            <span className="font-bold text-sm text-gray-700">{partner.display_name}</span>
            <span className={`w-2 h-2 rounded-full ${partnerOnline ? "bg-green-500" : "bg-gray-400"}`} />
          </div>
        </div>
      )}
    </div>
  );
}
