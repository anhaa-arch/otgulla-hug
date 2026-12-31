"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CharacterSprite, CharacterState } from "./CharacterSprite";
import { Mailbox } from "./Mailbox";
import { GiftBox } from "./GiftBox";
import { useCouple } from "@/components/CoupleProvider";
import { useApp } from "@/components/AppContext";
import { useRouter } from "next/navigation";

export type RoomType = "living" | "music" | "bedroom" | "garden";

export type SpotType =
  | "sofa"
  | "tv"
  | "music"
  | "bed"
  | "window"
  | "mailbox"
  | "giftbox"
  | "wardrobe"
  | "flowers"
  | "hug";

interface Spot {
  id: SpotType;
  x: number;
  y: number;
  label: string;
  icon: string;
  room: RoomType;
  action?: "open" | "invite" | "navigate";
  navigateTo?: string;
}

const ROOMS: Record<RoomType, { name: string; bg: string; spots: Spot[] }> = {
  living: {
    name: "Амралтын өрөө",
    bg: "bg-gradient-to-b from-amber-50 to-orange-50",
    spots: [
      { id: "sofa", x: 25, y: 60, label: "Софа", icon: "🛋️", room: "living", action: "invite" },
      { id: "tv", x: 70, y: 35, label: "TV", icon: "📺", room: "living", action: "invite" },
      { id: "mailbox", x: 85, y: 75, label: "Шуудангийн хайрцаг", icon: "📬", room: "living", action: "open" },
      { id: "hug", x: 50, y: 45, label: "Тэврэлт", icon: "💑", room: "living", action: "navigate", navigateTo: "/hug" },
    ],
  },
  music: {
    name: "Хөгжимийн өрөө",
    bg: "bg-gradient-to-b from-purple-50 to-pink-50",
    spots: [
      { id: "music", x: 50, y: 50, label: "Хөгжим", icon: "🎵", room: "music", action: "invite" },
      { id: "wardrobe", x: 15, y: 40, label: "Мишмүүд", icon: "🧸", room: "music", action: "navigate", navigateTo: "/teddy" },
    ],
  },
  bedroom: {
    name: "Унтлагын өрөө",
    bg: "bg-gradient-to-b from-blue-50 to-indigo-50",
    spots: [
      { id: "bed", x: 50, y: 55, label: "Ор", icon: "🛏️", room: "bedroom", action: "invite" },
      { id: "window", x: 80, y: 30, label: "Цонх", icon: "🪟", room: "bedroom" },
    ],
  },
  garden: {
    name: "Цэцэрлэг",
    bg: "bg-gradient-to-b from-green-50 to-teal-50",
    spots: [
      { id: "flowers", x: 30, y: 70, label: "Цэцэг", icon: "🌸", room: "garden" },
      { id: "giftbox", x: 70, y: 65, label: "Бэлэгний хайрцаг", icon: "🎁", room: "garden", action: "open" },
    ],
  },
};

interface CharacterPosition {
  x: number;
  y: number;
  state: CharacterState;
  room: RoomType;
}

export function GameWorld() {
  const { member, partner, coupleId } = useCouple();
  const { settings } = useApp();
  const router = useRouter();
  const [currentRoom, setCurrentRoom] = useState<RoomType>("living");
  const [yourPos, setYourPos] = useState<CharacterPosition>({ x: 50, y: 80, state: "idle", room: "living" });
  const [partnerPos, setPartnerPos] = useState<CharacterPosition | null>(null);
  const [selectedSpot, setSelectedSpot] = useState<Spot | null>(null);
  const [showInvite, setShowInvite] = useState(false);
  const [showMailbox, setShowMailbox] = useState(false);
  const [showGiftBox, setShowGiftBox] = useState(false);

  const yourAvatar = member?.avatar ?? settings.yourAvatar;
  const partnerAvatar = partner?.avatar ?? settings.partnerAvatar;

  // Simulate partner position (in real app, this comes from Supabase realtime)
  useEffect(() => {
    if (partner) {
      setPartnerPos({
        x: 65,
        y: 75,
        state: "idle",
        room: currentRoom,
      });
    }
  }, [partner, currentRoom]);

  const handleSpotClick = (spot: Spot) => {
    setSelectedSpot(spot);

    // Handle navigation
    if (spot.action === "navigate" && spot.navigateTo) {
      router.push(spot.navigateTo);
      return;
    }

    // Handle open actions
    if (spot.action === "open") {
      if (spot.id === "mailbox") {
        setShowMailbox(true);
      } else if (spot.id === "giftbox") {
        setShowGiftBox(true);
      }
      return;
    }

    // Move character to spot
    setYourPos((prev) => ({
      ...prev,
      x: spot.x,
      y: spot.y + 10,
      state: "walking",
    }));

    // After "walking", set appropriate state
    setTimeout(() => {
      let newState: CharacterState = "idle";
      if (spot.id === "sofa" || spot.id === "bed") newState = "sitting";
      if (spot.id === "bed") newState = "sleeping";

      setYourPos((prev) => ({ ...prev, state: newState }));

      // For shared activities, show invite
      if (["sofa", "tv", "music", "bed"].includes(spot.id)) {
        setShowInvite(true);
      }
    }, 500);
  };

  const handleRoomChange = (room: RoomType) => {
    setCurrentRoom(room);
    setYourPos((prev) => ({ ...prev, room, x: 50, y: 80, state: "walking" }));
    setTimeout(() => {
      setYourPos((prev) => ({ ...prev, state: "idle" }));
    }, 500);
  };

  const getRoomBackground = () => {
    return ROOMS[currentRoom].bg;
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Room background */}
      <motion.div
        key={currentRoom}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className={`absolute inset-0 ${getRoomBackground()}`}
      >
        {/* Room-specific decorations */}
        {currentRoom === "living" && (
          <>
            {/* Window */}
            <div className="absolute top-10 left-10 w-24 h-32 bg-sky-200 rounded-lg border-4 border-amber-300 shadow-inner">
              <div className="absolute inset-0 flex items-center justify-center text-4xl">☀️</div>
            </div>
            {/* Plant */}
            <div className="absolute bottom-20 right-10 text-5xl">🪴</div>
            {/* Rug */}
            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-64 h-32 bg-orange-200/50 rounded-full" />
          </>
        )}

        {currentRoom === "music" && (
          <>
            {/* Vinyl records on wall */}
            <div className="absolute top-10 left-1/2 -translate-x-1/2 flex gap-4">
              <div className="w-16 h-16 bg-gray-800 rounded-full border-4 border-gray-600" />
              <div className="w-16 h-16 bg-gray-800 rounded-full border-4 border-gray-600" />
            </div>
            {/* Musical notes decoration */}
            <div className="absolute top-20 right-20 text-4xl">🎶</div>
          </>
        )}

        {currentRoom === "bedroom" && (
          <>
            {/* Moon through window */}
            <div className="absolute top-8 right-16 w-12 h-12 bg-yellow-100 rounded-full shadow-lg">
              <div className="absolute top-2 left-2 w-3 h-3 bg-yellow-200/50 rounded-full" />
            </div>
            {/* Stars */}
            <div className="absolute top-12 right-40 text-2xl">⭐</div>
            <div className="absolute top-16 right-60 text-xl">⭐</div>
          </>
        )}

        {currentRoom === "garden" && (
          <>
            {/* Trees */}
            <div className="absolute bottom-0 left-5 text-7xl">🌳</div>
            <div className="absolute bottom-0 right-5 text-7xl">🌳</div>
            {/* Pond */}
            <div className="absolute bottom-20 left-1/2 -translate-x-1/2 w-32 h-20 bg-blue-200/60 rounded-full border-4 border-blue-300" />
            <div className="absolute bottom-24 left-1/2 -translate-x-1/2 text-3xl">🦆</div>
            {/* Fence */}
            <div className="absolute top-20 left-10 right-10 h-8 border-b-4 border-amber-400 flex justify-around">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="w-1 h-6 bg-amber-500" />
              ))}
            </div>
          </>
        )}
      </motion.div>

      {/* Interactive spots */}
      {ROOMS[currentRoom].spots.map((spot) => (
        <motion.button
          key={spot.id}
          className="absolute cursor-pointer z-20"
          style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handleSpotClick(spot)}
        >
          <div className="relative">
            <span className="text-4xl drop-shadow-lg">{spot.icon}</span>
            <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap bg-white/90 px-2 py-0.5 rounded-full text-xs font-bold text-gray-700 shadow-sm">
              {spot.label}
            </div>
          </div>
        </motion.button>
      ))}

      {/* Your character */}
      {yourPos.room === currentRoom && (
        <CharacterSprite
          avatar={yourAvatar}
          state={yourPos.state}
          x={yourPos.x}
          y={yourPos.y}
          scale={1.2}
        />
      )}

      {/* Partner character */}
      {partnerPos && partnerPos.room === currentRoom && (
        <CharacterSprite
          avatar={partnerAvatar}
          state={partnerPos.state}
          x={partnerPos.x}
          y={partnerPos.y}
          scale={1.2}
          flip={true}
        />
      )}

      {/* Room selector */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex gap-2 bg-white/90 backdrop-blur-md rounded-full p-2 shadow-lg">
        {(Object.keys(ROOMS) as RoomType[]).map((room) => (
          <button
            key={room}
            onClick={() => handleRoomChange(room)}
            className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${
              currentRoom === room
                ? "bg-pink-500 text-white shadow-md"
                : "hover:bg-pink-100 text-gray-600"
            }`}
          >
            {ROOMS[room].name}
          </button>
        ))}
      </div>

      {/* Activity invite modal */}
      <AnimatePresence>
        {showInvite && selectedSpot && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
            onClick={() => setShowInvite(false)}
          >
            <div
              className="bg-white rounded-3xl p-6 shadow-2xl max-w-sm mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-hand text-2xl text-pink-600 mb-2">Урилга</h3>
              <p className="text-gray-600 mb-4">
                {selectedSpot.id === "sofa" && "Софа дээр суух уу?"}
                {selectedSpot.id === "tv" && "TV үзэх үү?"}
                {selectedSpot.id === "music" && "Хөгжим сонсох уу?"}
                {selectedSpot.id === "bed" && "Хамт унтах уу?"}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowInvite(false);
                    // In real app, send invite via Supabase
                  }}
                  className="flex-1 py-2 bg-pink-500 text-white rounded-full font-bold hover:bg-pink-600 transition-colors"
                >
                  Урих
                </button>
                <button
                  onClick={() => setShowInvite(false)}
                  className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-full font-bold hover:bg-gray-300 transition-colors"
                >
                  Цуцлах
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mailbox modal */}
      <AnimatePresence>
        {showMailbox && <Mailbox onClose={() => setShowMailbox(false)} />}
      </AnimatePresence>

      {/* Gift box modal */}
      <AnimatePresence>
        {showGiftBox && <GiftBox onClose={() => setShowGiftBox(false)} />}
      </AnimatePresence>
    </div>
  );
}
