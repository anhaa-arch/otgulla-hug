"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Heart, Mail, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/config";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <div className="card">
          <p className="text-4xl">🔒</p>
          <h1 className="mt-3 text-xl font-extrabold">Cloud mode идэвхжээгүй</h1>
          <p className="mt-2 text-sm text-night/60">
            Supabase credentials тохируулаагүй байна. <code className="rounded bg-white/70 px-1.5 py-0.5 text-xs">.env.local</code> дотор
            <code className="mx-1 rounded bg-white/70 px-1.5 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_URL</code> болон
            <code className="rounded bg-white/70 px-1.5 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> оруулна уу.
          </p>
          <Link href="/" className="btn-ghost mt-4">Local горимд буцах</Link>
        </div>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase!.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setError(error.message === "Invalid login credentials" ? "Email эсвэл password буруу байна." : error.message);
      return;
    }
    router.push("/");
    router.refresh();
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card w-full space-y-5">
        <div className="text-center">
          <motion.span className="text-5xl" animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity }}>♡</motion.span>
          <h1 className="mt-2 text-2xl font-extrabold">Нэвтрэх</h1>
          <p className="text-xs text-night/50">OTGULLA-HUG — хоёр хүний орчин</p>
        </div>
        <form onSubmit={submit} className="space-y-3">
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
              <input className="input !pl-10" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
          </div>
          {error && <p className="text-sm font-bold text-blush-deep">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            <Heart size={15} /> {busy ? "Түр хүлээнэ үү..." : "Нэвтрэх"}
          </button>
        </form>
        <div className="flex items-center justify-between text-xs">
          <Link href="/forgot-password" className="font-bold text-lavender-deep hover:underline">Мартсан?</Link>
          <Link href="/signup" className="font-bold text-lavender-deep hover:underline">Бүртгүүлэх →</Link>
        </div>
      </motion.div>
    </div>
  );
}
