"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLetters } from "@/hooks/useCloud";
import { useCouple } from "@/components/CoupleProvider";

interface MailboxProps {
  onClose: () => void;
}

export function Mailbox({ onClose }: MailboxProps) {
  const { letters, unreadIncoming, save, markRead } = useLetters();
  const { member } = useCouple();
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!draft.trim()) return;
    setSending(true);
    await save({
      title: "Захидал",
      body: draft,
      category: "love",
      draft: false,
    });
    setDraft("");
    setSending(false);
  };

  const handleMarkRead = async (letterId: string) => {
    await markRead(letterId);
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
        className="bg-gradient-to-b from-amber-100 to-amber-200 rounded-3xl p-6 shadow-2xl max-w-md w-full mx-4 border-4 border-amber-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mailbox header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-4xl">📬</span>
            <h2 className="font-hand text-2xl text-amber-800">Шуудангийн хайрцаг</h2>
          </div>
          {unreadIncoming > 0 && (
            <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
              {unreadIncoming}
            </span>
          )}
        </div>

        {/* Letters list */}
        <div className="space-y-2 max-h-48 overflow-y-auto mb-4">
          {letters.length === 0 ? (
            <p className="text-center text-amber-700/60 py-4">Одоогоор захидал байхгүй байна</p>
          ) : (
            letters.map((letter: any) => (
              <motion.div
                key={letter.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                onClick={() => !letter.read && handleMarkRead(letter.id)}
                className={`p-3 rounded-2xl cursor-pointer ${
                  letter.from === "partner" && !letter.read
                    ? "bg-white/80 border-2 border-pink-200"
                    : "bg-amber-50/80 border-2 border-amber-300"
                }`}
              >
                <div className="flex items-start gap-2">
                  <span className="text-2xl">✉️</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-700 truncate">
                      {letter.from === "you" ? "→" : "←"} {letter.body}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Intl.DateTimeFormat("mn-MN", {
                        timeZone: "Asia/Ulaanbaatar",
                      }).format(new Date(letter.createdAt))}
                    </p>
                  </div>
                  {!letter.read && letter.from === "partner" && (
                    <span className="text-xs bg-pink-500 text-white px-2 py-1 rounded-full">Шинэ</span>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Write new letter */}
        <div className="border-t-2 border-amber-300 pt-4">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Шинэ захидал бичих..."
            className="w-full p-3 rounded-2xl bg-white/80 border-2 border-amber-300 resize-none h-20 text-sm"
          />
          <div className="flex gap-2 mt-2">
            <button
              onClick={handleSend}
              disabled={!draft.trim() || sending}
              className="flex-1 py-2 bg-pink-500 text-white rounded-full font-bold hover:bg-pink-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sending ? "Илгээж байна..." : "Илгээх"}
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-amber-300 text-amber-800 rounded-full font-bold hover:bg-amber-400 transition-colors"
            >
              Хаах
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
