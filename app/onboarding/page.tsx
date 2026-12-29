"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Copy, Heart, KeyRound, Sparkles, UserPlus, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/config";
import { useCouple } from "@/components/CoupleProvider";
import { sounds } from "@/lib/sound";

const AVATARS = ["🐻", "🐰", "🦊", "🐱", "🐶", "🦁", "🐼", "🐨", "🐯", "🐸", "🐵", "🦄"];

type Step = "welcome" | "profile" | "choose" | "create" | "join" | "connecting" | "done";

export default function OnboardingPage() {
  const router = useRouter();
  const { refresh } = useCouple();
  const [step, setStep] = useState<Step>("welcome");
  const [displayName, setDisplayName] = useState("");
  const [avatar, setAvatar] = useState("🐻");
  const [inviteCode, setInviteCode] = useState("");
  const [inviteResult, setInviteResult] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const supabase = isSupabaseConfigured() ? createClient() : null;

  const goConnecting = (fn: () => Promise<void>) => {
    setStep("connecting");
    setError("");
    void fn().catch((e) => {
      setError(e instanceof Error ? e.message : "Алдаа гарлаа");
      setStep("choose");
    });
  };

  const createCouple = () =>
    goConnecting(async () => {
      setBusy(true);
      const { data, error } = await supabase!.rpc("create_couple", {
        p_display_name: displayName.trim(),
        p_avatar: avatar,
      });
      setBusy(false);
      if (error) throw new Error(error.message);
      const row = data?.[0];
      setInviteResult(row?.invite_code ?? null);
      await refresh();
      setStep("done");
      sounds.win();
    });

  const joinCouple = () =>
    goConnecting(async () => {
      setBusy(true);
      const { data, error } = await supabase!.rpc("join_couple", {
        p_invite_code: inviteCode.trim(),
        p_display_name: displayName.trim(),
        p_avatar: avatar,
      });
      setBusy(false);
      if (error) {
        const map: Record<string, string> = {
          invalid_code: "Код буруу байна. Дахин шалгана уу.",
          couple_full: "Энэ couple аль хэдийн 2 гишүүнтэй байна.",
          already_in_couple: "Та аль хэдийн couple-тэй байна.",
          rate_limited: "Хэт олон оролдлого. 10 минутын дараа дахин оролдоно уу.",
        };
        throw new Error(map[error.message] ?? error.message);
      }
      void data;
      await refresh();
      setStep("done");
      sounds.win();
    });

  const finish = () => {
    router.push("/");
    router.refresh();
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center py-8">
      <AnimatePresence mode="wait">
        {step === "welcome" && (
          <motion.div key="w" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, y: -20 }} className="card w-full text-center">
            <motion.div animate={{ rotate: [0, 6, -6, 0] }} transition={{ duration: 3, repeat: Infinity }} className="text-6xl">♡</motion.div>
            <h1 className="mt-3 text-2xl font-extrabold">OTGULLA-HUG ♡</h1>
            <p className="mt-1 text-sm text-night/60">Тавтай морил. Энэ бол зөвхөн танай хоёрын орчин.</p>
            <button onClick={() => { setStep("profile"); sounds.click(); }} className="btn-primary mt-6 w-full !py-3">
              <Sparkles size={16} /> Эхлэх
            </button>
          </motion.div>
        )}

        {step === "profile" && (
          <motion.div key="p" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="card w-full space-y-5">
            <h2 className="text-center text-xl font-extrabold">Таны профайл</h2>
            <div>
              <label className="label">Нэр</label>
              <input className="input" maxLength={40} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Жишээ: Би чи" />
            </div>
            <div>
              <label className="label">Avatar</label>
              <div className="flex flex-wrap gap-1.5">
                {AVATARS.map((a) => (
                  <button key={a} onClick={() => { setAvatar(a); sounds.pop(); }}
                    className={`h-11 w-11 rounded-xl text-2xl transition-all ${avatar === a ? "bg-lavender-light scale-110 shadow" : "bg-white/50 hover:bg-white"}`}>
                    {a}
                  </button>
                ))}
              </div>
            </div>
            <button onClick={() => { if (!displayName.trim()) { setError("Нэр оруулна уу."); return; } setError(""); setStep("choose"); sounds.click(); }} className="btn-primary w-full">
              Үргэлжлүүлэх
            </button>
            {error && <p className="text-center text-sm font-bold text-blush-deep">{error}</p>}
          </motion.div>
        )}

        {step === "choose" && (
          <motion.div key="c" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="grid w-full gap-4 sm:grid-cols-2">
            <button onClick={() => setStep("create")} className="card group text-center transition-transform hover:scale-[1.03]">
              <Users size={30} className="mx-auto text-lavender-deep" />
              <p className="mt-2 text-lg font-extrabold">Couple үүсгэх</p>
              <p className="mt-1 text-xs text-night/55">Эхний хүн — invite code хүлээнэ</p>
            </button>
            <button onClick={() => setStep("join")} className="card group text-center transition-transform hover:scale-[1.03]">
              <UserPlus size={30} className="mx-auto text-blush-deep" />
              <p className="mt-2 text-lg font-extrabold">Нэгдэх</p>
              <p className="mt-1 text-xs text-night/55">Invite code-оор couple-д нэгдэнэ</p>
            </button>
          </motion.div>
        )}

        {step === "create" && (
          <motion.div key="cr" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="card w-full space-y-4 text-center">
            <h2 className="text-xl font-extrabold">Couple үүсгэх</h2>
            <p className="text-sm text-night/60">
              Та couple-ийн-owner болно. Invite code үүснэ — түүнийг ХАЙРТАНДАА ДАМЖУУЛ.
            </p>
            <div className="flex items-center justify-center gap-3 text-5xl">
              <span>{avatar}</span>
              <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 1.6, repeat: Infinity }} className="text-blush-deep">♡</motion.span>
              <span className="text-3xl text-night/30">?</span>
            </div>
            {error && <p className="text-sm font-bold text-blush-deep">{error}</p>}
            <button onClick={createCouple} disabled={busy} className="btn-primary w-full">
              <Heart size={16} /> {busy ? "Үүсгэж байна..." : "Couple үүсгэх"}
            </button>
            <button onClick={() => setStep("choose")} className="text-xs font-bold text-night/50 hover:underline">← Буцах</button>
          </motion.div>
        )}

        {step === "join" && (
          <motion.div key="j" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="card w-full space-y-4">
            <h2 className="text-center text-xl font-extrabold">Couple-д нэгдэх</h2>
            <div>
              <label className="label">Invite code</label>
              <div className="relative">
                <KeyRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-night/35" />
                <input className="input !pl-10 text-center text-lg font-extrabold uppercase tracking-[0.3em]"
                  maxLength={8} value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="XXXXXXXX" />
              </div>
            </div>
            {error && <p className="text-sm font-bold text-blush-deep">{error}</p>}
            <button onClick={joinCouple} disabled={busy || inviteCode.trim().length < 6} className="btn-primary w-full">
              <UserPlus size={16} /> {busy ? "Нэгдэж байна..." : "Нэгдэх"}
            </button>
            <button onClick={() => setStep("choose")} className="block w-full text-center text-xs font-bold text-night/50 hover:underline">← Буцах</button>
          </motion.div>
        )}

        {step === "connecting" && (
          <motion.div key="conn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card w-full py-12 text-center">
            <motion.div
              className="mx-auto h-14 w-14 rounded-full border-4 border-lavender border-t-transparent"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            <p className="mt-4 font-bold">Хайртай холбогдож байна... ♡</p>
            <p className="mt-1 text-xs text-night/50">Хоёр хүний орчин бэлэн болж байна...</p>
          </motion.div>
        )}

        {step === "done" && (
          <motion.div key="d" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="card w-full text-center">
            <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1.4, repeat: 2 }} className="text-6xl">🎉</motion.div>
            <h2 className="mt-3 text-2xl font-extrabold">Бэлэн боллоо!</h2>
            {inviteResult ? (
              <div className="mt-4 rounded-2xl bg-lavender-light/70 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-night/60">Таны invite code</p>
                <div className="mt-1 flex items-center justify-center gap-2">
                  <span className="font-mono text-2xl font-extrabold tracking-[0.25em]">{inviteResult}</span>
                  <button
                    onClick={() => { void navigator.clipboard?.writeText(inviteResult); sounds.kiss(); }}
                    className="rounded-xl bg-white/80 p-2 text-night/60 hover:text-night"
                    title="Хуулах"
                  >
                    <Copy size={16} />
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-night/50">Энэ код-ыг зөвхөн хайртаандаа дамжуул. Дэлгэцийг хуваалцах бүү.</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-night/60">Та одоо couple-ийн гишүүн боллоо.</p>
            )}
            <button onClick={finish} className="btn-primary mt-6 w-full !py-3">
              <Heart size={16} /> Dashboard руу
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      {error && step !== "create" && step !== "join" && step !== "choose" && (
        <p className="mt-3 text-sm font-bold text-blush-deep">{error}</p>
      )}
    </div>
  );
}
