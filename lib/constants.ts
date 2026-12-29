import type {
  AppSettings,
  BearPair,
  Letter,
  QuizQuestion,
  TeddyConfig,
} from "./types";

export const APP_NAME = "OTGULLA-HUG";
export const TAGLINE = "A LITTLE UNIVERSE MADE FOR TWO. ♡";
export const PROJECT_ID = "otgulla-hug";

export const COLORS = {
  lavender: "#B9A5E8",
  blush: "#F4C9DD",
  cream: "#FFF9FD",
  night: "#292747",
  lilac: "#E9DFFD",
};

export const FUR_COLORS = [
  { name: "Lavender", value: "#B9A5E8" },
  { name: "Blush", value: "#F4C9DD" },
  { name: "Honey", value: "#E8C98A" },
  { name: "Cocoa", value: "#B08968" },
  { name: "Cream", value: "#FFF3E0" },
  { name: "Sage", value: "#A8C3A0" },
  { name: "Sky", value: "#A9C7E8" },
  { name: "Rose", value: "#E8A0B4" },
];

export const BELLY_COLORS = [
  { name: "Cream", value: "#FFF9FD" },
  { name: "White", value: "#FFFFFF" },
  { name: "Peach", value: "#FFE3D0" },
  { name: "Lilac", value: "#E9DFFD" },
];

export const SHIRT_COLORS = [
  { name: "Lavender", value: "#B9A5E8" },
  { name: "Blush", value: "#F4C9DD" },
  { name: "Night", value: "#292747" },
  { name: "Sky", value: "#A9C7E8" },
  { name: "Sage", value: "#A8C3A0" },
  { name: "Gold", value: "#F2C879" },
];

export const ACCESSORIES = ["none", "bow", "hat", "glasses", "scarf"] as const;

export const ACCESSORY_COLORS = [
  { name: "Blush", value: "#F4C9DD" },
  { name: "Lavender", value: "#B9A5E8" },
  { name: "Red", value: "#E57373" },
  { name: "Gold", value: "#F2C879" },
  { name: "Mint", value: "#9FDCC0" },
];

export const TIMEZONES = {
  mongolia: "Asia/Ulaanbaatar",
  seoul: "Asia/Seoul",
};

export const DEFAULT_PROFILE = {
  name: "Би чи",
  partnerName: "Отгонжаргал",
  partnerLocation: "Солонгос",
  yourLocation: "Монгол",
};

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  notificationsEnabled: true,
  theme: "moonlight",
  showFloatingHearts: true,
  yourName: "Би чи",
  partnerName: "Отгонжаргал",
  yourAvatar: "🐻",
  partnerAvatar: "🐰",
  yourLocation: "Монгол",
  partnerLocation: "Солонгос",
};

export const DEFAULT_TEDDY: TeddyConfig = {
  name: "Мишка",
  furColor: "#B9A5E8",
  bellyColor: "#FFF9FD",
  shirtColor: "#F4C9DD",
  accessory: "bow",
  accessoryColor: "#F4C9DD",
};

export const DEFAULT_BEAR_PAIR: BearPair = {
  yours: { ...DEFAULT_TEDDY, name: "Мишка" },
  partner: {
    ...DEFAULT_TEDDY,
    name: "Пүүш",
    furColor: "#F4C9DD",
    bellyColor: "#FFF9FD",
    shirtColor: "#B9A5E8",
    accessory: "scarf",
    accessoryColor: "#B9A5E8",
  },
};

export const INTERACTION_LABELS: Record<string, { label: string; emoji: string; notify: string }> = {
  love: { label: "Хайртай", emoji: "❤️", notify: "Чамд нэг хүн хайртай гэдгээ хэллээ!" },
  hug: { label: "Тэврэлт", emoji: "🤗", notify: "Чамайг тэврэхийг хүсэж байна!" },
  kiss: { label: "Үнсэлт", emoji: "💋", notify: "Чамд үнсэлт илгээв! 💋" },
  missyou: { label: "Санаж байна", emoji: "🥺", notify: "Чамайг их санаж байна!" },
  goodnight: { label: "Сайхан амраарай", emoji: "🌙", notify: "Сайхан амраарай! 🌙" },
  goodmorning: { label: "Өглөөний мэнд", emoji: "☀️", notify: "Өглөөний мэнд! ☀️" },
  iloveyou: { label: "Чамдаа хайртай шүү", emoji: "💗", notify: "Чамдаа маш их хайртай шүү 💗" },
};

export const LETTER_CATEGORIES: {
  id: Letter["category"] | "all";
  label: string;
  emoji: string;
}[] = [
  { id: "all", label: "Бүгд", emoji: "💌" },
  { id: "love", label: "Хайр", emoji: "❤️" },
  { id: "apology", label: "Уучлал", emoji: "🌸" },
  { id: "dream", label: "Зарад", emoji: "🌙" },
  { id: "memory", label: "Дурдалт", emoji: "📸" },
  { id: "thankyou", label: "Баярлалт", emoji: "🙏" },
  { id: "other", label: "Бусад", emoji: "✨" },
];

export const FEATURED_LETTER_TITLE = "Миний хайртай Отгонжаргалдаа... ♡";

export const FEATURED_LETTER_BODY = `Миний хамгийн онцгой хүн Отгонжаргал минь,
Энэ шинэ жилийн хамгийн том хүсэл минь юу гээч? Чамтайгаа аль болох хурдан уулзаж, чамайгаа чанга тэврээд, энэ олон хоногийн санасан сэтгэлээ нэг л удаа ч байсан тайвшруулах.
Бид хоёр хамтдаа 3 гаруй жилийг туулжээ. Энэ хугацаанд инээж баярласан, бие биенээ санасан, заримдаа хэцүү байсан өдрүүд ч олон байлаа. Гэхдээ энэ бүх хугацаанд чи миний хувьд ямар үнэ цэнтэй хүн болохыг улам их мэдэрсэн.
Одоо чи минь Солонгост, харин би Монголдоо байгаа ч бидний хоорондох зай миний чамд зориулсан хайрыг өчүүхэн ч багасгаж чадахгүй юм байна.
Заримдаа чамайгаа үнэхээр их санана. Хажууд чинь байж, гараас чинь хөтөлж, инээмсэглэлийг чинь ойроос харахыг хүснэ. Чамтайгаа зүгээр л хамт сууж, юу ч ярилгүй байсан ч аз жаргалтай байхсан гэж боддог.
Гэхдээ хайраа, энэ удаан хүлээлт удахгүй дуусна аа. Би чам дээрээ очно. Чамайгаа дахин тэвэрч, хамтдаа алхаж, санасан бүхнээ нөхөж, олон сайхан дурсамж бүтээх өдөр тун удахгүй ирнэ.
Шинэ он бид хоёрт илүү их аз жаргал, хамт байх мөчүүд, биелэх мөрөөдөл авчраасай.
Чи минь хаана ч байсан өөрийгөө хайрлаж, үргэлж инээмсэглэж яваарай. Чамайг маш их санаж байгаа, бас удахгүй уулзах өдрөө хоног тоолон хүлээж байгаа шүү.
3 гаруй жил хамт байсан шигээ цаашдаа ч олон жилийг хамтдаа туулмаар байна.
Чамдаа маш их хайртай. Удахгүй уулзъя, миний хайр. ❤️
Үргэлж чинийх... ♡`;

export const DEFAULT_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "q1",
    question: "Бид хэдэн жил хамтжаад байна вэ?",
    options: ["1 жил", "2 жил", "3 жил", "5 жил"],
    answerIndex: 2,
    hint: "Гурван жилээс удаан",
  },
  {
    id: "q2",
    question: "Отгонжаргал хаана амьдардаг вэ?",
    options: ["Монгол", "Япон", "Солонгос", "АНУ"],
    answerIndex: 2,
  },
  {
    id: "q3",
    question: "Би хаана төрсөн вэ?",
    options: ["Улаанбаатар", "Эрдэнэт", "Дархан", "Чойбалсан"],
    answerIndex: 0,
  },
  {
    id: "q4",
    question: "Тэрний дуртай өнгө аль вэ?",
    options: ["Цэнхэр", "Ногоон", "Ягаан", "Саарал"],
    answerIndex: 2,
  },
  {
    id: "q5",
    question: "Тэдний дуртай хоол аль вэ?",
    options: ["Бууз", "Цуйван", "Паста", "Суши"],
    answerIndex: 0,
  },
];

export const DEFAULT_LETTERS: Letter[] = [
  {
    id: "featured-letter",
    title: FEATURED_LETTER_TITLE,
    body: FEATURED_LETTER_BODY,
    category: "love",
    from: "partner",
    createdAt: Date.now(),
    draft: false,
    read: false,
    featured: true,
  },
];
