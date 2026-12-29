"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Heart, Moon, PartyPopper, Sparkles, Users } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { useBears } from "@/hooks/useCloud";
import { useCouple } from "@/components/CoupleProvider";
import { TeddyBear, type BearMood } from "@/components/TeddyBear";
import { BearEditor } from "@/components/TeddyEditor";
import { sounds } from "@/lib/sound";

const MOODS: { id: BearMood; label: string; emoji: string }[] = [
  { id: "idle", label: "Энгийн", emoji: "😌" },
  { id: "happy", label: "Баяртай", emoji: "😄" },
  { id: "hugging", label: "Хавсарсан", emoji: "🤗" },
  { id: "blushing", label: "Улаан", emoji: "🥰" },
  { id: "sleeping", label: "Унтаж", emoji: "😴" },
];

export default function TeddyPage() {
  const { settings } = useApp();
  const { member, partner, configured } = useCouple();
  const { bears, updateBear, setBearMood, moods } = useBears();
  const [localMood, setLocalMood] = useState<BearMood>("idle");
  const [tab, setTab] = useState<"yours" | "partner">("yours");

  const yourName = member?.display_name ?? settings.yourName;
  const partnerName = partner?.display_name ?? settings.partnerName;

  const yourMood: BearMood = configured ? (moods.yours as BearMood) : localMood;
  const partnerMood: BearMood = configured ? (moods.partner as BearMood) : "blushing";

  const pickMood = (m: BearMood) => {
    setLocalMood(m);
    if (configured) void setBearMood(m);
    sounds.click();
  };

  return (
    <div className="space-y-6">
      <header className="text-center">
        <h1 className="text-2xl font-extrabold sm:text-3xl">🧸 Манай мишмүүд</h1>
        <p className="mt-1 text-sm text-night/60">
          {yourName} ↔ {partnerName} — realtime-sync{configured ? " идэвхтэй" : " (local горим)"}.
        </p>
      </header>

      {/* Stage */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="card relative overflow-hidden"
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-lavender-light/40 to-transparent" />
        <div className="relative flex flex-col items-center justify-center gap-4 py-8 sm:flex-row sm:gap-16">
          <div className="text-center">
            <TeddyBear config={bears.yours} mood={yourMood} size={170} />
            <p className="mt-2 text-sm font-extrabold">{bears.yours.name}</p>
            <p className="text-[11px] text-night/50">{yourName}</p>
          </div>
          <motion.div
            animate={{ scale: [1, 1.3, 1], rotate: [0, 8, -8, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            className="text-3xl"
          >
            {yourMood === "hugging" ? "🤗" : "♡"}
          </motion.div>
          <div className="text-center">
            <TeddyBear
              config={bears.partner}
              mood={partnerMood === "idle" ? "blushing" : partnerMood}
              size={170}
            />
            <p className="mt-2 text-sm font-extrabold">{bears.partner.name}</p>
            <p className="text-[11px] text-night/50">{partnerName}</p>
          </div>
        </div>

        {/* Mood selector — sets YOUR bear's mood (partner sees it live) */}
        <div className="relative flex flex-wrap justify-center gap-2 pb-6">
          {MOODS.map((m) => (
            <button
              key={m.id}
              onClick={() => pickMood(m.id)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                yourMood === m.id
                  ? "bg-gradient-to-r from-lavender to-blush text-night shadow-heart"
                  : "bg-white/60 text-night/70 hover:bg-white"
              }`}
            >
              <span>{m.emoji}</span>
              {m.label}
            </button>
          ))}
          <p className="w-full text-center text-[10px] text-night/40">
            Mood зөвхөн таны мишид хамаарна — {partnerName} realtime харна.
          </p>
        </div>
      </motion.div>

      {/* Editor — own bear only */}
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 flex justify-center gap-2">
          <button
            onClick={() => setTab("yours")}
            className={`btn ${tab === "yours" ? "btn-primary" : "btn-ghost"}`}
          >
            <Users size={15} /> {yourName}
          </button>
          <button
            onClick={() => setTab("partner")}
            className={`btn ${tab === "partner" ? "btn-primary" : "btn-ghost"}`}
            disabled={configured}
            title={configured ? "Тэр өөрөө засна" : ""}
          >
            <Heart size={15} /> {partnerName}
            {configured && <span className="text-[9px] opacity-60">（тэр）</span>}
          </button>
        </div>

        {tab === "yours" ? (
          <BearEditor
            title={`${bears.yours.name} — таны миш`}
            config={bears.yours}
            onChange={(patch) => void updateBear("yours", patch)}
          />
        ) : (
          <div className="card py-8 text-center text-sm text-night/55">
            {partnerName}-ийн мишийг <span className="font-bold">тэр өөрөө</span> засна.
            <br />
            Realtime sync идэвхтэй — та шууд харах болно. ♡
          </div>
        )}

        <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-night/50">
          <Sparkles size={13} /> Бүх өөрчлөлт автоматаар хадгалагдана
          <Moon size={13} /> <PartyPopper size={13} />
        </p>
      </div>
    </div>
  );
}
