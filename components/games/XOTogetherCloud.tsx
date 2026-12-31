"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Crown, Plus, RotateCcw, Swords, Wifi, WifiOff } from "lucide-react";
import { useXoGame, type XoGame } from "@/hooks/useCloud";
import { useCouple } from "@/components/CoupleProvider";
import { usePresence } from "@/hooks/useCloud";
import { sounds } from "@/lib/sound";

function markOf(game: XoGame, userId: string): "X" | "O" | null {
  if (game.players.X === userId) return "X";
  if (game.players.O === userId) return "O";
  return null;
}

export function XOTogetherCloud() {
  const { games, createGame, joinGame, makeMove, myMark, refresh } = useXoGame();
  const { user, member, partner, coupleId } = useCouple();
  const { isOnline } = usePresence();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const active = games.filter((g) => g.status === "active");
  const finished = games.filter((g) => g.status === "finished");
  const current = games.find((g) => g.id === selectedId) ?? active[0] ?? finished[0] ?? null;

  const nameOf = (uid?: string | null) => {
    if (!uid) return "—";
    if (uid === member?.user_id) return member.display_name;
    if (uid === partner?.user_id) return partner.display_name;
    return "Тоглогч";
  };

  const myTurn = current?.turnUserId === user?.id;
  const mySymbol = current ? myMark(current) : null;
  const canJoin = current && !current.players.O && current.players.X !== user?.id;

  const onCell = (pos: number) => {
    if (!current || !myTurn || current.board[pos]) return;
    sounds.pop();
    void makeMove(current.id, pos);
  };

  const newGame = async () => {
    setBusy(true);
    const g = await createGame();
    setBusy(false);
    if (g) setSelectedId(g.id);
  };

  return (
    <div className="mx-auto max-w-sm space-y-4">
      {/* lobby */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold">XO — 2 төхөөрөмж</p>
        <button onClick={() => void newGame()} disabled={busy} className="btn-primary !px-4 !py-2 text-xs">
          <Plus size={14} /> Шинэ тоглоом
        </button>
      </div>

      {active.length === 0 && finished.length === 0 && (
        <div className="rounded-2xl bg-white/50 p-6 text-center text-sm text-night/60">
          <Swords size={28} className="mx-auto mb-2 text-lavender-deep" />
          Тоглоом байхгүй. <span className="font-bold">Шинэ тоглоом</span> үүсгэж, invite дарж neighbor-тоо дамжуулна.
        </div>
      )}

      {/* active games list */}
      {active.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {active.map((g) => (
            <button
              key={g.id}
              onClick={() => setSelectedId(g.id)}
              className={`rounded-full px-3 py-1 text-xs font-bold ${current?.id === g.id ? "bg-night text-cream" : "bg-white/60 text-night/70"}`}
            >
              #{g.id.slice(0, 4)} · {g.players.O ? "бүгд" : "1/2"}
            </button>
          ))}
        </div>
      )}

      {current && (
        <div className="space-y-3">
          {/* status */}
          <div className="flex items-center justify-between rounded-2xl bg-white/50 px-4 py-2.5 text-xs">
            <span className="font-bold">
              {current.status === "finished"
                ? current.winner === "draw"
                  ? "🤝 Тэнцсэн!"
                  : `🎉 ${nameOf(current.winner === "X" ? current.players.X : current.players.O)} ялалт!`
                : myTurn
                  ? "Таны ээлж!"
                  : `${nameOf(current.turnUserId)}-ийн ээлж`}
            </span>
            <span className="flex items-center gap-1 text-night/50">
              {isOnline(partner?.user_id) ? <Wifi size={12} className="text-emerald-600" /> : <WifiOff size={12} />}
              {partner?.display_name ?? "Тэр"}
            </span>
          </div>

          {/* board */}
          <div className="grid grid-cols-3 gap-2.5">
            {current.board.map((cell, i) => {
              const inLine = false;
              void inLine;
              return (
                <motion.button
                  key={i}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => onCell(i)}
                  disabled={!myTurn || !!cell || current.status !== "active"}
                  className={`flex aspect-square items-center justify-center rounded-2xl border text-4xl font-extrabold transition-colors ${
                    cell === "X" ? "text-lavender-deep" : "text-blush-deep"
                  } ${
                    !cell && myTurn && current.status === "active"
                      ? "border-lavender bg-white/80 hover:bg-white cursor-pointer"
                      : "border-lavender/40 bg-white/60"
                  }`}
                >
                  {cell ?? ""}
                </motion.button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-night/50">
            <span>
              X: {nameOf(current.players.X)} {mySymbol === "X" && "(та)"} · O: {nameOf(current.players.O) || "хүлээж байна…"}{" "}
              {mySymbol === "O" && "(та)"}
            </span>
            {current.status === "finished" && current.winner && current.winner !== "draw" && (
              <span className="flex items-center gap-1 font-bold text-blush-deep">
                <Crown size={13} /> {nameOf(current.winner === "X" ? current.players.X : current.players.O)}
              </span>
            )}
          </div>

          {canJoin && (
            <button
              onClick={() => {
                sounds.win();
                void joinGame(current.id);
              }}
              className="btn-primary w-full"
            >
              <Swords size={15} /> Тоглоомд нэгдэх
            </button>
          )}

          {current.status === "finished" && (
            <button onClick={() => void newGame()} disabled={busy} className="btn-ghost w-full">
              <RotateCcw size={14} /> Шинэ раунд
            </button>
          )}
        </div>
      )}

      {finished.length > 0 && current?.status !== "finished" && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-night/45">Дууссан тоглоомууд</p>
          {finished.slice(0, 5).map((g) => (
            <button
              key={g.id}
              onClick={() => setSelectedId(g.id)}
              className="flex w-full items-center justify-between rounded-2xl bg-white/50 px-4 py-2.5 text-xs font-bold"
            >
              <span>XO #{g.id.slice(0, 4)}</span>
              <span className="text-night/60">
                {g.winner === "draw" ? "🤝 Тэнцсэн" : `🏆 ${nameOf(g.winner === "X" ? g.players.X : g.players.O)}`}
              </span>
            </button>
          ))}
        </div>
      )}

      <button onClick={() => void refresh()} className="block w-full text-center text-[11px] font-bold text-night/40 hover:text-night">
        ⟳ Realtime sync
      </button>
      <p className="text-center text-[10px] text-night/40">Тоглоомын байдал PostgreSQL-д хадгалагдана, realtime дамжина.</p>
    </div>
  );
}
