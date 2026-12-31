export interface Profile {
  name: string;
  partnerName: string;
  partnerLocation: string;
  yourLocation: string;
  avatar: string; // emoji
  partnerAvatar: string; // emoji
  anniversary?: string; // ISO date optional
}

export interface AppSettings {
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  theme: "moonlight" | "blush" | "night" | "dark" | "light";
  showFloatingHearts: boolean;
  yourName: string;
  partnerName: string;
  yourAvatar: string;
  partnerAvatar: string;
  yourLocation: string;
  partnerLocation: string;
}

export type InteractionKind =
  | "love"
  | "hug"
  | "kiss"
  | "missyou"
  | "goodnight"
  | "goodmorning"
  | "iloveyou";

export interface Interaction {
  id: string;
  kind: InteractionKind;
  from: "you" | "partner";
  message?: string;
  createdAt: number; // epoch ms
  read: boolean;
  senderId?: string;
}

export interface Letter {
  id: string;
  title: string;
  body: string;
  category: LetterCategory;
  from: "you" | "partner";
  createdAt: number;
  draft: boolean;
  read: boolean;
  replyToId?: string;
  featured?: boolean;
}

export type LetterCategory =
  | "all"
  | "love"
  | "apology"
  | "dream"
  | "memory"
  | "thankyou"
  | "other";

export interface TeddyConfig {
  name: string;
  furColor: string;
  bellyColor: string;
  shirtColor: string;
  accessory: "none" | "bow" | "hat" | "glasses" | "scarf";
  accessoryColor: string;
}

export interface BearPair {
  yours: TeddyConfig;
  partner: TeddyConfig;
}

export interface GameScore {
  gameId: string;
  best: number;
  updatedAt: number;
  detail?: string;
}

export interface Activity {
  id: string;
  text: string;
  createdAt: number;
}

/* ── shared house ────────────────────────────────────────────────── */

export type HouseRoom = "living" | "music" | "bedroom";
export type HouseSpot =
  | "door"
  | "sofa-left"
  | "sofa-right"
  | "tv"
  | "music"
  | "bed-left"
  | "bed-right"
  | "window";

export interface HousePresence {
  coupleId: string;
  userId: string;
  room: HouseRoom;
  spot: HouseSpot;
  activity: "idle" | "watching-tv" | "listening" | "sleeping" | "playing";
  updatedAt: number;
}

export interface HouseShared {
  coupleId: string;
  musicUrl: string | null;
  musicTitle: string | null;
  activity: {
    type: "tv" | "music" | "sleep" | "game";
    fromUserId: string;
    status: "pending" | "accepted" | "declined";
    label: string;
    at: number;
  } | null;
  updatedBy?: string | null;
  updatedAt: number;
}

/* ── ring ball ───────────────────────────────────────────────────── */

export type RingStatus = "pending" | "accepted" | "dismissed" | "expired";

export interface RingEvent {
  id: string;
  coupleId: string;
  senderId: string;
  senderName: string;
  message: string;
  status: RingStatus;
  createdAt: number;
  respondedAt?: number;
}

/* ── gifts ───────────────────────────────────────────────────────── */

export type GiftType = "rose" | "teddy" | "cake" | "letter" | "stars";

export interface Gift {
  id: string;
  coupleId: string;
  senderId: string;
  senderName: string;
  recipientId: string | null;
  type: GiftType;
  message: string;
  openedAt: number | null;
  createdAt: number;
}
