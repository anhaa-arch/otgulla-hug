"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Mail, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/config";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase!.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card w-full space-y-5 text-center">
        <motion.span className="text-5xl" animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 3, repeat: Infinity }}>🔑</motion.span>
        <h1 className="text-2xl font-extrabold">Мартсан password</h1>
        {sent ? (
          <>
            <p className="text-sm text-night/60">Сэргээх холбоосыг {email}-руу илгээлээ. Имэйлээ шалгана уу.</p>
            <Link href="/login" className="btn-primary">Нэвтрэх рүү</Link>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-3 text-left">
            <div>
              <label className="label">Email</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-night/35" />
                <input className="input !pl-10" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
            </div>
            {error && <p className="text-sm font-bold text-blush-deep">{error}</p>}
            <button type="submit" disabled={busy || !isSupabaseConfigured()} className="btn-primary w-full">
              <Send size={15} /> {busy ? "Илгээж байна..." : "Сэргээх холбоос"}
            </button>
          </form>
        )}
        <Link href="/login" className="text-xs font-bold text-lavender-deep hover:underline">← Нэвтрэх рүү буцах</Link>
      </motion.div>
    </div>
  );
}
