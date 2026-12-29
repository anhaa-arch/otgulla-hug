"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Play, RotateCcw } from "lucide-react";
import { saveScore, getBestScore } from "@/lib/data";
import { sounds } from "@/lib/sound";

const HEARTS = ["❤️", "🩷", "💗", "💖", "💝", "💕", "💘", "💓"];
const DURATION = 30;

export interface ScoreSink {
  submit?: (score: number, detail?: Record<string, unknown>) => void;
  best?: number;
}

interface FallingHeart {
  id: number;
  x: number;
  emoji: string;
  size: number;
  duration: number;
  caught?: boolean;
}

export function HeartCatcher({ scoreSink }: { scoreSink?: ScoreSink }) {
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [hearts, setHearts] = useState<FallingHeart[]>([]);
  const [best, setBest] = useState(scoreSink?.best ?? 0);
  useEffect(() => {
    if (scoreSink?.best !== undefined) setBest(scoreSink.best);
    else setBest(getBestScore("heart-catcher"));
  }, [scoreSink?.best]);
  const idRef = useRef(0);
  const spawnRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = useCallback(() => {
    setRunning(false);
    if (spawnRef.current) clearInterval(spawnRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    setHearts([]);
    const finalScore = score;
    if (scoreSink?.submit) {
      void scoreSink.submit(finalScore, { duration: DURATION });
    } else {
      saveScore("heart-catcher", Math.max(best, finalScore));
    }
    setBest((b) => Math.max(b, finalScore));
    sounds.win();
  }, [best, score, scoreSink]);

  const start = () => {
    setScore(0);
    setTimeLeft(DURATION);
    setHearts([]);
    setRunning(true);
    sounds.click();

    spawnRef.current = setInterval(() => {
      const id = ++idRef.current;
      setHearts((prev) => [
        ...prev.slice(-30),
        {
          id,
          x: 5 + Math.random() * 88,
          emoji: HEARTS[Math.floor(Math.random() * HEARTS.length)],
          size: 24 + Math.random() * 22,
          duration: 2.6 + Math.random() * 1.6,
        },
      ]);
    }, 650);

    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          stop();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  useEffect(
    () => () => {
      if (spawnRef.current) clearInterval(spawnRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    },
    []
  );

  const catchHeart = (id: number) => {
    setHearts((prev) => prev.map((h) => (h.id === id ? { ...h, caught: true } : h)));
    setScore((s) => s + 1);
    sounds.pop();
    setTimeout(() => setHearts((prev) => prev.filter((h) => h.id !== id)), 250);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-bold">Оноо: <span className="text-blush-deep">{score}</span></p>
          <p className="text-xs text-night/50">Хамгийн сайн: {best}</p>
        </div>
        <div className="flex items-center gap-3">
          {running && (
            <span className={`text-sm font-extrabold ${timeLeft <= 5 ? "text-blush-deep animate-pulse" : ""}`}>
              ⏱ {timeLeft}s
            </span>
          )}
          <button onClick={start} className="btn-primary !py-2">
            {running ? <RotateCcw size={15} /> : <Play size={15} />}
            {running ? "Дахин" : "Эхлэх"}
          </button>
        </div>
      </div>

      <div
        className="relative h-[420px] overflow-hidden rounded-3xl border border-lavender/40 bg-gradient-to-b from-lavender-light/50 via-cream to-blush-light"
        onClick={() => !running && start()}
      >
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-night/60">
            <span className="animate-float text-6xl">💗</span>
            <p className="text-sm font-bold">Буурч буй зүрхнүүдийг барь!</p>
            <p className="text-xs">30 секунд · кадр дээр дарж зүрх барина</p>
          </div>
        )}
        {hearts.map((h) => (
          <motion.button
            key={h.id}
            className="absolute select-none"
            style={{ left: `${h.x}%`, fontSize: h.size, top: "-40px" }}
            initial={{ y: 0, opacity: 1 }}
            animate={
              h.caught
                ? { y: -60, scale: 1.6, opacity: 0 }
                : { y: "110vh", opacity: [1, 1, 0.9] }
            }
            transition={
              h.caught
                ? { duration: 0.25 }
                : { duration: h.duration, ease: "linear" }
            }
            onClick={(e) => {
              e.stopPropagation();
              catchHeart(h.id);
            }}
            onAnimationComplete={() => {
              if (!h.caught) setHearts((prev) => prev.filter((x) => x.id !== h.id));
            }}
          >
            {h.emoji}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
