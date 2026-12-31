"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Lock, Unlock, Gift, Heart, Sparkles, ArrowRight, CheckCircle, Star } from "lucide-react";
import { sounds } from "@/lib/sound";

interface RoadmapLevel {
  id: number;
  title: string;
  description: string;
  challenge: string;
  challengeType: "message" | "memory" | "creative" | "surprise" | "scenario" | "final";
  reward: {
    icon: string;
    name: string;
    description: string;
  };
  completed: boolean;
  locked: boolean;
}

const LEVELS: RoadmapLevel[] = [
  {
    id: 1,
    title: "Анхны уулзалт",
    description: "Таны хайрын эхлэл",
    challenge: "Чамайг хамгийн их эргэнзүүлсэн өдрийн талаар 5 өгүүлбэр бич.",
    challengeType: "memory",
    reward: {
      icon: "💝",
      name: "Эхний санал",
      description: "Анхны хайрын дурсамж",
    },
    completed: false,
    locked: false,
  },
  {
    id: 2,
    title: "Нэгэн дурсамж",
    description: "Хамтдаа өнгөрсөн аз жаргалын мөч",
    challenge: "Хамтдаа хийсэн хамгийн дуртай үйлдлээ дурдатгаар бич.",
    challengeType: "memory",
    reward: {
      icon: "📸",
      name: "Дурсамж зураг",
      description: "Аз жаргалын дурсамж",
    },
    completed: false,
    locked: true,
  },
  {
    id: 3,
    title: "Сэтгэлийн илэрхийлэл",
    description: "Сэтгэлийн хөдөлгөөн",
    challenge: "Тэрний талаар санаа бодлоо хуваалцар өгүүлбэр бич.",
    challengeType: "message",
    reward: {
      icon: "💌",
      name: "Сэтгэлийн захидал",
      description: "Гүнзгий сэтгэлийн илэрхийлэл",
    },
    completed: false,
    locked: true,
  },
  {
    id: 4,
    title: "Сорилтын даваа",
    description: "Сорилтын даваа",
    challenge: "Тэрний дуртай хийд болгыг 3 өдөр дотор бэлэглээрэй.",
    challengeType: "creative",
    reward: {
      icon: "🎁",
      name: "Сорилтын бэлэг",
      description: "Creative reward",
    },
    completed: false,
    locked: true,
  },
  {
    id: 5,
    title: "Гэнэтийн баяр",
    description: "Гэнэтийн баяр",
    challenge: "Гэнэтийн зүйл хийж тэрнийг инээмсэглээрэй.",
    challengeType: "surprise",
    reward: {
      icon: "✨",
      name: "Гэнэтийн баяр",
      description: "Surprise reward",
    },
    completed: false,
    locked: true,
  },
  {
    id: 6,
    title: "Харилцааны сорилт",
    description: "Харилцааны сорилт",
    challenge: "Та хоёр хамтдаа аялал дээр яаж бэлэн болж байна вэ?",
    challengeType: "scenario",
    reward: {
      icon: "🌟",
      name: "Аялалын төлөвлөгөө",
      description: "Travel planning reward",
    },
    completed: false,
    locked: true,
  },
  {
    id: 7,
    title: "Мөнхийн хамтрал",
    description: "Мөнхийн хамтрал",
    challenge: "Хайрынхаа тухай 3-р хэсэгт илүү их хувилбартай бич. Өнөөдөр, 5 жилийн дараа, 10 жилийн дараа хамтдаа юу хийх вэ?",
    challengeType: "final",
    reward: {
      icon: "💍",
      name: "Мөнхийн хамтрал",
      description: "The ultimate romantic achievement",
    },
    completed: false,
    locked: true,
  },
];

const CHALLENGE_TYPE_LABELS: Record<string, string> = {
  message: "Сэтгэл",
  memory: "Дурсамж",
  creative: "Сорилт",
  surprise: "Гэнэтийн",
  scenario: "Сорилт",
  final: "Эцсийн",
};

export function RoadmapGame() {
  const [levels, setLevels] = useState<RoadmapLevel[]>(LEVELS);
  const [hydrated, setHydrated] = useState(false);

  const [selectedLevel, setSelectedLevel] = useState<RoadmapLevel | null>(null);
  const [userResponse, setUserResponse] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [showReward, setShowReward] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("otgulla-hug:roadmap-progress");
      if (saved) {
        const parsed = JSON.parse(saved) as Record<number, boolean>;
        setLevels(
          LEVELS.map((level) => ({
            ...level,
            completed: Boolean(parsed[level.id]),
            locked: level.id > 1 && !parsed[level.id - 1],
          }))
        );
      }
    } catch {
      // ignore invalid saved progress
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(
      "otgulla-hug:roadmap-progress",
      JSON.stringify(
        levels.reduce(
          (acc, level) => ({ ...acc, [level.id]: level.completed }),
          {} as Record<number, boolean>
        )
      )
    );
  }, [levels, hydrated]);

  const handleLevelClick = (level: RoadmapLevel) => {
    if (level.locked) {
      sounds.pop();
      return;
    }
    setSelectedLevel(level);
    setUserResponse("");
    setSubmitted(false);
    setShowReward(false);
    sounds.click();
  };

  const handleSubmit = () => {
    if (!userResponse.trim() || !selectedLevel) return;
    setSubmitted(true);
    sounds.win();
    setTimeout(() => {
      setShowReward(true);
    }, 1500);
  };

  const handleComplete = () => {
    if (!selectedLevel) return;
    setLevels((prev) =>
      prev.map((level) =>
        level.id === selectedLevel.id
          ? { ...level, completed: true }
          : level.id === selectedLevel.id + 1
          ? { ...level, locked: false }
          : level
      )
    );
    setSelectedLevel(null);
    setShowReward(false);
    sounds.win();
  };

  const completedCount = levels.filter((l) => l.completed).length;
  const progress = (completedCount / levels.length) * 100;

  if (selectedLevel) {
    return (
      <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-pink-100 via-purple-100 to-rose-100 p-4">
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => setSelectedLevel(null)}
          className="absolute top-4 left-4 z-30 p-2 bg-white/80 backdrop-blur-md rounded-full shadow-lg hover:bg-white transition-colors"
        >
          <ArrowRight size={24} className="text-purple-600 rotate-180" />
        </motion.button>

        <div className="h-full flex flex-col items-center justify-center pt-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-lg"
          >
            {/* Level header */}
            <div className="bg-white/90 backdrop-blur-md rounded-3xl p-6 shadow-xl mb-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-xl">
                  {selectedLevel.id}
                </div>
                <div>
                  <h2 className="font-hand text-2xl text-purple-700 font-bold">{selectedLevel.title}</h2>
                  <p className="text-sm text-gray-600">{selectedLevel.description}</p>
                </div>
              </div>

              {!submitted ? (
                <>
                  <div className="bg-purple-50 rounded-2xl p-4 mb-4">
                    <p className="text-sm font-bold text-purple-700 mb-2">🎯 Үйлдэл:</p>
                    <p className="text-gray-700">{selectedLevel.challenge}</p>
                  </div>

                  <textarea
                    value={userResponse}
                    onChange={(e) => setUserResponse(e.target.value)}
                    placeholder="Энд бичнэ үү..."
                    className="w-full h-32 p-4 rounded-2xl bg-white border-2 border-purple-200 resize-none text-sm"
                  />

                  <button
                    onClick={handleSubmit}
                    disabled={!userResponse.trim()}
                    className="w-full mt-4 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full font-bold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Илгээх
                  </button>
                </>
              ) : (
                <AnimatePresence>
                  {!showReward ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center py-8"
                    >
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 200, damping: 15 }}
                        className="text-6xl mb-4"
                      >
                        🎉
                      </motion.div>
                      <h3 className="font-hand text-2xl text-purple-700 font-bold mb-2">Баяр хүргэе!</h3>
                      <p className="text-gray-600 mb-4">Таны хариулт хүлээгдлээ</p>
                      <button
                        onClick={() => setShowReward(true)}
                        className="px-6 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full font-bold"
                      >
                        Шагнал харах
                      </button>
                    </motion.div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center py-4"
                    >
                      <motion.div
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: "spring", stiffness: 200, damping: 15 }}
                        className="text-7xl mb-4"
                      >
                        {selectedLevel.reward.icon}
                      </motion.div>
                      <h3 className="font-hand text-2xl text-pink-700 font-bold mb-2">{selectedLevel.reward.name}</h3>
                      <p className="text-gray-600 mb-4">{selectedLevel.reward.description}</p>
                      <button
                        onClick={handleComplete}
                        className="px-6 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full font-bold"
                      >
                        Үргэлжлүүлэх
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col w-full h-full overflow-hidden bg-gradient-to-b from-pink-100 via-purple-100 to-rose-100 p-4">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-500 via-pink-500 to-rose-500 rounded-3xl p-4 shadow-xl mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin size={24} className="text-white" />
            <h1 className="font-hand text-2xl text-white font-bold">Хайрын зам</h1>
          </div>
          <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2">
            <Star size={16} className="text-yellow-300" />
            <span className="text-white font-bold text-sm">{completedCount}/{levels.length}</span>
          </div>
        </div>
        {/* Progress bar */}
        <div className="mt-3 h-2 bg-white/30 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-yellow-400 to-pink-400"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      {/* Roadmap */}
      <div className="flex-1 overflow-y-auto pb-20">
        <div className="relative">
          {/* Connection line */}
          <div className="absolute left-8 top-0 bottom-0 w-1 bg-gradient-to-b from-purple-300 via-pink-300 to-rose-300 rounded-full" />

          {levels.map((level, index) => (
            <motion.div
              key={level.id}
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="relative pl-20 pb-8"
            >
              {/* Milestone marker */}
              <div className="absolute left-5 top-0">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleLevelClick(level)}
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold shadow-lg transition-all ${
                    level.completed
                      ? "bg-gradient-to-br from-green-400 to-emerald-500 text-white"
                      : level.locked
                      ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                      : "bg-gradient-to-br from-purple-400 to-pink-500 text-white"
                  }`}
                >
                  {level.completed ? <CheckCircle size={14} /> : level.locked ? <Lock size={14} /> : <Unlock size={14} />}
                </motion.button>
              </div>

              {/* Level card */}
              <motion.button
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleLevelClick(level)}
                disabled={level.locked}
                className={`w-full bg-white/90 backdrop-blur-md rounded-3xl p-4 shadow-xl transition-all ${
                  level.locked ? "opacity-60 cursor-not-allowed" : ""
                } ${level.completed ? "ring-2 ring-green-400" : ""}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">{level.completed ? "✨" : level.locked ? "🔒" : "📍"}</span>
                      <h3 className="font-bold text-gray-800">{level.title}</h3>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{level.description}</p>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-full font-bold">
                        {CHALLENGE_TYPE_LABELS[level.challengeType] || level.challengeType}
                      </span>
                      {level.completed && (
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full font-bold flex items-center gap-1">
                          <CheckCircle size={10} /> Дууссан
                        </span>
                      )}
                    </div>
                  </div>
                  {!level.locked && !level.completed && (
                    <ArrowRight size={20} className="text-purple-500" />
                  )}
                  {level.completed && (
                    <Gift size={20} className="text-pink-500" />
                  )}
                </div>

                {/* Reward preview (hidden until completed) */}
                {level.completed && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="mt-3 pt-3 border-t border-pink-200"
                  >
                    <div className="flex items-center gap-2 bg-pink-50 rounded-xl p-2">
                      <span className="text-xl">{level.reward.icon}</span>
                      <div>
                        <p className="text-xs font-bold text-pink-700">{level.reward.name}</p>
                        <p className="text-[10px] text-gray-600">{level.reward.description}</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </motion.button>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Final destination celebration */}
      {completedCount === levels.length && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
        >
          <div className="bg-white rounded-3xl p-8 max-w-md mx-4 text-center shadow-2xl">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="text-8xl mb-4"
            >
              💍
            </motion.div>
            <h2 className="font-hand text-3xl text-pink-700 font-bold mb-2">Мөнхийн хамтрал!</h2>
            <p className="text-gray-600 mb-4">Таны хайрын замын бүх шатныг дуусгалаа. Та хоёр мөнхийн хамтрагдах болно! ❤️</p>
            <button
              onClick={() => {
                localStorage.removeItem("otgulla-hug:roadmap-progress");
                setLevels(LEVELS);
              }}
              className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full font-bold"
            >
              Дахин эхлэх
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
