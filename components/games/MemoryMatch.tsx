"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { PartyPopper, RotateCcw } from "lucide-react";
import { saveScore, getBestScore } from "@/lib/data";
import { sounds } from "@/lib/sound";

const ICONS = ["💌", "🌙", "⭐", "🧸", "💐", "🎀", "🍓", "🎈"];

interface Card {
  id: number;
  icon: string;
  pair: number;
  flipped: boolean;
  matched: boolean;
}

function buildDeck(): Card[] {
  const deck: Card[] = [];
  ICONS.forEach((icon, pair) => {
    deck.push({ id: pair * 2, icon, pair, flipped: false, matched: false });
    deck.push({ id: pair * 2 + 1, icon, pair, flipped: false, matched: false });
  });
  return deck;
}

function shuffleDeck(): Card[] {
  const deck = buildDeck();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function MemoryMatch({ scoreSink }: { scoreSink?: { submit?: (score: number, detail?: Record<string, unknown>) => void; best?: number } }) {
  const [cards, setCards] = useState<Card[]>(buildDeck);
  const [open, setOpen] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [lock, setLock] = useState(false);
  const [won, setWon] = useState(false);
  const [best, setBest] = useState(scoreSink?.best ?? 999);

  useEffect(() => {
    setCards(shuffleDeck());
  }, []);

  useEffect(() => {
    if (scoreSink?.best !== undefined) setBest(scoreSink.best);
    else setBest(getBestScore("memory-match") || 999);
  }, [scoreSink?.best]);

  const reset = () => {
    setCards(shuffleDeck());
    setOpen([]);
    setMoves(0);
    setMatchedPairs(0);
    setWon(false);
    setLock(false);
    sounds.click();
  };

  const flip = (card: Card) => {
    if (lock || card.flipped || card.matched || open.length === 2) return;
    sounds.flip();
    const next = cards.map((c) => (c.id === card.id ? { ...c, flipped: true } : c));
    setCards(next);
    const newOpen = [...open, card.id];
    setOpen(newOpen);

    if (newOpen.length === 2) {
      setMoves((m) => m + 1);
      setLock(true);
      const [a, b] = newOpen.map((id) => next.find((c) => c.id === id)!);
      if (a.pair === b.pair) {
        setTimeout(() => {
          setCards((prev) => prev.map((c) => (c.pair === a.pair ? { ...c, matched: true } : c)));
          setMatchedPairs((p) => {
            const np = p + 1;
            if (np === ICONS.length) {
              setWon(true);
              const score = moves + 1;
              if (scoreSink?.submit) {
                void scoreSink.submit(score, { moves: score });
              } else if (score < best) {
                saveScore("memory-match", score, `${score} moves`);
                setBest(score);
              }
              sounds.win();
            }
            return np;
          });
          setOpen([]);
          setLock(false);
        }, 500);
      } else {
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) => (newOpen.includes(c.id) ? { ...c, flipped: false } : c))
          );
          setOpen([]);
          setLock(false);
        }, 800);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm">
          <span className="font-bold">Хос: {moves}</span>
          <span className="mx-2 text-night/30">·</span>
          <span className="font-bold">Хосол: {matchedPairs}/{ICONS.length}</span>
          <span className="mx-2 text-night/30">·</span>
          <span className="text-xs text-night/50">Best: {best === 999 ? "—" : best}</span>
        </div>
        <button onClick={reset} className="btn-ghost !px-3 !py-1.5 text-xs">
          <RotateCcw size={14} /> Дахин
        </button>
      </div>

      {won && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-lavender-light to-blush/60 px-4 py-3 text-sm font-extrabold"
        >
          <PartyPopper size={18} /> Бүгдийг олсон! {moves} хос!
        </motion.div>
      )}

      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        {cards.map((card) => (
          <motion.button
            key={card.id}
            whileTap={{ scale: 0.94 }}
            onClick={() => flip(card)}
            className="relative aspect-square [perspective:600px]"
            aria-label={card.flipped || card.matched ? card.icon : "Нууц карт"}
          >
            <motion.div
              className="absolute inset-0"
              style={{ transformStyle: "preserve-3d" }}
              animate={{ rotateY: card.flipped || card.matched ? 180 : 0 }}
              transition={{ duration: 0.4 }}
            >
              {/* back */}
              <div
                className="absolute inset-0 flex items-center justify-center rounded-2xl border border-lavender/50 bg-gradient-to-br from-lavender to-lavender-deep text-xl text-white shadow-sm"
                style={{ backfaceVisibility: "hidden" }}
              >
                ♡
              </div>
              {/* front */}
              <div
                className={`absolute inset-0 flex items-center justify-center rounded-2xl border text-3xl shadow-sm ${
                  card.matched
                    ? "border-blush-deep/60 bg-blush-light"
                    : "border-lavender/40 bg-white/90"
                }`}
                style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
              >
                {card.icon}
              </div>
            </motion.div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
