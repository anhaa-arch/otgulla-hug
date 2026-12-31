"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Armchair,
  BedDouble,
  Check,
  Lamp,
  Link2,
  Moon,
  Music,
  Tv,
  Users,
  X,
  Youtube,
} from "lucide-react";
import { useHouse } from "@/hooks/useCloud";
import { useCouple } from "@/components/CoupleProvider";
import { isSupabaseConfigured } from "@/lib/config";
import { sounds } from "@/lib/sound";
import type { HousePresence, HouseRoom, HouseShared, HouseSpot } from "@/lib/types";

const ROOMS: { id: HouseRoom; label: string; emoji: string }[] = [
  { id: "living", label: "Амралтын өрөө", emoji: "🛋️" },
  { id: "music", label: "Хɵгжимийн өрөө", emoji: "🎵" },
  { id: "bedroom", label: "Унтлагын өрөө", emoji: "🛏️" },
];

/* spot positions in % within the scene */
const SPOTS: Record<HouseRoom, Partial<Record<HouseSpot, { x: number; y: number }>>> = {
  living: {
    door: { x: 8, y: 80 },
    "sofa-left": { x: 26, y: 56 },
    "sofa-right": { x: 50, y: 56 },
    tv: { x: 80, y: 30 },
    window: { x: 88, y: 70 },
  },
  music: {
    door: { x: 8, y: 80 },
    music: { x: 50, y: 40 },
    window: { x: 86, y: 26 },
    "sofa-left": { x: 28, y: 60 },
    "sofa-right": { x: 55, y: 60 },
  },
  bedroom: {
    door: { x: 8, y: 80 },
    "bed-left": { x: 30, y: 54 },
    "bed-right": { x: 56, y: 54 },
    window: { x: 86, y: 24 },
  },
};

const INVITES: Record<
  string,
  { label: string; spot: HouseSpot; room: HouseRoom; activity: HousePresence["activity"] }
> = {
  tv: { label: "TV үзэхийг урих", spot: "sofa-left", room: "living", activity: "watching-tv" },
  music: { label: "Хөгжим сонсохыг урих", spot: "music", room: "music", activity: "listening" },
  sleep: { label: "Хамт унтахыг урих", spot: "bed-left", room: "bedroom", activity: "sleeping" },
};

interface Actor {
  uid: string;
  avatar: string;
  name: string;
  room: HouseRoom;
  spot: HouseSpot;
  activity: HousePresence["activity"];
}

export function HouseWorld() {
  const configured = isSupabaseConfigured();
  const { user } = useCouple();
  const {
    presence, shared, myPresence, partnerPresence, member, partner,
    move, setActivity, updateShared,
  } = useHouse();

  const [musicInput, setMusicInput] = useState("");
  const [musicTitle, setMusicTitle] = useState("");

  const myRoom = myPresence?.room ?? "living";
  const bothHere = !!partnerPresence;
  const sleeping = myPresence?.activity === "sleeping" || partnerPresence?.activity === "sleeping";

  // heartbeat: keep our presence fresh + announce room/spot changes
  useEffect(() => {
    if (!configured) return;
    const t = setInterval(() => {
      void move(myPresence?.room ?? "living", myPresence?.spot ?? "door", myPresence?.activity);
    }, 8000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configured, myPresence?.room, myPresence?.spot, myPresence?.activity, move]);

  const avatarFor = (uid?: string | null) =>
    uid === member?.user_id ? member?.avatar ?? "🐻" : partner?.avatar ?? "🐰";
  const nameFor = (uid?: string | null) =>
    uid === member?.user_id ? member?.display_name ?? "Та" : partner?.display_name ?? "Хайртай";

  const toActor = (p: HousePresence | null | undefined): Actor | null =>
    p
      ? {
          uid: p.userId,
          avatar: avatarFor(p.userId),
          name: nameFor(p.userId),
          room: p.room,
          spot: p.spot,
          activity: p.activity,
        }
      : null;

  const me = toActor(myPresence);
  const them = toActor(partnerPresence);

  const goRoom = (room: HouseRoom) => {
    sounds.click();
    const fallback: HouseSpot = room === "living" ? "door" : room === "music" ? "music" : "door";
    const keep = myPresence?.spot && SPOTS[room][myPresence.spot] ? myPresence.spot : fallback;
    void move(room, keep, "idle");
    void setActivity("idle");
  };

  const goSpot = (room: HouseRoom, spot: HouseSpot) => {
    sounds.pop();
    const act: HousePresence["activity"] =
      spot === "tv" ? "watching-tv" : spot === "music" ? "listening" : spot.startsWith("bed") ? "sleeping" : "idle";
    void move(room, spot, act);
  };

  const invite = async (type: "tv" | "music" | "sleep") => {
    sounds.ring();
    await updateShared({
      activity: { type, fromUserId: user?.id ?? "", status: "pending", label: INVITES[type].label, at: Date.now() },
    });
  };

  const respondInvite = async (accept: boolean) => {
    const act = shared?.activity;
    if (!act) return;
    sounds.click();
    await updateShared({ activity: { ...act, status: accept ? "accepted" : "declined" } });
    if (accept) {
      const meta = INVITES[act.type];
      const isSender = act.fromUserId === user?.id;
      const mySpot: HouseSpot = isSender ? "sofa-right" : meta.spot;
      const partnerSpot: HouseSpot = isSender ? meta.spot : "sofa-right";
      void move(meta.room, mySpot, meta.activity);
      if (meta.activity === "sleeping") void move("bedroom", partnerSpot === "bed-left" ? "bed-right" : "bed-left", "sleeping");
      else void move(meta.room, partnerSpot, meta.activity);
      if (act.type === "tv") window.open("https://looktv.mn", "_blank", "noopener,noreferrer");
    }
    setTimeout(() => void updateShared({ activity: null }), 4000);
  };

  const shareMusic = async () => {
    const url = musicInput.trim();
    if (!url) return;
    await updateShared({ musicUrl: url, musicTitle: musicTitle.trim() || url });
    setMusicInput("");
    setMusicTitle("");
    sounds.win();
  };

  const pendingInvite =
    shared?.activity && shared.activity.status === "pending" && shared.activity.fromUserId !== user?.id
      ? shared.activity
      : null;

  return (
    <div className="space-y-4">
      {/* room tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {ROOMS.map((r) => (
          <button
            key={r.id}
            onClick={() => goRoom(r.id)}
            className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-all ${
              myRoom === r.id
                ? "border-lavender-deep bg-lavender-light/70 shadow-soft"
                : "border-lavender/30 bg-white/50 hover:bg-white/80"
            }`}
          >
            <span className="text-lg">{r.emoji}</span> {r.label}
            {partnerPresence?.room === r.id && (
              <span className="ml-1 h-2 w-2 rounded-full bg-emerald-400" title="Хайртай энд байна" />
            )}
          </button>
        ))}
      </div>

      {/* status strip */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="chip">
          <Users size={12} /> {bothHere ? "Хоёулаа гэрт" : "Зөвхөн та гэрт"}
        </span>
        {them && (
          <span className="chip">
            {them.avatar} {them.name} — {ROOMS.find((r) => r.id === them.room)?.label}
          </span>
        )}
        {!configured && <span className="chip">Local горим — sync идэвхгүй</span>}
      </div>

      {/* scene */}
      <div
        className={`relative overflow-hidden rounded-3xl border border-lavender/30 shadow-soft transition-all duration-1000 ${
          sleeping ? "brightness-[0.55]" : ""
        }`}
        style={{ minHeight: 380 }}
      >
        <RoomBackdrop room={myRoom} sleeping={sleeping} />
        <SpotButtons room={myRoom} onSpot={goSpot} disabled={!configured} />

        <AnimatePresence>
          {them && them.room === myRoom && (
            <AvatarToken key="partner" actor={them} zIndex={20} />
          )}
          {me && <AvatarToken key="me" actor={me} zIndex={30} />}
        </AnimatePresence>

        {!partnerPresence && configured && (
          <div className="absolute inset-x-0 bottom-3 z-10 text-center text-[11px] font-semibold text-white/75">
            💌 Хайртаа "Гэрт оръё" гэж хэлээрэй
          </div>
        )}

        {/* invite banner */}
        <AnimatePresence>
          {pendingInvite && (
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="absolute inset-x-3 bottom-3 z-40 rounded-2xl border border-lavender/40 bg-white/90 p-3 shadow-glow backdrop-blur"
            >
              <p className="text-sm font-extrabold">
                💌 {nameFor(pendingInvite.fromUserId)}: {pendingInvite.label}
              </p>
              <div className="mt-2 flex gap-2">
                <button onClick={() => void respondInvite(true)} className="btn-primary flex-1 !py-1.5 text-xs">
                  <Check size={14} /> Тиймээ
                </button>
                <button onClick={() => void respondInvite(false)} className="btn-ghost flex-1 !py-1.5 text-xs">
                  <X size={14} /> Үгүй
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* action bar */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <ActionBtn icon={Tv} label="TV урих" onClick={() => void invite("tv")} disabled={!configured || !partnerPresence} />
        <ActionBtn icon={Music} label="Хөгжим урих" onClick={() => void invite("music")} disabled={!configured || !partnerPresence} />
        <ActionBtn icon={Moon} label="Унтах урих" onClick={() => void invite("sleep")} disabled={!configured || !partnerPresence} />
        <ActionBtn icon={Armchair} label="Суварга руу" onClick={() => goSpot(myRoom, "sofa-left")} disabled={!configured} />
      </div>

      {/* music panel */}
      {myRoom === "music" && (
        <div className="card space-y-3">
          <h3 className="flex items-center gap-2 font-extrabold">
            <Music size={16} className="text-lavender-deep" /> Хөгжим
          </h3>
          {shared?.musicUrl ? (
            <div className="flex items-center gap-3 rounded-2xl bg-white/50 p-3">
              <span className="text-2xl">🎵</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{shared.musicTitle ?? shared.musicUrl}</p>
                <p className="text-[11px] text-night/50">
                  {shared.updatedBy === user?.id ? "Та хадгалсан" : `${nameFor(shared.updatedBy)} хадгалсан`}
                </p>
              </div>
              <a
                href={shared.musicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost !px-3 !py-1.5 text-xs"
              >
                <Youtube size={14} /> Авах
              </a>
              <button onClick={() => void updateShared({ musicUrl: null, musicTitle: null })} className="btn-ghost !px-3 !py-1.5 text-xs">
                <X size={14} />
              </button>
            </div>
          ) : (
            <p className="text-sm text-night/60">YouTube music link-ээ хуваалц. Хайртаа харагдана.</p>
          )}
          <div className="flex gap-2">
            <input
              className="input flex-1"
              placeholder="https://youtube.com/watch?v=..."
              value={musicInput}
              onChange={(e) => setMusicInput(e.target.value)}
            />
            <input
              className="input w-28"
              placeholder="Жичээ"
              value={musicTitle}
              onChange={(e) => setMusicTitle(e.target.value)}
            />
            <button onClick={() => void shareMusic()} className="btn-primary !px-4 text-xs" disabled={!musicInput.trim()}>
              <Link2 size={14} /> Хуваалцах
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ActionBtn({
  icon: Icon,
  label,
  onClick,
  disabled,
}: {
  icon: typeof Tv;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button onClick={onClick} disabled={disabled} className="btn-ghost !justify-start !px-4 !py-3 text-xs">
      <Icon size={15} className="text-lavender-deep" /> {label}
    </button>
  );
}

function AvatarToken({ actor, zIndex }: { actor: Actor; zIndex: number }) {
  const pos = SPOTS[actor.room]?.[actor.spot] ?? SPOTS[actor.room]?.door ?? { x: 10, y: 80 };
  const sleeping = actor.activity === "sleeping";
  const sitting = actor.spot === "sofa-left" || actor.spot === "sofa-right";
  return (
    <motion.div
      className="absolute z-10 flex flex-col items-center"
      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
      initial={false}
      animate={{ x: "-50%", y: "-50%", rotate: sleeping ? 90 : 0 }}
      transition={{ type: "spring", stiffness: 120, damping: 18 }}
    >
      <motion.div
        animate={sleeping ? {} : { y: [0, -4, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        className={`flex h-12 w-12 items-center justify-center rounded-full border-2 text-2xl shadow-glow ${
          actor.uid ? "border-blush bg-white/90" : ""
        }`}
        style={{ borderColor: "rgba(244,201,221,0.9)", zIndex }}
      >
        {actor.avatar}
        {sleeping && <span className="absolute -top-3 text-xs">💤</span>}
      </motion.div>
      <span className="mt-1 max-w-[90px] truncate rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-bold text-white">
        {actor.name}
        {sitting && " 🛋️"}
      </span>
    </motion.div>
  );
}

function RoomBackdrop({ room, sleeping }: { room: HouseRoom; sleeping: boolean }) {
  const wall =
    room === "bedroom"
      ? "from-[#3a2f55] to-[#241d3d]"
      : room === "music"
      ? "from-[#4a3560] to-[#2c2145]"
      : "from-[#5a4a7a] to-[#37305a]";
  return (
    <div className="absolute inset-0">
      <div className={`absolute inset-0 bg-gradient-to-b ${wall}`} />
      <div className="absolute inset-x-0 bottom-0 h-[22%] bg-[#4a3a63]/80" />
      {/* window with moon */}
      <div className="absolute right-[8%] top-[8%] h-24 w-20 rounded-2xl border-4 border-[#2c2145] bg-gradient-to-b from-[#1b2350] to-[#3a3f7a]">
        <div className="absolute inset-x-0 top-1/2 h-1 bg-[#2c2145]" />
        <div className="absolute inset-y-0 left-1/2 w-1 bg-[#2c2145]" />
        <motion.div
          className="absolute left-2 top-2 h-2 w-2 rounded-full bg-cream"
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
      </div>
      {room === "living" && (
        <>
          <div className="absolute left-[14%] top-[50%] h-14 w-44 rounded-2xl bg-[#8a6fb8]/90" />
          <div className="absolute left-[14%] top-[44%] h-9 w-44 rounded-2xl bg-[#f4c9dd]/80" />
          <div className="absolute right-[5%] top-[26%] h-[4.5rem] w-28 rounded-xl border-4 border-[#2c2145] bg-[#1c1836]">
            <div className="absolute inset-1 rounded-lg bg-gradient-to-br from-lavender/60 to-blush/60" />
          </div>
          <div className="absolute bottom-[6%] left-[34%] text-3xl opacity-80">🧸</div>
        </>
      )}
      {room === "music" && (
        <>
          <div className="absolute left-[40%] top-[26%] h-24 w-24 rounded-full border-8 border-[#2c2145] bg-gradient-to-br from-blush/70 to-lavender/70">
            <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-night" />
          </div>
          <div className="absolute bottom-[8%] left-[18%] text-4xl">🎧</div>
          <div className="absolute bottom-[10%] right-[18%] text-4xl">🎸</div>
        </>
      )}
      {room === "bedroom" && (
        <div className="absolute left-[16%] top-[48%] h-20 w-72 rounded-2xl bg-[#6b4f8f]">
          <div className="absolute inset-x-3 top-3 h-8 rounded-xl bg-[#f4c9dd]/70" />
          <div className="absolute bottom-2 left-3 h-6 w-10 rounded-lg bg-[#fff9fd]/60" />
          <div className="absolute bottom-2 right-3 h-6 w-10 rounded-lg bg-[#fff9fd]/60" />
        </div>
      )}
      <LampGlow sleeping={sleeping} />
    </div>
  );
}

function LampGlow({ sleeping }: { sleeping: boolean }) {
  return (
    <motion.div
      className="absolute left-[9%] top-[12%] h-12 w-12 rounded-full"
      style={{ background: "radial-gradient(circle, rgba(255,220,150,0.85), transparent 70%)" }}
      animate={sleeping ? { opacity: 0.15, scale: 0.6 } : { opacity: [0.5, 0.9, 0.5], scale: [1, 1.15, 1] }}
      transition={{ duration: sleeping ? 2 : 3, repeat: sleeping ? 0 : Infinity }}
    />
  );
}

function SpotButtons({
  room,
  onSpot,
  disabled,
}: {
  room: HouseRoom;
  onSpot: (r: HouseRoom, s: HouseSpot) => void;
  disabled?: boolean;
}) {
  const spots: { spot: HouseSpot; label: string; icon: typeof Tv }[] =
    room === "living"
      ? [
          { spot: "sofa-left", label: "Суварга", icon: Armchair },
          { spot: "sofa-right", label: "Суварга", icon: Armchair },
          { spot: "tv", label: "TV", icon: Tv },
          { spot: "window", label: "Цонх", icon: Lamp },
        ]
      : room === "music"
      ? [
          { spot: "music", label: "Хөгжим", icon: Music },
          { spot: "window", label: "Цонх", icon: Lamp },
        ]
      : [
          { spot: "bed-left", label: "Ор (зүүн)", icon: BedDouble },
          { spot: "bed-right", label: "Ор (баруун)", icon: BedDouble },
          { spot: "window", label: "Цонх", icon: Lamp },
        ];
  return (
    <div className="absolute inset-x-0 bottom-2 z-10 flex flex-wrap justify-center gap-1.5 px-3">
      {spots.map(({ spot, label, icon: Icon }) => (
        <button
          key={spot + label}
          disabled={disabled}
          onClick={() => onSpot(room, spot)}
          className="flex items-center gap-1 rounded-full border border-white/25 bg-black/25 px-2.5 py-1 text-[10px] font-bold text-white/90 backdrop-blur transition hover:bg-black/40"
        >
          <Icon size={11} /> {label}
        </button>
      ))}
    </div>
  );
}
