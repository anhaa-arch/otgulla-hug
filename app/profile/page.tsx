"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Bell,
  Copy,
  Download,
  Globe,
  Heart,
  Info,
  KeyRound,
  Lock,
  LogOut,
  Moon,
  Palette,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  ToyBrick,
  Trash2,
  UserX,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useApp } from "@/components/AppContext";
import { useCouple } from "@/components/CoupleProvider";
import { useBears, usePresence } from "@/hooks/useCloud";
import { BearEditor } from "@/components/TeddyEditor";
import { TeddyBear } from "@/components/TeddyBear";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/config";
import { disablePush, enablePush, pushPermission, pushSupported, registerServiceWorker } from "@/lib/push";
import { TIMEZONES } from "@/lib/constants";
import { formatTimeInZone } from "@/lib/utils";
import { sounds } from "@/lib/sound";

const AVATARS = ["🐻", "🐰", "🦊", "🐱", "🐶", "🦁", "🐼", "🐨", "🐯", "🐸", "🐵", "🦄"];
const THEMES = [
  { id: "moonlight", label: "Moonlight", desc: "Цэнхэр цагаан" },
  { id: "blush", label: "Blush", desc: "Ягаан дулаан" },
] as const;

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => {
        onChange(!on);
        sounds.click();
      }}
      className={`relative h-7 w-12 rounded-full transition-colors ${on ? "bg-lavender" : "bg-night/15"}`}
      role="switch"
      aria-checked={on}
    >
      <motion.span
        className="absolute top-1 h-5 w-5 rounded-full bg-white shadow"
        animate={{ left: on ? 26 : 4 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      />
    </button>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { settings, updateSettings } = useApp();
  const { configured, user, member, partner, members, coupleId, signOut, refresh } = useCouple();
  const { bears, updateBear } = useBears();
  const { isOnline } = usePresence();

  const [bearTab, setBearTab] = useState<"yours" | "partner">("yours");
  const [now] = useState(() => new Date());
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("🐻");
  const [password, setPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [pushState, setPushState] = useState<string>("idle");
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setName(member?.display_name ?? settings.yourName);
    setAvatar(member?.avatar ?? settings.yourAvatar);
  }, [member, settings.yourName, settings.yourAvatar]);

  useEffect(() => {
    if (!configured) return;
    void registerServiceWorker();
    setPushState(pushPermission() === "granted" ? "on" : pushPermission() === "denied" ? "denied" : "off");
  }, [configured]);

  const yourName = member?.display_name ?? settings.yourName;
  const partnerName = partner?.display_name ?? settings.partnerName;
  const yourAvatar = member?.avatar ?? settings.yourAvatar;
  const partnerAvatar = partner?.avatar ?? settings.partnerAvatar;

  const saveProfile = async () => {
    const supabase = createClient();
    if (!supabase || !member) {
      updateSettings({ yourName: name, yourAvatar: avatar });
      return;
    }
    await supabase
      .from("couple_members")
      .update({ display_name: name.trim() || yourName, avatar })
      .eq("id", member.id);
    updateSettings({ yourName: name.trim() || yourName, yourAvatar: avatar });
    await refresh();
    setMsg("Профайл хадгалагдлаа ✓");
    setTimeout(() => setMsg(""), 2000);
  };

  const changePassword = async () => {
    setPasswordMsg("");
    if (password.length < 6) return setPasswordMsg("6+ тэмдэгт байх ёстой.");
    const supabase = createClient();
    const { error } = await supabase!.auth.updateUser({ password });
    setPassword("");
    setPasswordMsg(error ? error.message : "Password шинэчлэгдлээ ✓");
  };

  const togglePush = async () => {
    if (pushState === "on") {
      await disablePush();
      setPushState("off");
    } else {
      const res = await enablePush();
      setPushState(res.ok ? "on" : res.reason === "Permission татгалзагдлаа" ? "denied" : "off");
      if (!res.ok) setMsg(res.reason ?? "Алдаа");
    }
  };

  const rotateInvite = async () => {
    const supabase = createClient();
    if (!supabase) return;
    const { data, error } = await supabase.rpc("rotate_invite_code");
    if (error) {
      setMsg(error.message === "not_owner" ? "Зөвхөн owner rotate хийнэ." : error.message);
    } else {
      setInviteCode(data ?? null);
      sounds.win();
    }
  };

  const exportData = () => {
    const dump: Record<string, unknown> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith("otgulla-hug:")) {
        try { dump[k] = JSON.parse(localStorage.getItem(k) ?? "null"); } catch { dump[k] = localStorage.getItem(k); }
      }
    }
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "otgulla-hug-export.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteAccount = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    const res = await fetch("/api/account/delete", { method: "POST" });
    setDeleting(false);
    if (res.ok) {
      router.push("/login");
      router.refresh();
    } else {
      setMsg("Устгахад алдаа гарлаа. Дахин оролдоно уу.");
      setConfirmDelete(false);
    }
  };

  const resetLocal = () => {
    if (!confirm("Local preference өгөгдлийг устгах уу? (Cloud өгөгдөл хадгалагдана)")) return;
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith("otgulla-hug:"))
      .forEach((k) => window.localStorage.removeItem(k));
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      <header className="text-center">
        <h1 className="flex items-center justify-center gap-2 text-2xl font-extrabold sm:text-3xl">
          <Sparkles className="text-lavender-deep" /> Профайл & Тохиргоо
        </h1>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Identity */}
        <section className="card space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><Heart size={18} className="text-blush-deep" /> Нэрс & Avatar</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Таны нэр</label>
              <input className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="label">Таны байршил</label>
              <input className="input" value={settings.yourLocation} maxLength={30}
                onChange={(e) => updateSettings({ yourLocation: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Таны avatar</label>
            <div className="flex flex-wrap gap-1.5">
              {AVATARS.map((a) => (
                <button key={a} onClick={() => { setAvatar(a); sounds.pop(); }}
                  className={`h-10 w-10 rounded-xl text-xl transition-all ${avatar === a ? "bg-lavender-light scale-110 shadow" : "bg-white/50 hover:bg-white"}`}>
                  {a}
                </button>
              ))}
            </div>
          </div>
          <button onClick={() => void saveProfile()} className="btn-primary w-full !py-2 text-sm">
            Хадгалах {msg && <span className="text-emerald-600">{msg}</span>}
          </button>
          {configured && (
            <p className="text-[11px] text-night/45">
              {yourAvatar} {yourName} ↔ {partnerAvatar} {partnerName}
              {partner && (
                <span className={`ml-1 inline-flex items-center gap-1 ${isOnline(partner.user_id) ? "text-emerald-600" : "text-night/40"}`}>
                  {isOnline(partner.user_id) ? <Wifi size={10} /> : <WifiOff size={10} />}
                </span>
              )}
            </p>
          )}
        </section>

        {/* Password + push */}
        <section className="card space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><Lock size={18} className="text-lavender-deep" /> Аюул & Мэдэгдэл</h2>
          {configured && (
            <div>
              <label className="label">Шинэ password</label>
              <div className="flex gap-2">
                <input className="input" type="password" minLength={6} value={password}
                  onChange={(e) => setPassword(e.target.value)} placeholder="6+ тэмдэгт" />
                <button onClick={() => void changePassword()} className="btn-ghost !px-4 whitespace-nowrap">
                  <KeyRound size={14} /> Солих
                </button>
              </div>
              {passwordMsg && <p className="mt-1 text-xs font-bold text-lavender-deep">{passwordMsg}</p>}
            </div>
          )}
          {configured && (
            <div className="rounded-2xl bg-white/50 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="flex items-center gap-2 text-sm font-bold">
                    <Bell size={15} /> Push мэдэгдэл
                  </p>
                  <p className="mt-0.5 text-[11px] text-night/50">
                    {pushState === "on" ? "Энэ төхөөрөмж дээр идэвхтэй" :
                     pushState === "denied" ? "Browser-оос татгалзагдсан — browser тохиргооноос зөвшөөрөлөөрэй" :
                     "Унтраалттай — павэрлах үед зөвшөөрөл асууна"}
                  </p>
                  {!pushSupported() && <p className="mt-0.5 text-[11px] text-blush-deep">Энэ browser push-д дэмжигдээгүй.</p>}
                </div>
                <Toggle on={pushState === "on"} onChange={() => void togglePush()} />
              </div>
            </div>
          )}
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-2xl bg-white/50 px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-bold">{settings.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />} Дууны эффект</span>
              <Toggle on={settings.soundEnabled} onChange={(v) => updateSettings({ soundEnabled: v })} />
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-white/50 px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-bold"><Bell size={16} /> In-app мэдэгдэл</span>
              <Toggle on={settings.notificationsEnabled} onChange={(v) => updateSettings({ notificationsEnabled: v })} />
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-white/50 px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-bold"><Heart size={16} /> Хөвөгч зүрхнүүд</span>
              <Toggle on={settings.showFloatingHearts} onChange={(v) => updateSettings({ showFloatingHearts: v })} />
            </div>
          </div>
        </section>

        {/* Theme */}
        <section className="card space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><Palette size={18} className="text-lavender-deep" /> Theme</h2>
          <div className="grid grid-cols-2 gap-2">
            {THEMES.map((t) => (
              <button key={t.id} onClick={() => { updateSettings({ theme: t.id }); sounds.click(); }}
                className={`rounded-2xl border-2 p-3 text-left transition-all ${settings.theme === t.id ? "border-lavender-deep bg-lavender-light/60" : "border-lavender/30 bg-white/50"}`}>
                <p className="text-sm font-extrabold">{t.label}</p>
                <p className="text-[11px] text-night/50">{t.desc}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Timezones + couple */}
        <section className="card space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><Globe size={18} className="text-lavender-deep" /> Цагийн бүс & Couple</h2>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl bg-white/50 p-4">
              <p className="text-xs font-bold text-night/50">{settings.yourLocation}</p>
              <p className="text-[10px] text-night/40">{TIMEZONES.mongolia}</p>
              <p className="font-hand mt-1 text-3xl tabular-nums">{formatTimeInZone(TIMEZONES.mongolia, now)}</p>
            </div>
            <div className="rounded-2xl bg-white/50 p-4">
              <p className="text-xs font-bold text-night/50">{settings.partnerLocation}</p>
              <p className="text-[10px] text-night/40">{TIMEZONES.seoul}</p>
              <p className="font-hand mt-1 text-3xl tabular-nums">{formatTimeInZone(TIMEZONES.seoul, now)}</p>
            </div>
          </div>
          {configured ? (
            <div className="rounded-2xl bg-lavender-light/50 p-4 text-xs text-night/60">
              <p className="font-bold">Couple status: ✅ идэвхтэй</p>
              <p className="mt-1">
                Гишүүд: {members.map((m) => `${m.avatar} ${m.display_name}${m.role === "owner" ? " (owner)" : ""}`).join(" · ") || "—"}
              </p>
              {member?.role === "owner" && (
                <button onClick={() => void rotateInvite()} className="btn-ghost mt-3 w-full !py-1.5 text-xs">
                  <RotateCcw size={13} /> Invite code rotates
                </button>
              )}
              {inviteCode && (
                <div className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-white/80 p-2">
                  <span className="font-mono text-lg font-extrabold tracking-[0.2em]">{inviteCode}</span>
                  <button onClick={() => { void navigator.clipboard?.writeText(inviteCode); sounds.kiss(); }} className="rounded-lg bg-white p-1.5">
                    <Copy size={13} />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="rounded-2xl bg-lavender-light/50 p-4 text-xs text-night/60">
              Local горим — cloud couple бүртгэл байхгүй.
            </p>
          )}
          <Link href="/christmas" className="btn-ghost w-full !text-xs">
            <Moon size={14} /> Цагаан жилийн булан руу
          </Link>
        </section>

        {/* Teddy bears */}
        <section className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-extrabold"><ToyBrick size={18} className="text-lavender-deep" /> Мишмүүд</h2>
            <Link href="/teddy" className="text-xs font-bold text-lavender-deep hover:underline">Бүрэн засвар →</Link>
          </div>
          <div className="flex justify-center gap-8">
            <div className="text-center">
              <TeddyBear config={bears.yours} size={90} />
              <p className="mt-1 text-xs font-bold">{bears.yours.name}</p>
            </div>
            <div className="text-center">
              <TeddyBear config={bears.partner} size={90} mood="blushing" />
              <p className="mt-1 text-xs font-bold">{bears.partner.name}</p>
            </div>
          </div>
          <div className="flex justify-center gap-2">
            <button onClick={() => setBearTab("yours")} className={`btn !px-4 !py-1.5 text-xs ${bearTab === "yours" ? "btn-primary" : "btn-ghost"}`}>
              {yourName}
            </button>
            <button onClick={() => setBearTab("partner")} className={`btn !px-4 !py-1.5 text-xs ${bearTab === "partner" ? "btn-primary" : "btn-ghost"}`} disabled={configured}>
              {partnerName}
            </button>
          </div>
          {bearTab === "yours" ? (
            <BearEditor title={bears.yours.name} config={bears.yours} onChange={(p) => void updateBear("yours", p)} />
          ) : configured ? (
            <div className="card py-6 text-center text-sm text-night/55">
              {partnerName}-ийн мишийг <span className="font-bold">тэр өөрөө</span> засна. Realtime sync ♡
            </div>
          ) : (
            <BearEditor title={bears.partner.name} config={bears.partner} onChange={(p) => void updateBear("partner", p)} />
          )}
        </section>
      </div>

      {/* account & data */}
      <section className="card space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-extrabold"><Download size={15} className="text-lavender-deep" /> Data & Account</h2>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportData} className="btn-ghost !text-xs"><Download size={13} /> Local data export</button>
          <button onClick={resetLocal} className="btn-ghost !text-xs"><RotateCcw size={13} /> Local preferences reset</button>
          {configured && (
            <button onClick={() => void signOut()} className="btn-ghost !text-xs">
              <LogOut size={13} /> Гарах
            </button>
          )}
        </div>
        <div className="rounded-2xl border border-blush-deep/40 p-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-blush-deep">
            <ShieldAlert size={14} /> Аюултай бүс
          </p>
          {configured ? (
            <button onClick={() => void deleteAccount()} disabled={deleting} className="btn-ghost !text-xs !text-blush-deep">
              <Trash2 size={13} /> {confirmDelete ? "Баталгаажуулах — устгах" : "Account устгах"}
              {deleting && "..."}
            </button>
          ) : (
            <button
              onClick={() => {
                if (!confirm("Local өгөгдлийг бүрэн устгах уу?")) return;
                Object.keys(window.localStorage)
                  .filter((k) => k.startsWith("otgulla-hug:"))
                  .forEach((k) => window.localStorage.removeItem(k));
                window.location.reload();
              }}
              className="btn-ghost !text-xs !text-blush-deep"
            >
              <UserX size={13} /> Local data бүрэн устгах
            </button>
          )}
          {confirmDelete && configured && (
            <p className="mt-2 text-[11px] text-night/50">Энэ үйлдэл couple өгөгдлийг устгана. Буцаахгүй.</p>
          )}
        </div>
        <p className="flex items-start gap-1.5 text-[11px] text-night/45">
          <Info size={12} className="mt-0.5 shrink-0" />
          {configured
            ? "Couple өгөгдөл Supabase-д хадгалагдана. Local зөвхөн theme/sound_preferences-д ашиглагдана."
            : "Энэ хувилбарын мэдээлэл зөвхөн энэ төхөөрөмжийн browser дээр хадгалагдана."}
        </p>
      </section>
    </div>
  );
}
