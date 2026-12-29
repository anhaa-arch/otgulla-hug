"use client";

import { getJSON, setJSON, uid } from "./storage";
import type { Activity, GameScore, Interaction, InteractionKind, Letter, QuizQuestion } from "./types";
import { DEFAULT_LETTERS, DEFAULT_QUIZ_QUESTIONS } from "./constants";

const K = {
  interactions: "interactions",
  letters: "letters",
  activities: "activities",
  scores: "scores",
  quiz: "quiz",
};

export function getInteractions(): Interaction[] {
  return getJSON<Interaction[]>(K.interactions, []);
}

export function recordInteraction(
  kind: InteractionKind,
  opts: { from?: "you" | "partner"; message?: string } = {}
): Interaction {
  const item: Interaction = {
    id: uid(),
    kind,
    from: opts.from ?? "you",
    message: opts.message,
    createdAt: Date.now(),
    read: false,
  };
  const list = [item, ...getInteractions()].slice(0, 200);
  setJSON(K.interactions, list);
  addActivity(`Хайр илгээгдлээ: ${kind}`);
  return item;
}

export function markInteractionsRead(): void {
  const list = getInteractions();
  setJSON(K.interactions, list.map((i) => ({ ...i, read: true })));
}

export function unreadCount(): number {
  return getInteractions().filter((i) => !i.read && i.from === "partner").length;
}

export function getLetters(): Letter[] {
  const stored = getJSON<Letter[]>(K.letters, null as unknown as Letter[]);
  if (!Array.isArray(stored) || stored.length === 0) {
    setJSON(K.letters, DEFAULT_LETTERS);
    return DEFAULT_LETTERS;
  }
  return stored;
}

export function saveLetter(letter: Letter): void {
  const list = [letter, ...getLetters().filter((l) => l.id !== letter.id)];
  setJSON(K.letters, list);
  if (!letter.draft) addActivity("Шинэ захидал хадгалагдлаа 💌");
}

export function deleteLetter(id: string): void {
  setJSON(K.letters, getLetters().filter((l) => l.id !== id));
}

export function getActivities(): Activity[] {
  return getJSON<Activity[]>(K.activities, []);
}

export function addActivity(text: string): void {
  const list = [{ id: uid(), text, createdAt: Date.now() }, ...getActivities()].slice(0, 30);
  setJSON(K.activities, list);
}

export function getScores(): GameScore[] {
  return getJSON<GameScore[]>(K.scores, []);
}

export function saveScore(gameId: string, best: number, detail?: string): void {
  const list = getScores().filter((s) => s.gameId !== gameId);
  list.push({ gameId, best, detail, updatedAt: Date.now() });
  setJSON(K.scores, list);
}

export function getBestScore(gameId: string): number {
  return getScores().find((s) => s.gameId === gameId)?.best ?? 0;
}

export function getQuizQuestions(): QuizQuestion[] {
  const stored = getJSON<QuizQuestion[]>(K.quiz, null as unknown as QuizQuestion[]);
  if (!Array.isArray(stored) || stored.length === 0) {
    setJSON(K.quiz, DEFAULT_QUIZ_QUESTIONS);
    return DEFAULT_QUIZ_QUESTIONS;
  }
  return stored;
}

export function saveQuizQuestions(questions: QuizQuestion[]): void {
  setJSON(K.quiz, questions);
}
