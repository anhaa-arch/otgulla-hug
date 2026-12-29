"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Brain, Gamepad2, Heart, Puzzle, Users } from "lucide-react";
import { HeartCatcher } from "@/components/games/HeartCatcher";
import { MemoryMatch } from "@/components/games/MemoryMatch";
import { QuizGame } from "@/components/games/QuizGame";
import { XOTogether } from "@/components/games/XOTogether";
import { XOTogetherCloud } from "@/components/games/XOTogetherCloud";
import { useGameScores, useQuizQuestions } from "@/hooks/useCloud";
import { useCouple } from "@/components/CoupleProvider";
import { getBestScore, getScores } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/config";

const GAMES = [
  { id: "catcher", label: "Зүрх барих", icon: Heart, desc: "30 секунд" },
  { id: "memory", label: "Сонин хос", icon: Puzzle, desc: "Memory match" },
  { id: "xo", label: "XO Хос", icon: Users, desc: "2 төхөөрөмж" },
  { id: "quiz", label: "Би чамыг мэдэх үү?", icon: Brain, desc: "Quiz" },
] as const;

type GameId = (typeof GAMES)[number]["id"];

export default function GamesPage() {
  const configured = isSupabaseConfigured();
  const [game, setGame] = useState<GameId>("catcher");
  const { submitScore, bestFor, scores } = useGameScores();
  const { questions } = useQuizQuestions();
  const { member, partner } = useCouple();

  const sinkFor = (type: "heart-catcher" | "memory" | "quiz") =>
    configured
      ? {
          submit: (s: number, d?: Record<string, unknown>) => void submitScore(type, s, d),
          best: bestFor(type, member?.user_id) || undefined,
        }
      : undefined;

  const quizBest = useMemo(() => {
    if (!configured) return getBestScore("quiz") || undefined;
    return bestFor("quiz", member?.user_id) || undefined;
  }, [configured, bestFor, member?.user_id]);

  return (
    <div className="space-y-6">
      <header className="text-center">
        <h1 className="flex items-center justify-center gap-2 text-2xl font-extrabold sm:text-3xl">
          <Gamepad2 className="text-lavender-deep" /> Мини тоглоомууд
        </h1>
        <p className="mt-1 text-sm text-night/60">
          {configured ? "Realtime-sync идэвхтэй — оноо couple-д хадгалагдана." : "Local горим — оноо."}
        </p>
      </header>

      <div className="flex flex-wrap justify-center gap-2">
        {GAMES.map((g) => (
          <button
            key={g.id}
            onClick={() => setGame(g.id)}
            className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-all ${
              game === g.id
                ? "bg-gradient-to-r from-lavender to-blush text-night shadow-heart"
                : "bg-white/60 text-night/70 hover:bg-white"
            }`}
          >
            <g.icon size={16} />
            {g.label}
            <span className="text-[10px] font-semibold opacity-60">{g.desc}</span>
          </button>
        ))}
      </div>

      <motion.div
        key={game}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
      >
        {game === "catcher" && <HeartCatcher scoreSink={sinkFor("heart-catcher")} />}
        {game === "memory" && <MemoryMatch scoreSink={sinkFor("memory")} />}
        {game === "xo" && (configured ? <XOTogetherCloud /> : <XOTogether />)}
        {game === "quiz" && (
          <div className="space-y-5">
            <QuizGame scoreSink={quizBest !== undefined || configured ? { submit: (s, d) => void submitScore("quiz", s, d), best: quizBest } : undefined} questions={questions} />
            <QuizCompare />
          </div>
        )}
      </motion.div>

      <BestScores configured={configured} scores={scores} />
    </div>
  );
}

function BestScores({ configured, scores }: { configured: boolean; scores: { gameId: string; best: number; userId?: string }[] }) {
  const { member } = useCouple();
  const ids: { id: string; label: string }[] = [
    { id: "heart-catcher", label: "Зүрх барих" },
    { id: "memory", label: "Сонин хос" },
    { id: "quiz", label: "Quiz" },
  ];
  const localScores = configured ? [] : getScores();
  return (
    <div className="flex flex-wrap justify-center gap-3 text-xs">
      {ids.map(({ id, label }) => {
        let best = 0;
        if (configured) {
          best = scores.filter((s) => s.gameId === id && s.userId === member?.user_id).reduce((m, s) => Math.max(m, s.best), 0);
        } else {
          best = localScores.find((s) => s.gameId === id)?.best ?? 0;
        }
        return (
          <span key={id} className="chip">
            🏆 {label}: {best > 0 ? best : "—"}
          </span>
        );
      })}
    </div>
  );
}

function QuizCompare() {
  const configured = isSupabaseConfigured();
  const { scores } = useGameScores();
  const { member, partner } = useCouple();
  if (!configured) return null;

  const latestFor = (uid?: string) =>
    scores
      .filter((s) => s.gameId === "quiz" && s.userId === uid)
      .sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const mine = latestFor(member?.user_id);
  const theirs = latestFor(partner?.user_id);
  if (!mine && !theirs) return null;

  return (
    <div className="rounded-2xl border border-lavender/40 bg-white/50 p-4">
      <p className="mb-2 text-sm font-extrabold">📊 Сүүлчийн quiz результат</p>
      <div className="grid grid-cols-2 gap-3 text-center">
        <div>
          <p className="text-xs font-bold text-night/50">{member?.display_name ?? "Чи"}</p>
          <p className="font-hand text-3xl text-lavender-deep">{mine ? `${mine.best} оноо` : "—"}</p>
        </div>
        <div>
          <p className="text-xs font-bold text-night/50">{partner?.display_name ?? "Тэр"}</p>
          <p className="font-hand text-3xl text-blush-deep">{theirs ? `${theirs.best} оноо` : "—"}</p>
        </div>
      </div>
      {mine && theirs && (
        <p className="mt-2 text-center text-xs font-bold text-night/60">
          {mine.best === theirs.best
            ? "🤝 Тэнцсэн!"
            : mine.best > theirs.best
              ? `🏆 ${member?.display_name ?? "Чи"} ялалт!`
              : `🏆 ${partner?.display_name ?? "Тэр"} ялалт!`}
        </p>
      )}
    </div>
  );
}
