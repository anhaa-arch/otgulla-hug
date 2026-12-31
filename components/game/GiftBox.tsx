"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGifts } from "@/hooks/useCloud";
import { useCouple } from "@/components/CoupleProvider";

interface GiftBoxProps {
  onClose: () => void;
}

const GIFT_TYPES = [
  { id: "rose", icon: "🌹", name: "Сарнай", color: "bg-red-100" },
  { id: "teddy", icon: "🧸", name: "Мишка", color: "bg-amber-100" },
  { id: "cake", icon: "🎂", name: "Торт", color: "bg-pink-100" },
  { id: "letter", icon: "💌", name: "Захидал", color: "bg-purple-100" },
  { id: "stars", icon: "⭐", name: "Од", color: "bg-yellow-100" },
];

export function GiftBox({ onClose }: GiftBoxProps) {
  const { gifts, received, unreadGifts, send, open } = useGifts();
  const { member, partner } = useCouple();
  const [opening, setOpening] = useState<string | null>(null);
  const [selectedGift, setSelectedGift] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const handleOpen = async (giftId: string) => {
    setOpening(giftId);
    await open(giftId);
    setTimeout(() => {
      setOpening(null);
    }, 2000);
  };

  const handleSend = async () => {
    if (!selectedGift) return;
    await send(selectedGift as any, message);
    setSelectedGift(null);
    setMessage("");
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-gradient-to-b from-pink-100 to-purple-100 rounded-3xl p-6 shadow-2xl max-w-md w-full mx-4 border-4 border-pink-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-4xl">🎁</span>
            <h2 className="font-hand text-2xl text-pink-700">Бэлэгний хайрцаг</h2>
          </div>
          {unreadGifts > 0 && (
            <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
              {unreadGifts}
            </span>
          )}
        </div>

        {/* Received gifts */}
        <div className="space-y-2 max-h-40 overflow-y-auto mb-4">
          {received.length === 0 ? (
            <p className="text-center text-pink-700/60 py-4">Одоогоор бэлэг байхгүй байна</p>
          ) : (
            received.map((gift) => (
              <motion.div
                key={gift.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.02 }}
                onClick={() => !gift.openedAt && handleOpen(gift.id)}
                className={`p-3 rounded-2xl cursor-pointer ${
                  gift.openedAt ? "bg-white/60" : "bg-white/90 shadow-md"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-3xl">
                    {opening === gift.id ? "📦" : GIFT_TYPES.find((t) => t.id === gift.type)?.icon || "🎁"}
                  </span>
                  <div className="flex-1">
                    <p className="font-bold text-gray-700">
                      {GIFT_TYPES.find((t) => t.id === gift.type)?.name || "Бэлэг"}
                    </p>
                    {gift.message && <p className="text-sm text-gray-500">{gift.message}</p>}
                  </div>
                  {!gift.openedAt && (
                    <span className="text-xs bg-pink-500 text-white px-2 py-1 rounded-full">Шинэ</span>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Send gift */}
        <div className="border-t-2 border-pink-200 pt-4">
          <p className="font-bold text-pink-700 mb-2">Бэлэг илгээх:</p>
          <div className="grid grid-cols-5 gap-2 mb-3">
            {GIFT_TYPES.map((gift) => (
              <button
                key={gift.id}
                onClick={() => setSelectedGift(gift.id)}
                className={`p-2 rounded-xl transition-all ${
                  selectedGift === gift.id
                    ? `${gift.color} ring-2 ring-pink-400 scale-110`
                    : "hover:bg-white/60"
                }`}
              >
                <span className="text-2xl">{gift.icon}</span>
              </button>
            ))}
          </div>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Мэндчилгээ бичих..."
            className="w-full p-3 rounded-2xl bg-white/80 border-2 border-pink-200 resize-none h-16 text-sm mb-2"
          />
          <button
            onClick={handleSend}
            disabled={!selectedGift}
            className="w-full py-2 bg-pink-500 text-white rounded-full font-bold hover:bg-pink-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Илгээх
          </button>
        </div>
      </div>
    </motion.div>
  );
}
