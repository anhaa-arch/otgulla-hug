"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Heart, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) return setError("Password дор хаяж 6 тэмдэгт байх ёстой.");
    if (password !== confirm) return setError("Password-ууд тохирохгүй байна.");
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase!.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setError("Сэргээх холбоос дууссан эсвэл буруу байна. Дахин хүсэлт илгээнэ үү.");
      return;
    }
    router.push("/");
    router.refresh();
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card w-full space-y-5">
        <div className="text-center">
          <motion.span className="text-5xl" animate={{ rotate: [0, 15, -15, 0] }} transition={{ duration: 2.4, repeat: Infinity }}>🔐</motion.span>
          <h1 className="mt-2 text-2xl font-extrabold">Шинэ password</h1>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="label">Шинэ password</label>
            <div className="relative">
              <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-night/35" />
              <input className="input !pl-10" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">Давтах</label>
            <div className="relative">
              <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-night/35" />
              <input className="input !pl-10" type="password" required minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
          </div>
          {error && <p className="text-sm font-bold text-blush-deep">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            <Heart size={15} /> {busy ? "Хадгалж байна..." : "Password шинэчлэх"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
