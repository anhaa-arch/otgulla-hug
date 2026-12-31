"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Trophy, Star } from "lucide-react";
import { HeartCatcher } from "@/components/games/HeartCatcher";
import { MemoryMatch } from "@/components/games/MemoryMatch";
import { RoadmapGame } from "@/components/games/RoadmapGame";
import { XOTogether } from "@/components/games/XOTogether";
import { XOTogetherCloud } from "@/components/games/XOTogetherCloud";
import { BloomGame } from "@/components/games/BloomGame";
import { SignalGame } from "@/components/games/SignalGame";
import { useGameScores } from "@/hooks/useCloud";
import { useCouple } from "@/components/CoupleProvider";
import { getBestScore, getScores } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/config";
import { useRouter } from "next/navigation";
import { sounds } from "@/lib/sound";

const GAMES = [
  { id: "catcher", label: "Зүрх барих", emoji: "💗", color: "from-pink-400 to-rose-500", desc: "30 секунд" },
  { id: "memory", label: "Сонин хос", emoji: "🧩", color: "from-purple-400 to-indigo-500", desc: "Хос хайх" },
  { id: "xo", label: "XO Хос", emoji: "❌⭕", color: "from-blue-400 to-cyan-500", desc: "2 төхөөрөмжөөр" },
  { id: "roadmap", label: "Хайрын зам", emoji: "💝", color: "from-rose-400 to-pink-500", desc: "Аялал" },
  { id: "bloom", label: "Цэцэглэлт", emoji: "🌸", color: "from-green-400 to-teal-500", desc: "Цаг тоолуур" },
  { id: "signal", label: "Зүрхний дохио", emoji: "⚡", color: "from-yellow-400 to-red-500", desc: "Reaction" },
] as const;

type GameId = (typeof GAMES)[number]["id"];

export default function GamesPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [selectedGame, setSelectedGame] = useState<GameId | null>(null);
  const { submitScore, bestFor } = useGameScores();
  const { member, coupleId } = useCouple();
  const useCloud = configured && Boolean(coupleId);
  const [localScores, setLocalScores] = useState<ReturnType<typeof getScores>>([]);

  useEffect(() => {
    setLocalScores(getScores());
  }, []);

  const sinkFor = (type: "heart-catcher" | "memory" | "bloom" | "signal") =>
    useCloud
      ? {
          submit: (s: number, d?: Record<string, unknown>) => void submitScore(type, s, d),
          best: bestFor(type, member?.user_id) || undefined,
        }
      : undefined;

  const getBestScoreForGame = (gameId: GameId) => {
    const typeMap: Record<GameId, string> = {
      catcher: "heart-catcher",
      memory: "memory",
      roadmap: "roadmap",
      bloom: "bloom",
      signal: "signal",
      xo: "xo",
    };

    if (useCloud) {
      const type = typeMap[gameId];
      if (type === "xo" || type === "roadmap") return "—";
      return bestFor(type, member?.user_id)?.toString() || "—";
    }

    const type = typeMap[gameId];
    if (type === "xo" || type === "roadmap") return "—";
    return localScores.find((s) => s.gameId === type)?.best?.toString() || "—";
  };

  if (selectedGame) {
    if (selectedGame === "roadmap") {
      return (
        <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-pink-100 via-purple-100 to-rose-100">
          <button
            onClick={() => setSelectedGame(null)}
            className="absolute top-4 left-4 z-40 p-2 bg-white/85 backdrop-blur-md rounded-full shadow-lg hover:bg-white transition-colors"
            aria-label="Буцах"
          >
            <ArrowLeft size={24} className="text-purple-600" />
          </button>
          <div className="w-full h-full overflow-y-auto pt-14">
            <RoadmapGame />
          </div>
        </div>
      );
    }

    return (
      <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-indigo-100 via-purple-100 to-pink-100">
        <button
          onClick={() => setSelectedGame(null)}
          className="absolute top-4 left-4 z-30 p-2 bg-white/80 backdrop-blur-md rounded-full shadow-lg hover:bg-white transition-colors"
          aria-label="Буцах"
        >
          <ArrowLeft size={24} className="text-purple-600" />
        </button>

        <div className="absolute inset-0 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl">
            {selectedGame === "catcher" && <HeartCatcher scoreSink={sinkFor("heart-catcher")} />}
            {selectedGame === "memory" && <MemoryMatch scoreSink={sinkFor("memory")} />}
            {selectedGame === "xo" && (useCloud ? <XOTogetherCloud /> : <XOTogether />)}
            {selectedGame === "bloom" && <BloomGame scoreSink={sinkFor("bloom")} />}
            {selectedGame === "signal" && <SignalGame scoreSink={sinkFor("signal")} />}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-indigo-100 via-purple-100 to-pink-100">
      {/* Arcade header */}
      <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-r from-purple-500 via-pink-500 to-rose-500 p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-3xl">🎮</span>
            <h1 className="font-hand text-2xl text-white font-bold">Аркад</h1>
          </div>
          <div className="flex items-center gap-1 bg-white/20 backdrop-blur-sm rounded-full px-3 py-1">
            <Trophy size={16} className="text-yellow-300" />
            <span className="text-white font-bold text-sm">Шагнал</span>
          </div>
        </div>
      </div>

      {/* Game grid */}
      <div className="absolute inset-0 pt-20 pb-4 px-4 overflow-y-auto">
        <div className="grid grid-cols-2 gap-4 max-w-2xl mx-auto">
          {GAMES.map((game) => (
            <motion.button
              key={game.id}
              whileHover={{ scale: 1.05, y: -5 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => { setSelectedGame(game.id); sounds.pop(); }}
              className="relative bg-white/90 backdrop-blur-md rounded-3xl p-4 shadow-xl overflow-hidden"
            >
              {/* Background gradient */}
              <div className={`absolute inset-0 bg-gradient-to-br ${game.color} opacity-20`} />

              {/* Game icon */}
              <div className="relative text-5xl mb-2">{game.emoji}</div>

              {/* Game name */}
              <h3 className="relative font-bold text-gray-800 text-sm">{game.label}</h3>

              {/* Best score badge - hide for roadmap */}
              {game.id !== "roadmap" && (
                <div className="relative mt-2 flex items-center gap-1 bg-purple-100 rounded-full px-2 py-1 w-fit">
                  <Star size={12} className="text-purple-600" />
                  <span className="text-xs font-bold text-purple-700">{getBestScoreForGame(game.id)}</span>
                </div>
              )}

              {/* Play button */}
              <div className="relative mt-3 py-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl text-white font-bold text-xs">
                Тоглох
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Decorative elements */}
      <div className="absolute bottom-20 left-10 text-4xl animate-bounce">⭐</div>
      <div className="absolute bottom-32 right-16 text-3xl animate-pulse">🎯</div>
      <div className="absolute top-32 right-10 text-3xl animate-spin" style={{ animationDuration: "3s" }}>🎪</div>
    </div>
  );
}
