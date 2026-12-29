"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { RotateCcw, Trophy } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { sounds } from "@/lib/sound";

type Cell = "X" | "O" | null;

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function winnerOf(board: Cell[]): { winner: "X" | "O" | "draw"; line: number[] | null } {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as "X" | "O", line };
    }
  }
  return board.every(Boolean) ? { winner: "draw", line: null } : { winner: null as never, line: null };
}

export function XOTogether() {
  const { settings } = useApp();
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<"X" | "O">("X");
  const [score, setScore] = useState({ X: 0, O: 0, draws: 0 });
  const [winLine, setWinLine] = useState<number[] | null>(null);
  const [lastWinner, setLastWinner] = useState<"X" | "O" | "draw" | null>(null);

  const p1 = settings.yourName;
  const p2 = settings.partnerName;
  const nameOf = (m: "X" | "O") => (m === "X" ? p1 : p2);

  const play = (i: number) => {
    if (board[i] || winLine !== null || lastWinner === "draw") return;
    const next = [...board];
    next[i] = turn;
    sounds.pop();
    const res = winnerOf(next);
    setBoard(next);

    if (res.winner === "draw") {
      setLastWinner("draw");
      setScore((s) => ({ ...s, draws: s.draws + 1 }));
      sounds.goodnight();
      return;
    }
    if (res.winner) {
      setWinLine(res.line);
      setLastWinner(res.winner);
      setScore((s) => ({ ...s, [res.winner as "X" | "O"]: s[res.winner as "X" | "O"] + 1 }));
      sounds.win();
      return;
    }
    setTurn(turn === "X" ? "O" : "X");
  };

  const resetRound = () => {
    setBoard(Array(9).fill(null));
    setTurn("X");
    setWinLine(null);
    setLastWinner(null);
    sounds.click();
  };

  const resetAll = () => {
    resetRound();
    setScore({ X: 0, O: 0, draws: 0 });
  };

  const status = lastWinner === "draw"
    ? "🤝 Тэнцсэн!"
    : lastWinner
      ? `🎉 ${nameOf(lastWinner)} ялалт!`
      : `${nameOf(turn)} ээлж`;

  return (
    <div className="mx-auto max-w-sm space-y-4">
      {/* scoreboard */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className={`rounded-2xl px-2 py-3 ${turn === "X" && !lastWinner ? "bg-lavender-light shadow" : "bg-white/50"}`}>
          <p className="text-[10px] font-bold uppercase text-night/50">{p1}</p>
          <p className="font-hand text-3xl text-lavender-deep">{score.X}</p>
          <p className="text-[10px] font-bold text-blush-deep">X</p>
        </div>
        <div className="rounded-2xl bg-white/50 px-2 py-3">
          <p className="text-[10px] font-bold uppercase text-night/50">Тэнцсэн</p>
          <p className="font-hand text-3xl text-night/60">{score.draws}</p>
        </div>
        <div className={`rounded-2xl px-2 py-3 ${turn === "O" && !lastWinner ? "bg-blush-light shadow" : "bg-white/50"}`}>
          <p className="text-[10px] font-bold uppercase text-night/50">{p2}</p>
          <p className="font-hand text-3xl text-blush-deep">{score.O}</p>
          <p className="text-[10px] font-bold text-lavender-deep">O</p>
        </div>
      </div>

      <p className="text-center text-sm font-extrabold">{status}</p>

      <div className="grid grid-cols-3 gap-2.5">
        {board.map((cell, i) => {
          const inLine = winLine?.includes(i);
          return (
            <motion.button
              key={i}
              whileTap={{ scale: 0.9 }}
              onClick={() => play(i)}
              className={`flex aspect-square items-center justify-center rounded-2xl border text-4xl font-extrabold transition-colors ${
                inLine
                  ? "border-blush-deep bg-blush-light shadow-heart"
                  : "border-lavender/40 bg-white/70 hover:bg-white"
              } ${cell === "X" ? "text-lavender-deep" : "text-blush-deep"}`}
            >
              {cell}
            </motion.button>
          );
        })}
      </div>

      <div className="flex justify-center gap-3">
        <button onClick={resetRound} className="btn-ghost !py-2 text-xs">
          <RotateCcw size={14} /> Шинэ раунд
        </button>
        <button onClick={resetAll} className="btn-dark !py-2 text-xs">
          <Trophy size={14} /> Бүгдийг дахин
        </button>
      </div>
      <p className="text-center text-[11px] text-night/45">
        Ижил төхөөрөмж дээр 2 тоглогч — online multiplayer биш.
      </p>
    </div>
  );
}
