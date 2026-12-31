"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Heart, RotateCcw, Zap } from "lucide-react";
import { sounds } from "@/lib/sound";

const ROUNDS = 5;

interface Props {
  scoreSink?: { submit: (score: number, detail?: Record<string, unknown>) => void; best?: number };
}

/** Зүрхний дохио — tap the heart the instant it appears. Reaction duel vs partner's best. */
export function SignalGame({ scoreSink }: Props) {
  const [phase, setPhase] = useState<"idle" | "wait" | "go" | "result">("idle");
  const [round, setRound] = useState(0);
  const [times, setTimes] = useState<number[]>([]);
  const [early, setEarly] = useState(false);
  const goAt = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  const startRound = useCallback(() => {
    clearTimer();
    setEarly(false);
    setPhase("wait");
    const delay = 900 + Math.random() * 2200;
    timerRef.current = setTimeout(() => {
      goAt.current = performance.now();
      setPhase("go");
      sounds.pop();
    }, delay);
  }, []);

  useEffect(() => () => clearTimer(), []);

  const tap = () => {
    if (phase === "idle") {
      setPhase("wait");
      startRound();
      return;
    }
    if (phase === "wait") {
      setEarly(true);
      clearTimer();
      setPhase("result");
      return;
    }
    if (phase !== "go") return;
    const ms = Math.round(performance.now() - goAt.current);
    const next = [...times, ms];
    setTimes(next);
    sounds.kiss();
    if (round + 1 >= ROUNDS) {
      const avg = Math.round(next.reduce((a, b) => a + b, 0) / next.length);
      const score = Math.max(0, 5000 - avg);
      setPhase("result");
      sounds.win();
      scoreSink?.submit(score, { avgMs: avg, times: next });
    } else {
      setRound((r) => r + 1);
      setTimeout(startRound, 800);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        tap();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, round, times]);

  const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null;
  const score = avg !== null ? Math.max(0, 5000 - avg) : null;

  return (
    <div className="flex flex-col items-center gap-4 py-4 text-center">
      <div className="flex items-center gap-2 text-sm font-bold text-night/60">
        <Zap size={16} className="text-lavender-deep" />
        Зүрхний дохио — 💗 гарч ирмэгц дарна ({round + 1}/{ROUNDS})
      </div>

      <motion.button
        onClick={tap}
        whileTap={{ scale: 0.94 }}
        animate={phase === "go" ? { scale: [1, 1.12, 1] } : {}}
        transition={phase === "go" ? { duration: 0.4, repeat: Infinity } : {}}
        className={`relative flex h-44 w-44 items-center justify-center rounded-full border-4 text-6xl shadow-glow transition-colors ${
          phase === "wait"
            ? "border-night/20 bg-white/60"
            : phase === "go"
            ? "border-blush-deep bg-gradient-to-br from-blush to-lavender"
            : "border-lavender/50 bg-gradient-to-br from-lavender-light to-blush/60"
        }`}
      >
        {phase === "wait" ? "⏳" : phase === "go" ? "💗" : "💤"}
      </motion.button>

      <p className="text-sm font-bold">
        {phase === "idle" && "Бэлэн бол — дарна уу"}
        {phase === "wait" && "...хүлээж байна (эрт дарвал оноо хасагдана)"}
        {phase === "go" && "Одоо! 💗"}
        {phase === "result" && early && "Эрт дарлаа! 😅"}
      </p>

      {times.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {times.map((t, i) => (
            <span key={i} className="chip !text-[10px]">{t}ms</span>
          ))}
        </div>
      )}

      {phase === "result" && !early && (
        <div className="space-y-3">
          <p className="text-lg font-extrabold">
            Дундаж: {avg}ms — Оноо: {score} {scoreSink?.best ? `(Хамгийн сайн: ${scoreSink.best})` : ""}
          </p>
          <button
            onClick={() => { setPhase("idle"); setRound(0); setTimes([]); sounds.click(); }}
            className="btn-ghost"
          >
            <RotateCcw size={14} /> Дахин тоглох
          </button>
        </div>
      )}
      <p className="text-[11px] text-night/50">Space эсвэл товчийг дарна уу</p>
    </div>
  );
}
