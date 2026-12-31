"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Gift, Mail, Music, PartyPopper, Snowflake, Timer } from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { countdownTo, nextNewYear } from "@/lib/utils";
import { sounds } from "@/lib/sound";
import { getJSON, setJSON, uid } from "@/lib/storage";

const SNOW_COUNT = 60;

function Snowfall() {
  const flakes = useMemo(
    () =>
      Array.from({ length: SNOW_COUNT }, (_, i) => ({
        id: i,
        left: `${(i * 17.3) % 100}%`,
        size: 3 + ((i * 11) % 6),
        duration: 7 + ((i * 7) % 9),
        delay: -((i * 1.3) % 12),
        opacity: 0.4 + ((i * 13) % 50) / 100,
      })),
    []
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      {flakes.map((f) => (
        <span
          key={f.id}
          className="absolute rounded-full bg-white animate-snowFall"
          style={{
            left: f.left,
            top: "-5vh",
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            boxShadow: "0 0 4px rgba(255,255,255,0.6)",
          }}
        />
      ))}
    </div>
  );
}

function ChristmasTree() {
  const bulbs = useMemo(() => {
    const colors = ["#F4C9DD", "#B9A5E8", "#FFD166", "#7BD88F", "#7EC8E3"];
    return Array.from({ length: 18 }, (_, i) => {
      const level = Math.floor(i / 6);
      const pos = (i % 6) / 5;
      return {
        id: i,
        color: colors[i % colors.length],
        left: `${18 + pos * 64}%`,
        top: `${22 + level * 20}%`,
        delay: i * 0.25,
      };
    });
  }, []);

  return (
    <div className="relative mx-auto h-72 w-56">
      {/* star */}
      <motion.div
        className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 text-4xl"
        animate={{ rotate: [0, 20, -20, 0], scale: [1, 1.15, 1] }}
        transition={{ duration: 2.4, repeat: Infinity }}
      >
        ⭐
      </motion.div>
      {/* tiers */}
      {[0, 1, 2].map((tier) => (
        <div
          key={tier}
          className="absolute left-1/2 -translate-x-1/2 rounded-t-full"
          style={{
            bottom: `${tier * 56}px`,
            width: `${180 - tier * 44}px`,
            height: "120px",
            background: `linear-gradient(180deg, #2E7D4F 0%, #1B5E3B ${60 + tier * 10}%)`,
            clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)",
          }}
        />
      ))}
      {/* trunk */}
      <div className="absolute bottom-0 left-1/2 h-8 w-10 -translate-x-1/2 rounded-sm bg-amber-900/90" />
      {/* lights */}
      {bulbs.map((b) => (
        <motion.span
          key={b.id}
          className="absolute h-2.5 w-2.5 rounded-full"
          style={{ left: b.left, top: b.top, backgroundColor: b.color }}
          animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.3, 0.8] }}
          transition={{ duration: 1.6, repeat: Infinity, delay: b.delay }}
        />
      ))}
      {/* gifts at base */}
      <div className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
        {["🎁", "🎀", "🧸"].map((g, i) => (
          <motion.span
            key={i}
            className="text-2xl"
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.5 }}
          >
            {g}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

interface NYLetter {
  id: string;
  body: string;
  createdAt: number;
}

export default function ChristmasPage() {
  const [now, setNow] = useState<Date | null>(null);
  const [musicOn, setMusicOn] = useState(false);
  const { value: letter, set: setLetter } = useLocalStorage<NYLetter | null>("ny-letter", null);
  const [draft, setDraft] = useState("");
  const melodyRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // gentle generated jingle while music is on
  useEffect(() => {
    if (!musicOn) {
      if (melodyRef.current) clearInterval(melodyRef.current);
      return;
    }
    const notes = [523, 587, 659, 784, 880, 784, 659, 587];
    let i = 0;
    melodyRef.current = setInterval(() => {
      // reuse tone via a tiny local player
      try {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AC();
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = notes[i % notes.length];
        g.gain.setValueAtTime(0.08, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
        osc.connect(g).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.55);
        setTimeout(() => void ctx.close(), 700);
      } catch {
        /* audio unavailable */
      }
      i++;
    }, 600);
    return () => {
      if (melodyRef.current) clearInterval(melodyRef.current);
    };
  }, [musicOn]);

  const nyTarget = now ? nextNewYear(now) : null;
  const cd = now && nyTarget
    ? countdownTo(nyTarget.toISOString(), now.getTime())
    : null;
  const targetYear = nyTarget
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Ulaanbaatar",
        year: "numeric",
      }).format(nyTarget)
    : "—";

  const saveLetter = () => {
    if (!draft.trim()) return;
    setLetter({ id: uid(), body: draft.trim(), createdAt: Date.now() });
    setDraft("");
    sounds.win();
  };

  return (
    <div className="relative space-y-8">
      <Snowfall />

      <header className="relative z-10 pt-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2 text-xs font-bold uppercase tracking-[0.25em] backdrop-blur"
        >
          <Snowflake size={14} className="animate-spin" style={{ animationDuration: "6s" }} />
          Шинэ жил
        </motion.div>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
          ❄️ Шинэ жилийн бүс
        </h1>
        <p className="mt-1 text-sm text-white/70">Шинэ жилийн бэлэг, захидал, тоолуур ♡</p>
      </header>

      <div className="relative z-10 grid gap-6 lg:grid-cols-2">
        {/* Tree + countdown */}
        <div className="glass-dark space-y-6 rounded-3xl p-6 text-center">
          <ChristmasTree />

          <div className="flex items-center justify-center gap-2 text-sm font-bold text-white/80">
            <Timer size={16} /> {targetYear} он гарахад (Улаанбаатар UTC+8)
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              { v: cd?.days ?? 0, l: "хоног" },
              { v: cd?.hours ?? 0, l: "цаг" },
              { v: cd?.minutes ?? 0, l: "минут" },
              { v: cd?.seconds ?? 0, l: "секунд" },
            ].map((u, i) => (
              <div key={i} className="rounded-2xl bg-white/10 py-3 backdrop-blur">
                <p className="font-hand text-4xl text-blush">{String(u.v).padStart(2, "0")}</p>
                <p className="text-[10px] uppercase tracking-wider text-white/60">{u.l}</p>
              </div>
            ))}
          </div>

          {/* music toggle & preview */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => {
                setMusicOn((m) => !m);
                sounds.click();
              }}
              className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition-all ${
                musicOn ? "bg-blush text-night shadow-heart" : "bg-white/10 text-white/80 hover:bg-white/20"
              }`}
            >
              <Music size={16} /> {musicOn ? "Дуу: ON" : "Дуу: OFF"}
            </button>
            <button
              onClick={() => {
                window.dispatchEvent(
                  new CustomEvent("ny2027:preview", { detail: { stage: "countdown10" } })
                );
              }}
              className="flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-300/15 px-5 py-2 text-sm font-bold text-amber-200 transition-all hover:bg-amber-300/25"
            >
              🎆 2027 салют үзэх
            </button>
          </div>
          <p className="text-[10px] text-white/40">Дуу анхдагчаар унтраалттай байна · Бодит цагийн хуваарь: 2027-01-01 00:00 (UTC+8)</p>
        </div>

        {/* NY letter + gifts */}
        <div className="space-y-6">
          <div className="glass-dark rounded-3xl p-6">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold">
              <Mail size={18} className="text-blush" /> Шинэ жилийн захидал
            </h2>
            <textarea
              className="input min-h-[120px] !bg-white/10 !border-white/20"
              placeholder="2027 онд чамд юу болох вэ?"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button onClick={saveLetter} disabled={!draft.trim()} className="btn-primary mt-3 w-full !bg-gradient-to-r !from-blush !to-lavender">
              <Gift size={15} /> Хадгалах
            </button>
            {letter && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 rounded-2xl border border-white/15 bg-white/5 p-4"
              >
                <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blush">
                  <PartyPopper size={13} /> Таны захидал
                </p>
                <p className="font-hand text-2xl leading-relaxed text-white/90">{letter.body}</p>
                <button
                  onClick={() => { setLetter(null); sounds.click(); }}
                  className="mt-2 text-[11px] font-bold text-white/50 hover:text-white"
                >
                  Устгах
                </button>
              </motion.div>
            )}
          </div>

          {/* gift boxes */}
          <div className="glass-dark rounded-3xl p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold">
              <Gift size={18} className="text-blush" /> Бэлэгнүүд
            </h2>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { emoji: "🎁", label: "Жижиг бэлэг", color: "from-blush/30" },
                { emoji: "🧸", label: "Мишка", color: "from-lavender/30" },
                { emoji: "💌", label: "Захидал", color: "from-amber-200/20" },
              ].map((g, i) => (
                <motion.div
                  key={i}
                  whileHover={{ y: -6, rotate: i % 2 ? 2 : -2 }}
                  className={`rounded-2xl border border-white/15 bg-gradient-to-br ${g.color} to-white/5 p-4`}
                >
                  <motion.span
                    className="block text-4xl"
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.4 }}
                  >
                    {g.emoji}
                  </motion.span>
                  <p className="mt-2 text-xs font-bold text-white/80">{g.label}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
