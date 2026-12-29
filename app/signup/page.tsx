"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Heart, Mail, Lock, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/config";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <div className="card">
          <p className="text-4xl">🔒</p>
          <h1 className="mt-3 text-xl font-extrabold">Cloud mode идэвхжээгүй</h1>
          <p className="mt-2 text-sm text-night/60">Supabase credentials-.env.local дотор оруулна уу.</p>
          <Link href="/" className="btn-ghost mt-4">Local горимд буцах</Link>
        </div>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Password дор хаяж 6 тэмдэгт байх ёстой.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const { data, error } = await supabase!.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName.trim() || email.split("@")[0] } },
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    if (data.session) {
      router.push("/onboarding");
      router.refresh();
    } else {
      setError("Баталгаажуулах email илгээлээ — имэйлээ шалгана уу.");
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card w-full space-y-5">
        <div className="text-center">
          <motion.span className="text-5xl" animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity }}>♡</motion.span>
          <h1 className="mt-2 text-2xl font-extrabold">Бүртгүүлэх</h1>
          <p className="text-xs text-night/50">Хоёр хүн л нэвтрэх болно</p>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="label">Нэр</label>
            <div className="relative">
              <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-night/35" />
              <input className="input !pl-10" required maxLength={40} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Таны нэр" />
            </div>
          </div>
          <div>
            <label className="label">Email</label>
            <div className="relative">
              <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-night/35" />
              <input className="input !pl-10" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
          </div>
          <div>
            <label className="label">Password</label>
            <div className="relative">
              <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-night/35" />
              <input className="input !pl-10" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="6+ тэмдэгт" />
            </div>
          </div>
          {error && <p className="text-sm font-bold text-blush-deep">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            <Heart size={15} /> {busy ? "Түр хүлээнэ үү..." : "Бүртгүүлэх"}
          </button>
        </form>
        <p className="text-center text-xs text-night/50">
          Бүртгэлтэй юу? <Link href="/login" className="font-bold text-lavender-deep hover:underline">Нэвтрэх</Link>
        </p>
      </motion.div>
    </div>
  );
}
