"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Pencil, Play, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { getQuizQuestions, saveQuizQuestions, saveScore, getBestScore } from "@/lib/data";
import { sounds } from "@/lib/sound";
import type { QuizQuestion } from "@/lib/types";

export function QuizGame({
  scoreSink,
  questions: externalQuestions,
}: {
  scoreSink?: { submit?: (score: number, detail?: Record<string, unknown>) => void; best?: number };
  questions?: QuizQuestion[];
}) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(
    () => externalQuestions ?? getQuizQuestions()
  );
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editList, setEditList] = useState<QuizQuestion[]>(questions);
  const [best, setBest] = useState(() => getBestScore("quiz"));

  const q = questions[idx];
  const total = questions.length;

  const answer = (i: number) => {
    if (picked !== null || !q) return;
    setPicked(i);
    if (i === q.answerIndex) {
      setScore((s) => s + 1);
      sounds.win();
    } else {
      sounds.pop();
    }
  };

  const next = () => {
    if (idx + 1 >= total) {
      setFinished(true);
      const final = score;
      if (scoreSink?.submit) {
        void scoreSink.submit(final, { correct: final, total });
      } else if (final > best) {
        saveScore("quiz", final, `${final}/${total}`);
        setBest(final);
      }
      sounds.win();
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  };

  const restart = () => {
    setIdx(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
    sounds.click();
  };

  useEffect(() => {
    if (externalQuestions) setQuestions(externalQuestions);
  }, [externalQuestions]);

  const startEdit = () => {
    setEditList(questions);
    setEditing(true);
  };

  const saveEdits = () => {
    const cleaned = editList.filter((qq) => qq.question.trim() && qq.options.filter((o) => o.trim()).length >= 2);
    const normalized = cleaned.map((qq) => ({
      ...qq,
      options: qq.options.filter((o) => o.trim()).slice(0, 4),
      answerIndex: Math.min(qq.answerIndex, Math.max(0, qq.options.filter((o) => o.trim()).length - 1)),
    }));
    setQuestions(normalized);
    saveQuizQuestions(normalized);
    setEditing(false);
    restart();
    sounds.win();
  };

  const updateQ = (i: number, patch: Partial<QuizQuestion>) => {
    setEditList((prev) => prev.map((qq, j) => (j === i ? { ...qq, ...patch } : qq)));
  };

  if (editing) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold">Сургалтын асуултууд засах</h3>
          <button onClick={() => setEditing(false)} className="btn-ghost !px-3 !py-1.5 text-xs">
            <X size={14} /> Болих
          </button>
        </div>
        {editList.map((qq, i) => (
          <div key={qq.id} className="card space-y-2">
            <div className="flex items-start gap-2">
              <input
                className="input flex-1"
                value={qq.question}
                onChange={(e) => updateQ(i, { question: e.target.value })}
                placeholder="Асуулт..."
              />
              <button
                onClick={() => setEditList((p) => p.filter((_, j) => j !== i))}
                className="rounded-xl bg-blush/60 p-2 text-night/60 hover:text-night"
              >
                <Trash2 size={16} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {qq.options.map((opt, oi) => (
                <div key={oi} className="flex items-center gap-2">
                  <input
                    className="input flex-1 !py-1.5 text-xs"
                    value={opt}
                    onChange={(e) => {
                      const opts = [...qq.options];
                      opts[oi] = e.target.value;
                      updateQ(i, { options: opts });
                    }}
                    placeholder={`Сонголт ${oi + 1}`}
                  />
                  <button
                    onClick={() => updateQ(i, { answerIndex: oi })}
                    className={`rounded-lg p-1.5 ${qq.answerIndex === oi ? "bg-lavender text-night" : "bg-white/60 text-night/40"}`}
                    title="Зөв хариулт болгох"
                  >
                    <Check size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
        <button
          onClick={() =>
            setEditList((p) => [
              ...p,
              { id: `q${Date.now()}`, question: "", options: ["", "", "", ""], answerIndex: 0 },
            ])
          }
          className="btn-ghost w-full"
        >
          <Plus size={15} /> Асуулт нэмэх
        </button>
        <button onClick={saveEdits} className="btn-primary w-full">
          <Check size={15} /> Хадгалах & Тоглох
        </button>
      </div>
    );
  }

  if (finished) {
    const pct = total ? Math.round((score / total) * 100) : 0;
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="card text-center">
        <p className="text-5xl">{pct >= 80 ? "🏆" : pct >= 50 ? "💛" : "📚"}</p>
        <h3 className="mt-2 text-xl font-extrabold">Тоглоом дууслаа!</h3>
        <p className="font-hand mt-1 text-4xl text-lavender-deep">
          {score}/{total} · {pct}%
        </p>
        <p className="mt-1 text-xs text-night/50">Хамгийн сайн: {best}/{total}</p>
        <div className="mt-5 flex justify-center gap-3">
          <button onClick={restart} className="btn-primary"><RotateCcw size={15} /> Дахин тоглох</button>
          <button onClick={startEdit} className="btn-ghost"><Pencil size={15} /> Асуулт засах</button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-bold">Асуулт {idx + 1}/{total}</span>
        <span className="font-bold text-blush-deep">Оноо: {score}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/60">
        <motion.div
          className="h-full bg-gradient-to-r from-lavender to-blush"
          animate={{ width: `${((idx + (picked !== null ? 1 : 0)) / total) * 100}%` }}
        />
      </div>

      {q ? (
        <motion.div
          key={q.id + idx}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          className="card space-y-4"
        >
          <h3 className="text-lg font-extrabold">{q.question}</h3>
          <div className="grid gap-2">
            {q.options.map((opt, i) => {
              const isPicked = picked === i;
              const isAnswer = q.answerIndex === i;
              const showResult = picked !== null;
              return (
                <button
                  key={i}
                  onClick={() => answer(i)}
                  disabled={picked !== null}
                  className={`rounded-2xl border px-4 py-3 text-left text-sm font-bold transition-all ${
                    showResult && isAnswer
                      ? "border-lavender-deep bg-lavender-light text-night"
                      : showResult && isPicked && !isAnswer
                        ? "border-blush-deep bg-blush-light/60 text-night/50 line-through"
                        : "border-lavender/40 bg-white/60 hover:bg-white hover:border-lavender"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {q.hint && picked === null && (
            <p className="text-xs italic text-night/45">Hint: {q.hint}</p>
          )}
          <AnimatePresence>
            {picked !== null && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center justify-between"
              >
                <p className="text-sm font-bold">
                  {picked === q.answerIndex ? "✅ Зөв!" : "❌ Буруу — зөв хариулт: " + q.options[q.answerIndex]}
                </p>
                <button onClick={next} className="btn-primary !py-2 text-xs">
                  {idx + 1 >= total ? "Дуусгах" : "Дараах"} <Play size={13} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      ) : (
        <div className="card text-center">
          <p className="text-sm text-night/60">Асуулт байхгүй байна.</p>
          <button onClick={startEdit} className="btn-primary mt-3"><Plus size={15} /> Асуулт нэмэх</button>
        </div>
      )}

      <button onClick={startEdit} className="mx-auto flex items-center gap-1.5 text-xs font-bold text-night/50 hover:text-night">
        <Pencil size={12} /> Асуултуудыг засах
      </button>
    </div>
  );
}
