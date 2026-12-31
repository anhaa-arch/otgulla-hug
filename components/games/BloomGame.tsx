"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Flower2, RotateCcw, Sparkles } from "lucide-react";
import { sounds } from "@/lib/sound";

const ROUNDS = 8;
const GROW_MS = 1400;

interface Props {
  scoreSink?: { submit: (score: number, detail?: Record<string, unknown>) => void; best?: number };
}

/** Цэцэглэлт — press when the flower is fully bloomed. Couple-themed timing game. */
export function BloomGame({ scoreSink }: Props) {
  const [phase, setPhase] = useState<"idle" | "growing" | "done">("idle");
  const [round, setRound] = useState(0);
  const [total, setTotal] = useState(0);
  const [bloom, setBloom] = useState(0); // 0..1
  const [feedback, setFeedback] = useState<string | null>(null);
  const startRef = useRef(0);
  const rafRef = useRef(0);

  const stopAnim = () => cancelAnimationFrame(rafRef.current);

  const startRound = useCallback(() => {
    stopAnim();
    setFeedback(null);
    setBloom(0);
    setPhase("growing");
    startRef.current = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - startRef.current) / GROW_MS);
      setBloom(t);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => () => stopAnim(), []);

  const press = () => {
    if (phase !== "growing") {
      if (phase === "idle") startRound();
      return;
    }
    stopAnim();
    const t = Math.min(1, (performance.now() - startRef.current) / GROW_MS);
    // perfect at t=1; score = closeness
    const pts = Math.max(0, Math.round(100 - Math.abs(t - 1) * 140));
    setTotal((s) => s + pts);
    setFeedback(pts >= 90 ? "Маш сайхан! 🌸" : pts >= 70 ? "Сайн! 💐" : pts >= 40 ? "Боломжтой 🙂" : "Хоцрохов 🚿");
    sounds.pop();
    if (round + 1 >= ROUNDS) {
      setPhase("done");
      sounds.win();
      scoreSink?.submit(total + pts, { rounds: ROUNDS });
    } else {
      setRound((r) => r + 1);
      setTimeout(startRound, 900);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        press();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, round, total]);

  const scale = 0.55 + bloom * 0.65;
  const petals = 8;

  return (
    <div className="flex flex-col items-center gap-4 py-4 text-center">
      <div className="flex items-center gap-2 text-sm font-bold text-night/60">
        <Flower2 size={16} className="text-blush-deep" />
        Цэцэглэлт — цэцэг fullest дарна уу ({round + 1}/{ROUNDS})
      </div>

      {/* flower */}
      <button onClick={press} className="relative flex h-52 w-52 items-center justify-center outline-none">
        <motion.div
          className="absolute bottom-4 h-16 w-2 rounded-full bg-emerald-500/80"
          animate={{ height: 30 + bloom * 50 }}
        />
        <motion.div
          className="absolute bottom-4 h-10 w-10 rounded-full bg-emerald-600/70"
          animate={{ scale: 0.7 + bloom * 0.5 }}
          style={{ rotate: -20 }}
        />
        <div className="relative" style={{ transform: `scale(${scale})`, transformOrigin: "bottom center" }}>
          {Array.from({ length: petals }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute h-10 w-10 rounded-full bg-gradient-to-br from-blush to-lavender"
              style={{
                left: "50%",
                top: "50%",
                marginLeft: -20,
                marginTop: -20,
                transform: `rotate(${(360 / petals) * i}deg) translateY(${-26 * bloom - 4}px)`,
                opacity: 0.35 + bloom * 0.65,
              }}
            />
          ))}
          <div className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-[#F2C879] to-[#E8A0B4]" />
        </div>
      </button>

      {phase === "idle" && (
        <button onClick={startRound} className="btn-primary">
          <Sparkles size={15} /> Эхлэх
        </button>
      )}
      {phase === "growing" && <p className="text-sm font-bold text-lavender-deep animate-pulse">ДАР! 🌸</p>}
      {feedback && <p className="font-hand text-2xl text-blush-deep">{feedback}</p>}

      {phase === "done" && (
        <div className="space-y-3">
          <p className="text-lg font-extrabold">
            Оноо: {total} {scoreSink?.best ? `(Хамгийн сайн: ${scoreSink.best})` : ""}
          </p>
          <button onClick={() => { setPhase("idle"); setRound(0); setTotal(0); sounds.click(); }} className="btn-ghost">
            <RotateCcw size={14} /> Дахин тоглох
          </button>
        </div>
      )}
      <p className="text-[11px] text-night/50">Space эсвэл товчийг дарна уу</p>
    </div>
  );
}
