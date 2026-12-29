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
  theme: "moonlight" | "blush";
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

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  hint?: string;
}

export interface Activity {
  id: string;
  text: string;
  createdAt: number;
}
