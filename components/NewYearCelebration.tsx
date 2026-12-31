"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/**
 * Exact Mongolia Local Time target:
 * January 1, 2027 00:00:00 Asia/Ulaanbaatar (UTC+8, no DST)
 * === December 31, 2026 16:00:00 UTC === 1798732800000 ms epoch
 */
export const MONGOLIA_TZ = "Asia/Ulaanbaatar";
export const NEW_YEAR_2027_UTC_MS = Date.UTC(2026, 11, 31, 16, 0, 0);

// Exact phase boundaries (seconds relative to 2027-01-01 00:00:00 UTC+8)
const COUNTDOWN_START_S = -60;
const FIREWORKS_END_S = 18;
const FINALE_LAUNCH_S = 17.35;
const FINALE_BURST_S = 18.0;
const MESSAGE_IN_S = 18.35;
const MESSAGE_FADE_START_S = 22.8;
const EVENT_END_S = 26.8;

const COMPLETED_STORAGE_KEY = "otgulla-hug:ny2027-completed";

type Phase = "idle" | "countdown" | "celebration" | "finale" | "fadeout" | "done";
export type PreviewStage = "countdown60" | "countdown10" | "fireworks" | "finale";

interface Star {
  x: number;
  y: number;
  size: number;
  baseAlpha: number;
  phase: number;
  speed: number;
  tint: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
  color: string;
}

interface AmbientEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  secondaryColor?: string;
  palette: string[];
  kind: ShellKind;
  scale: number;
  isFinale?: boolean;
  trail: { x: number; y: number }[];
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  age: number;
  life: number;
  drag: number;
  gravity: number;
  twinkle?: boolean;
  strobe?: boolean;
  splitAt?: number;
  didSplit?: boolean;
  isFinale?: boolean;
  swirl?: boolean;
  targetAngle?: number;
  targetRadius?: number;
}

interface FlashGlow {
  x: number;
  y: number;
  radius: number;
  color: string;
  age: number;
  life: number;
  peakAlpha: number;
}

type ShellKind =
  | "peony"
  | "chrysanthemum"
  | "willow"
  | "pistil"
  | "ring"
  | "crossette"
  | "palm"
  | "rainbow"
  | "heart";

const PALETTES = {
  gold: ["#FFE89E", "#FFD166", "#FFB703", "#FFF6D1"],
  roseGold: ["#FFE29F", "#FF99C8", "#FF5C8A", "#FFD166", "#FFF0F5"],
  redPink: ["#FF3B6B", "#FF69B4", "#FF9EC4", "#E11D48", "#FFE4EC"],
  purpleBlue: ["#C084FC", "#A855F7", "#818CF8", "#38BDF8", "#E9D5FF"],
  whiteDiamond: ["#FFFFFF", "#F8FAFC", "#E0F2FE", "#FEF3C7"],
  rainbow: [
    "#FF3B6B",
    "#FF8C42",
    "#FFD166",
    "#4ADE80",
    "#38BDF8",
    "#818CF8",
    "#F472B6",
  ],
};

const PALETTE_LIST = [
  PALETTES.gold,
  PALETTES.roseGold,
  PALETTES.redPink,
  PALETTES.purpleBlue,
  PALETTES.whiteDiamond,
  PALETTES.rainbow,
];

const SHELL_KINDS: ShellKind[] = [
  "peony",
  "chrysanthemum",
  "willow",
  "pistil",
  "ring",
  "crossette",
  "palm",
  "rainbow",
  "heart",
];

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getPhaseFromElapsed(elapsedS: number): Phase {
  if (elapsedS < COUNTDOWN_START_S) return "idle";
  if (elapsedS < 0) return "countdown";
  if (elapsedS < FINALE_BURST_S) return "celebration";
  if (elapsedS < MESSAGE_FADE_START_S) return "finale";
  if (elapsedS < EVENT_END_S) return "fadeout";
  return "done";
}

function previewStageToElapsed(stage: PreviewStage): number {
  switch (stage) {
    case "countdown60":
      return -60;
    case "countdown10":
      return -10.2;
    case "fireworks":
      return 0;
    case "finale":
      return 16.0;
  }
}

function formatUlaanbaatarClock(ms: number): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: MONGOLIA_TZ,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date(ms));
  } catch {
    return "";
  }
}

function hasCompletedInStorage(): boolean {
  try {
    return window.localStorage.getItem(COMPLETED_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function markCompletedInStorage(): void {
  try {
    window.localStorage.setItem(COMPLETED_STORAGE_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

export function NewYearCelebration({ children }: { children: React.ReactNode }) {
  const skyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const flashElRef = useRef<HTMLDivElement | null>(null);
  const yearTitleRef = useRef<HTMLDivElement | null>(null);
  const messageElRef = useRef<HTMLDivElement | null>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [countdownNum, setCountdownNum] = useState<number>(60);
  const [countdownBeatKey, setCountdownBeatKey] = useState<number>(60);
  const [showMessage, setShowMessage] = useState<boolean>(false);
  const [showYearTitle, setShowYearTitle] = useState<boolean>(false);
  const [previewMode, setPreviewMode] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [ubTime, setUbTime] = useState<string>("");

  // Single authoritative clock source stored in ref (avoids stale closures and timer drift)
  const previewRef = useRef<{ active: boolean; startPerf: number; startElapsedS: number }>({
    active: false,
    startPerf: 0,
    startElapsedS: 0,
  });

  // Simulation refs (single animation loop instance)
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const sizeRef = useRef<{ w: number; h: number; dpr: number; isMobile: boolean }>({
    w: 1280,
    h: 720,
    dpr: 1,
    isMobile: false,
  });
  const starsRef = useRef<Star[]>([]);
  const shootingStarsRef = useRef<ShootingStar[]>([]);
  const embersRef = useRef<AmbientEmber[]>([]);
  const rocketsRef = useRef<Rocket[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const flashesRef = useRef<FlashGlow[]>([]);

  const choreoRef = useRef({
    didOpeningSalvo: false,
    didFinaleLaunch: false,
    didFinaleBurst: false,
    didMidJoinBurst: false,
    nextRocketAt: 0,
    nextShootingStarAt: 0,
    lastElapsedS: -9999,
    lastPhase: "idle" as Phase,
    lastCountNum: -1,
    completedWritten: false,
  });

  const getElapsedSeconds = useCallback((): number => {
    const pv = previewRef.current;
    if (pv.active) {
      return pv.startElapsedS + (performance.now() - pv.startPerf) / 1000;
    }
    return (Date.now() - NEW_YEAR_2027_UTC_MS) / 1000;
  }, []);

  const clearFxState = useCallback(() => {
    rocketsRef.current = [];
    sparksRef.current = [];
    flashesRef.current = [];
    shootingStarsRef.current = [];
    choreoRef.current = {
      didOpeningSalvo: false,
      didFinaleLaunch: false,
      didFinaleBurst: false,
      didMidJoinBurst: false,
      nextRocketAt: 0,
      nextShootingStarAt: 0,
      lastElapsedS: -9999,
      lastPhase: "idle",
      lastCountNum: -1,
      completedWritten: false,
    };
  }, []);

  const startPreview = useCallback(
    (stage: PreviewStage) => {
      clearFxState();
      const startElapsedS = previewStageToElapsed(stage);
      previewRef.current = {
        active: true,
        startPerf: performance.now(),
        startElapsedS,
      };
      setPreviewMode(true);
      const nextPhase = getPhaseFromElapsed(startElapsedS);
      setPhase(nextPhase);
      if (nextPhase === "countdown") {
        const n = Math.max(1, Math.min(60, Math.ceil(-startElapsedS)));
        setCountdownNum(n);
        setCountdownBeatKey(n);
      }
      setShowMessage(false);
      setShowYearTitle(nextPhase === "celebration");
    },
    [clearFxState]
  );

  const stopPreview = useCallback(() => {
    previewRef.current.active = false;
    setPreviewMode(false);
    clearFxState();
    setShowMessage(false);
    setShowYearTitle(false);
    const realElapsed = (Date.now() - NEW_YEAR_2027_UTC_MS) / 1000;
    const nextPhase =
      realElapsed >= EVENT_END_S || hasCompletedInStorage()
        ? "done"
        : getPhaseFromElapsed(realElapsed);
    setPhase(nextPhase);
  }, [clearFxState]);

  // Detect dev mode, reduced motion, URL preview params, and listen for custom preview event
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onMq);

    // Check URL query param for preview mode (does NOT alter real event timestamp)
    const params = new URLSearchParams(window.location.search);
    const previewParam = params.get("preview");
    if (previewParam === "ny2027") {
      startPreview("countdown10");
    } else if (previewParam === "ny2027-60") {
      startPreview("countdown60");
    } else if (previewParam === "ny2027-fireworks") {
      startPreview("fireworks");
    } else if (previewParam === "ny2027-finale") {
      startPreview("finale");
    }

    const onCustomPreview = (ev: Event) => {
      const detail = (ev as CustomEvent<{ stage?: PreviewStage }>).detail;
      startPreview(detail?.stage ?? "countdown10");
    };
    window.addEventListener("ny2027:preview", onCustomPreview);

    return () => {
      mq.removeEventListener("change", onMq);
      window.removeEventListener("ny2027:preview", onCustomPreview);
    };
  }, [startPreview]);

  // Timestamp-based scheduler polling when idle (handles exact arrival at 23:59:00 UTC+8)
  useEffect(() => {
    const syncPhase = () => {
      if (previewRef.current.active) return;

      const elapsed = getElapsedSeconds();
      if (elapsed >= EVENT_END_S) {
        if (!choreoRef.current.completedWritten) {
          choreoRef.current.completedWritten = true;
          markCompletedInStorage();
        }
        setPhase("done");
        return;
      }

      if (elapsed >= COUNTDOWN_START_S && hasCompletedInStorage()) {
        // Real event already completed earlier
        setPhase("done");
        return;
      }

      const next = getPhaseFromElapsed(elapsed);
      setPhase((prev) => (prev === next ? prev : next));
    };

    syncPhase();
    const id = window.setInterval(syncPhase, 250);
    const onVis = () => {
      if (document.visibilityState === "visible") syncPhase();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [getElapsedSeconds]);

  // Keep Ulaanbaatar clock updated while overlay is open
  useEffect(() => {
    if (phase === "idle" || phase === "done") return;
    const tick = () => setUbTime(formatUlaanbaatarClock(Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  // Lock body scroll during fullscreen overlay
  const overlayVisible = phase !== "idle" && phase !== "done";
  useEffect(() => {
    if (!overlayVisible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [overlayVisible]);

  // Single unified Canvas + Choreography Animation Engine
  useEffect(() => {
    if (!overlayVisible) return;

    const skyCanvas = skyCanvasRef.current;
    const fxCanvas = fxCanvasRef.current;
    if (!skyCanvas || !fxCanvas) return;

    const skyCtx = skyCanvas.getContext("2d");
    const fxCtx = fxCanvas.getContext("2d");
    if (!skyCtx || !fxCtx) return;

    const initBackdropEntities = (w: number, h: number, isMobile: boolean) => {
      const starCount = reducedMotion
        ? isMobile
          ? 120
          : 260
        : isMobile
        ? 260
        : 620;
      const starTints = ["#FFFFFF", "#FFF7ED", "#E0E7FF", "#FCE7F3", "#FEF3C7"];
      const stars: Star[] = [];
      for (let i = 0; i < starCount; i++) {
        const bright = Math.random() > 0.92;
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h * (Math.random() > 0.25 ? 0.95 : 0.6),
          size: bright ? Math.random() * 1.9 + 1.1 : Math.random() * 1.2 + 0.35,
          baseAlpha: bright ? Math.random() * 0.4 + 0.6 : Math.random() * 0.55 + 0.18,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 1.8 + 0.6,
          tint: pick(starTints),
        });
      }
      starsRef.current = stars;

      const emberCount = reducedMotion ? 10 : isMobile ? 28 : 55;
      const embers: AmbientEmber[] = [];
      for (let i = 0; i < emberCount; i++) {
        embers.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 14,
          vy: -(Math.random() * 16 + 8),
          size: Math.random() * 2.2 + 0.8,
          alpha: Math.random() * 0.65 + 0.2,
          phase: Math.random() * Math.PI * 2,
          color: pick(["#FFE89E", "#FFD166", "#FFC2E2", "#FFF8E1"]),
        });
      }
      embersRef.current = embers;
    };

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const isMobile = w < 768;
      sizeRef.current = { w, h, dpr, isMobile };

      for (const c of [skyCanvas, fxCanvas]) {
        c.width = Math.floor(w * dpr);
        c.height = Math.floor(h * dpr);
        c.style.width = `${w}px`;
        c.style.height = `${h}px`;
      }
      skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      initBackdropEntities(w, h, isMobile);
    };

    resize();
    window.addEventListener("resize", resize);

    const maxSparks = () => (sizeRef.current.isMobile ? 1150 : 2400);

    const pushSpark = (s: Spark) => {
      if (sparksRef.current.length >= maxSparks()) return;
      sparksRef.current.push(s);
    };

    const spawnFlash = (
      x: number,
      y: number,
      radius: number,
      color: string,
      life = 0.55,
      peakAlpha = 0.55
    ) => {
      flashesRef.current.push({ x, y, radius, color, age: 0, life, peakAlpha });
    };

    const spawnRocket = (opts?: {
      x?: number;
      targetY?: number;
      kind?: ShellKind;
      palette?: string[];
      scale?: number;
      isFinale?: boolean;
    }) => {
      const { w, h, isMobile } = sizeRef.current;
      const isFinale = Boolean(opts?.isFinale);
      const x =
        opts?.x ?? w * (0.08 + Math.random() * 0.84);
      const targetY =
        opts?.targetY ?? h * (0.12 + Math.random() * 0.36);
      const palette = opts?.palette ?? pick(PALETTE_LIST);
      const kind = opts?.kind ?? pick(SHELL_KINDS);
      const scale =
        opts?.scale ?? (isMobile ? 0.8 + Math.random() * 0.35 : 0.9 + Math.random() * 0.55);

      const travelDist = Math.max(120, h - targetY);
      const gravity = isFinale ? 280 : 320;
      const flightTime = isFinale
        ? 0.65
        : Math.sqrt((2 * travelDist) / gravity) * 0.92;
      const vy = -(travelDist / flightTime + 0.5 * gravity * flightTime);
      const vx = isFinale ? (w * 0.5 - x) / flightTime : (Math.random() - 0.5) * 95;

      rocketsRef.current.push({
        x,
        y: h + 10,
        vx,
        vy,
        targetY,
        color: isFinale ? "#FFE89E" : palette[0],
        secondaryColor: palette[1] ?? "#FFFFFF",
        palette,
        kind,
        scale,
        isFinale,
        trail: [],
      });
    };

    const explodeShell = (r: Rocket) => {
      const { isMobile } = sizeRef.current;
      const baseCount = isMobile ? 72 : 128;

      if (r.isFinale) {
        // GRAND FINALE GOLDEN & PINK EXPLOSION
        const count = isMobile ? 480 : 960;
        spawnFlash(r.x, r.y, isMobile ? 360 : 620, "#FFE49E", 1.35, 0.72);
        spawnFlash(r.x, r.y, isMobile ? 260 : 480, "#FF85B8", 1.8, 0.5);

        // Outer massive golden-rose chrysanthemum dome
        const outerCount = Math.floor(count * 0.45);
        for (let i = 0; i < outerCount; i++) {
          const angle = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.08;
          const speed = (Math.random() * 0.55 + 0.78) * (isMobile ? 260 : 430);
          const color = i % 3 === 0 ? "#FFD166" : i % 3 === 1 ? "#FF85B8" : "#FFF3C4";
          pushSpark({
            x: r.x,
            y: r.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed * 0.88,
            color,
            size: Math.random() * 2.8 + 1.4,
            alpha: 1,
            age: 0,
            life: 2.8 + Math.random() * 1.9,
            drag: 0.962,
            gravity: 52,
            twinkle: Math.random() > 0.35,
            isFinale: true,
          });
        }

        // Luminous heart-shaped halo surrounding "Би чамд хайртай ❤️"
        const heartCount = Math.floor(count * 0.25);
        for (let i = 0; i < heartCount; i++) {
          const t = (Math.PI * 2 * i) / heartCount;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(
            13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t)
          );
          const speedScale = (isMobile ? 11.5 : 18.5) * (0.94 + Math.random() * 0.12);
          pushSpark({
            x: r.x,
            y: r.y,
            vx: hx * speedScale,
            vy: hy * speedScale,
            color: i % 2 === 0 ? "#FF66A3" : "#FFE29F",
            size: Math.random() * 3.0 + 1.7,
            alpha: 1,
            age: 0,
            life: 3.6 + Math.random() * 1.6,
            drag: 0.955,
            gravity: 16,
            twinkle: true,
            isFinale: true,
          });
        }

        // Soft swirling stardust ring framing the message
        const swirlCount = Math.floor(count * 0.3);
        for (let i = 0; i < swirlCount; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = (Math.random() * 0.9 + 0.2) * (isMobile ? 210 : 350);
          pushSpark({
            x: r.x,
            y: r.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed * 0.65,
            color: pick(["#FFF8E1", "#FFD166", "#FF99C8", "#FFFFFF"]),
            size: Math.random() * 2.2 + 0.9,
            alpha: 1,
            age: 0,
            life: 4.0 + Math.random() * 2.4,
            drag: 0.968,
            gravity: 28,
            twinkle: true,
            strobe: Math.random() > 0.72,
            isFinale: true,
          });
        }
        return;
      }

      const speedBase = (isMobile ? 160 : 250) * r.scale;
      spawnFlash(r.x, r.y, 130 * r.scale, r.palette[0], 0.42, 0.45);

      switch (r.kind) {
        case "willow": {
          const n = Math.floor(baseCount * 1.05);
          for (let i = 0; i < n; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = (0.35 + Math.random() * 0.72) * speedBase * 0.9;
            pushSpark({
              x: r.x,
              y: r.y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              color: pick(PALETTES.gold),
              size: Math.random() * 2.2 + 1.0,
              alpha: 1,
              age: 0,
              life: 2.3 + Math.random() * 1.4,
              drag: 0.958,
              gravity: 118,
              twinkle: Math.random() > 0.4,
            });
          }
          break;
        }
        case "ring": {
          const n = Math.floor(baseCount * 0.85);
          const tilt = (Math.random() - 0.5) * 0.6;
          for (let i = 0; i < n; i++) {
            const a = (Math.PI * 2 * i) / n;
            const sp = speedBase * (0.95 + Math.random() * 0.08);
            const rx = Math.cos(a) * sp;
            const ry = Math.sin(a) * sp * 0.48;
            pushSpark({
              x: r.x,
              y: r.y,
              vx: rx * Math.cos(tilt) - ry * Math.sin(tilt),
              vy: rx * Math.sin(tilt) + ry * Math.cos(tilt),
              color: r.palette[i % r.palette.length],
              size: Math.random() * 2.1 + 1.4,
              alpha: 1,
              age: 0,
              life: 1.55 + Math.random() * 0.55,
              drag: 0.96,
              gravity: 65,
              twinkle: true,
            });
          }
          // Bright inner core burst
          for (let i = 0; i < 24; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = speedBase * (0.2 + Math.random() * 0.28);
            pushSpark({
              x: r.x,
              y: r.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              color: "#FFFFFF",
              size: Math.random() * 2 + 1,
              alpha: 1,
              age: 0,
              life: 0.9 + Math.random() * 0.4,
              drag: 0.95,
              gravity: 50,
              strobe: true,
            });
          }
          break;
        }
        case "heart": {
          const n = Math.floor(baseCount * 0.95);
          const heartScale = (isMobile ? 8.5 : 13.5) * r.scale;
          for (let i = 0; i < n; i++) {
            const t = (Math.PI * 2 * i) / n;
            const hx = 16 * Math.pow(Math.sin(t), 3);
            const hy = -(
              13 * Math.cos(t) -
              5 * Math.cos(2 * t) -
              2 * Math.cos(3 * t) -
              Math.cos(4 * t)
            );
            const jitter = 0.92 + Math.random() * 0.16;
            pushSpark({
              x: r.x,
              y: r.y,
              vx: hx * heartScale * jitter,
              vy: hy * heartScale * jitter,
              color: i % 3 === 0 ? "#FFE29F" : pick(PALETTES.redPink),
              size: Math.random() * 2.4 + 1.3,
              alpha: 1,
              age: 0,
              life: 1.9 + Math.random() * 0.7,
              drag: 0.956,
              gravity: 34,
              twinkle: true,
            });
          }
          break;
        }
        case "pistil": {
          const outerN = Math.floor(baseCount * 0.95);
          const innerPalette = pick(PALETTE_LIST);
          for (let i = 0; i < outerN; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = speedBase * (0.78 + Math.random() * 0.34);
            pushSpark({
              x: r.x,
              y: r.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              color: pick(r.palette),
              size: Math.random() * 2.3 + 1.2,
              alpha: 1,
              age: 0,
              life: 1.65 + Math.random() * 0.65,
              drag: 0.96,
              gravity: 78,
              twinkle: Math.random() > 0.65,
            });
          }
          const innerN = Math.floor(baseCount * 0.5);
          for (let i = 0; i < innerN; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = speedBase * (0.28 + Math.random() * 0.25);
            pushSpark({
              x: r.x,
              y: r.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              color: pick(innerPalette),
              size: Math.random() * 2.0 + 1.1,
              alpha: 1,
              age: 0,
              life: 1.25 + Math.random() * 0.5,
              drag: 0.95,
              gravity: 65,
              strobe: Math.random() > 0.55,
            });
          }
          break;
        }
        case "crossette": {
          const n = Math.floor(baseCount * 0.35);
          for (let i = 0; i < n; i++) {
            const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.2;
            const sp = speedBase * (0.7 + Math.random() * 0.35);
            pushSpark({
              x: r.x,
              y: r.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              color: pick(r.palette),
              size: 2.8,
              alpha: 1,
              age: 0,
              life: 1.45,
              drag: 0.965,
              gravity: 72,
              splitAt: 0.48 + Math.random() * 0.22,
              didSplit: false,
            });
          }
          break;
        }
        case "palm": {
          const fronds = 10 + Math.floor(Math.random() * 6);
          const perFrond = isMobile ? 7 : 11;
          for (let f = 0; f < fronds; f++) {
            const baseA = (Math.PI * 2 * f) / fronds + (Math.random() - 0.5) * 0.25;
            for (let j = 0; j < perFrond; j++) {
              const frac = 0.3 + (j / perFrond) * 0.85;
              const sp = speedBase * frac * 0.95;
              const a = baseA + (Math.random() - 0.5) * 0.08;
              pushSpark({
                x: r.x,
                y: r.y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                color: j > perFrond * 0.65 ? "#FFF7D6" : "#FFD166",
                size: Math.random() * 2.2 + 1.4,
                alpha: 1,
                age: 0,
                life: 1.9 + Math.random() * 0.8,
                drag: 0.958,
                gravity: 112,
                twinkle: true,
              });
            }
          }
          break;
        }
        case "rainbow": {
          const n = Math.floor(baseCount * 1.15);
          for (let i = 0; i < n; i++) {
            const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.08;
            const ring = i % 2 === 0 ? 1 : 0.68;
            const sp = speedBase * ring * (0.85 + Math.random() * 0.28);
            const col =
              PALETTES.rainbow[Math.floor((a / (Math.PI * 2)) * PALETTES.rainbow.length) % PALETTES.rainbow.length];
            pushSpark({
              x: r.x,
              y: r.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              color: col,
              size: Math.random() * 2.4 + 1.2,
              alpha: 1,
              age: 0,
              life: 1.7 + Math.random() * 0.7,
              drag: 0.96,
              gravity: 75,
              twinkle: Math.random() > 0.5,
            });
          }
          break;
        }
        case "chrysanthemum":
        case "peony":
        default: {
          const n = Math.floor(baseCount * (r.kind === "chrysanthemum" ? 1.15 : 0.95));
          for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2;
            const dist = Math.sqrt(Math.random());
            const sp = speedBase * (0.35 + dist * 0.78);
            pushSpark({
              x: r.x,
              y: r.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              color: pick(r.palette),
              size: Math.random() * 2.3 + 1.1,
              alpha: 1,
              age: 0,
              life: (r.kind === "chrysanthemum" ? 1.85 : 1.45) + Math.random() * 0.65,
              drag: r.kind === "chrysanthemum" ? 0.966 : 0.955,
              gravity: 82,
              strobe: Math.random() > 0.82,
              twinkle: Math.random() > 0.6,
            });
          }
          break;
        }
      }
    };

    const spawnShootingStar = () => {
      const { w, h } = sizeRef.current;
      const fromRight = Math.random() > 0.4;
      const startX = fromRight ? w * (0.45 + Math.random() * 0.55) : w * Math.random() * 0.4;
      const startY = Math.random() * h * 0.28;
      const speed = 520 + Math.random() * 300;
      const angle = fromRight ? Math.PI - (0.35 + Math.random() * 0.25) : 0.35 + Math.random() * 0.25;
      shootingStarsRef.current.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 90 + Math.random() * 90,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.45,
        color: pick(["#FFF8DC", "#FFFFFF", "#FFE4E6", "#E0E7FF"]),
      });
    };

    const renderSky = (timeS: number, dt: number) => {
      const { w, h } = sizeRef.current;
      skyCtx.clearRect(0, 0, w, h);

      // Twinkling stars
      const stars = starsRef.current;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = reducedMotion
          ? 1
          : 0.65 + 0.35 * Math.sin(timeS * s.speed + s.phase);
        const alpha = Math.max(0.08, Math.min(1, s.baseAlpha * tw));
        skyCtx.globalAlpha = alpha;
        skyCtx.fillStyle = s.tint;
        skyCtx.beginPath();
        skyCtx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        skyCtx.fill();

        if (s.size > 1.75) {
          // Subtle four-point sparkle on the brightest stars
          skyCtx.globalAlpha = alpha * 0.45;
          skyCtx.fillRect(s.x - s.size * 2.2, s.y - 0.35, s.size * 4.4, 0.7);
          skyCtx.fillRect(s.x - 0.35, s.y - s.size * 2.2, 0.7, s.size * 4.4);
        }
      }

      // Floating golden embers
      const embers = embersRef.current;
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        if (!reducedMotion) {
          e.x += (e.vx + Math.sin(timeS * 0.8 + e.phase) * 8) * dt;
          e.y += e.vy * dt;
          if (e.y < -20) {
            e.y = h + 16;
            e.x = Math.random() * w;
          }
          if (e.x < -20) e.x = w + 16;
          if (e.x > w + 20) e.x = -16;
        }
        const ea = e.alpha * (0.65 + 0.35 * Math.sin(timeS * 2 + e.phase));
        skyCtx.globalAlpha = ea;
        skyCtx.fillStyle = e.color;
        skyCtx.beginPath();
        skyCtx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        skyCtx.fill();
      }

      // Shooting stars
      if (!reducedMotion) {
        const ss = shootingStarsRef.current;
        for (let i = ss.length - 1; i >= 0; i--) {
          const st = ss[i];
          st.life += dt;
          st.x += st.vx * dt;
          st.y += st.vy * dt;
          const p = st.life / st.maxLife;
          if (p >= 1) {
            ss.splice(i, 1);
            continue;
          }
          const alpha = Math.sin(p * Math.PI) * 0.9;
          const norm = Math.hypot(st.vx, st.vy) || 1;
          const tx = st.x - (st.vx / norm) * st.length;
          const ty = st.y - (st.vy / norm) * st.length;
          const grad = skyCtx.createLinearGradient(st.x, st.y, tx, ty);
          grad.addColorStop(0, st.color);
          grad.addColorStop(1, "rgba(255,255,255,0)");
          skyCtx.globalAlpha = alpha;
          skyCtx.strokeStyle = grad;
          skyCtx.lineWidth = 2;
          skyCtx.beginPath();
          skyCtx.moveTo(st.x, st.y);
          skyCtx.lineTo(tx, ty);
          skyCtx.stroke();
        }
      }

      skyCtx.globalAlpha = 1;
    };

    const renderFx = (dt: number) => {
      const { w, h } = sizeRef.current;

      // Smooth pyrotechnic trail fade over transparent canvas so stars stay crisp beneath!
      fxCtx.globalCompositeOperation = "destination-out";
      fxCtx.fillStyle = reducedMotion ? "rgba(0,0,0,0.35)" : "rgba(0,0,0,0.17)";
      fxCtx.fillRect(0, 0, w, h);

      fxCtx.globalCompositeOperation = "lighter";

      // Atmospheric explosion blooms
      const flashes = flashesRef.current;
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.age += dt;
        const p = f.age / f.life;
        if (p >= 1) {
          flashes.splice(i, 1);
          continue;
        }
        const alpha = (1 - p) * (1 - p) * f.peakAlpha;
        const r = f.radius * (0.55 + p * 0.65);
        const grad = fxCtx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        grad.addColorStop(0, f.color);
        grad.addColorStop(0.35, f.color + "55");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        fxCtx.globalAlpha = alpha;
        fxCtx.fillStyle = grad;
        fxCtx.beginPath();
        fxCtx.arc(f.x, f.y, r, 0, Math.PI * 2);
        fxCtx.fill();
      }

      // Rising rockets
      const rockets = rocketsRef.current;
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        const grav = r.isFinale ? 280 : 320;
        r.vy += grav * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;

        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > (r.isFinale ? 18 : 10)) r.trail.shift();

        // Draw luminous tail ribbon
        if (r.trail.length > 1) {
          fxCtx.strokeStyle = r.isFinale ? "#FFE49E" : r.color;
          fxCtx.lineWidth = r.isFinale ? 4.5 : 2.5;
          fxCtx.globalAlpha = r.isFinale ? 0.9 : 0.72;
          fxCtx.beginPath();
          fxCtx.moveTo(r.trail[0].x, r.trail[0].y);
          for (let j = 1; j < r.trail.length; j++) {
            fxCtx.lineTo(r.trail[j].x, r.trail[j].y);
          }
          fxCtx.stroke();
        }

        // Rocket head spark
        fxCtx.globalAlpha = 1;
        fxCtx.fillStyle = "#FFFFFF";
        fxCtx.beginPath();
        fxCtx.arc(r.x, r.y, r.isFinale ? 4.8 : 2.8, 0, Math.PI * 2);
        fxCtx.fill();

        // Emit ascent glitter
        if (Math.random() > (r.isFinale ? 0.1 : 0.45)) {
          pushSpark({
            x: r.x + (Math.random() - 0.5) * (r.isFinale ? 6 : 3),
            y: r.y + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * (r.isFinale ? 55 : 25),
            vy: Math.random() * 35 + 10,
            color: r.isFinale ? pick(["#FFD166", "#FF85B8", "#FFFFFF"]) : "#FFE89E",
            size: r.isFinale ? 2.2 : 1.3,
            alpha: 0.9,
            age: 0,
            life: r.isFinale ? 0.75 : 0.4,
            drag: 0.94,
            gravity: 60,
          });
        }

        if (r.y <= r.targetY || r.vy >= 0) {
          explodeShell(r);
          rockets.splice(i, 1);
        }
      }

      // Sparks & cascading glitter
      const sparks = sparksRef.current;
      const dragPow = dt * 60;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) {
          sparks.splice(i, 1);
          continue;
        }

        // Crossette mid-air secondary burst
        if (s.splitAt && !s.didSplit && s.age >= s.splitAt) {
          s.didSplit = true;
          for (let k = 0; k < 4; k++) {
            const a = (Math.PI * 2 * k) / 4 + Math.random() * 0.6;
            const sp = 95 + Math.random() * 45;
            pushSpark({
              x: s.x,
              y: s.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              color: k % 2 === 0 ? "#FFFFFF" : s.color,
              size: 1.8,
              alpha: 1,
              age: 0,
              life: 0.8 + Math.random() * 0.35,
              drag: 0.95,
              gravity: 85,
              twinkle: true,
            });
          }
        }

        const dragFactor = Math.pow(s.drag, dragPow);
        s.vx *= dragFactor;
        s.vy = s.vy * dragFactor + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const p = s.age / s.life;
        let alpha = p < 0.7 ? 1 - p * 0.45 : ((1 - p) / 0.3) * 0.55;
        if (s.strobe && Math.sin(s.age * 46 + i) > 0.35) alpha *= 0.2;
        if (s.twinkle) alpha *= 0.7 + 0.3 * Math.sin(s.age * 20 + i * 1.7);
        alpha = Math.max(0, Math.min(1, alpha));

        // Outer soft glow halo (additive bloom without expensive shadowBlur)
        fxCtx.globalAlpha = alpha * 0.32;
        fxCtx.fillStyle = s.color;
        fxCtx.beginPath();
        fxCtx.arc(s.x, s.y, s.size * 2.5, 0, Math.PI * 2);
        fxCtx.fill();

        // Crisp hot particle core
        fxCtx.globalAlpha = alpha;
        fxCtx.fillStyle = p < 0.18 ? "#FFFFFF" : s.color;
        fxCtx.beginPath();
        fxCtx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        fxCtx.fill();
      }

      fxCtx.globalAlpha = 1;
      fxCtx.globalCompositeOperation = "source-over";
    };

    lastFrameRef.current = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;
      const timeS = now / 1000;
      const elapsed = getElapsedSeconds();
      const ch = choreoRef.current;
      const currentPhase = getPhaseFromElapsed(elapsed);

      // Sync React UI state ONLY on meaningful transitions
      if (currentPhase !== ch.lastPhase) {
        ch.lastPhase = currentPhase;
        setPhase(currentPhase);
      }

      if (elapsed >= EVENT_END_S) {
        if (previewRef.current.active) {
          previewRef.current.active = false;
          setPreviewMode(false);
        } else if (!ch.completedWritten) {
          ch.completedWritten = true;
          markCompletedInStorage();
        }
        setShowMessage(false);
        setShowYearTitle(false);
        if (overlayRef.current) overlayRef.current.style.opacity = "0";
        return;
      }

      // Update backdrop opacity directly on DOM ref (zero React re-renders per frame)
      let bgOp = 1;
      if (elapsed < COUNTDOWN_START_S + 0.8) {
        bgOp = Math.min(1, Math.max(0, (elapsed - COUNTDOWN_START_S) / 0.8));
      } else if (elapsed >= MESSAGE_FADE_START_S + 0.8) {
        bgOp = Math.max(
          0,
          Math.min(
            1,
            1 - (elapsed - (MESSAGE_FADE_START_S + 0.8)) / (EVENT_END_S - (MESSAGE_FADE_START_S + 0.8))
          )
        );
      }
      if (overlayRef.current) {
        overlayRef.current.style.opacity = bgOp.toFixed(3);
      }

      // Countdown ticks
      if (currentPhase === "countdown") {
        const n = Math.max(1, Math.min(60, Math.ceil(-elapsed)));
        if (n !== ch.lastCountNum) {
          ch.lastCountNum = n;
          setCountdownNum(n);
          setCountdownBeatKey(n);
        }
        setShowYearTitle((prev) => (prev ? false : prev));
        setShowMessage((prev) => (prev ? false : prev));
      }

      // Midnight flash burst (0.0s -> 1.1s) — imperative opacity update
      if (flashElRef.current) {
        const fOp =
          elapsed >= 0 && elapsed < 1.2 && !reducedMotion
            ? Math.max(0, 1 - elapsed / 1.1) * 0.72
            : 0;
        flashElRef.current.style.opacity = fOp.toFixed(3);
      }

      // "HAPPY NEW YEAR 2027" title visibility (0.0s -> 17.6s)
      const wantYear = elapsed >= 0 && elapsed < 17.6;
      setShowYearTitle((prev) => (prev === wantYear ? prev : wantYear));
      if (yearTitleRef.current) {
        let yOp = 0;
        if (wantYear) {
          if (elapsed < 0.7) yOp = elapsed / 0.7;
          else if (elapsed > 15.8) yOp = Math.max(0, 1 - (elapsed - 15.8) / 1.8);
          else yOp = 1;
        }
        yearTitleRef.current.style.opacity = yOp.toFixed(3);
      }

      // Final romantic message "Би чамд хайртай ❤️" (18.35s -> 26.8s)
      const wantMsg = elapsed >= MESSAGE_IN_S && elapsed < EVENT_END_S;
      setShowMessage((prev) => (prev === wantMsg ? prev : wantMsg));
      if (messageElRef.current) {
        let mOp = 0;
        if (wantMsg) {
          if (elapsed < MESSAGE_IN_S + 1.1) mOp = (elapsed - MESSAGE_IN_S) / 1.1;
          else if (elapsed > MESSAGE_FADE_START_S) {
            mOp = Math.max(0, 1 - (elapsed - MESSAGE_FADE_START_S) / 3.0);
          } else mOp = 1;
        }
        messageElRef.current.style.opacity = mOp.toFixed(3);
      }

      // Shooting star cadence across whole show
      if (!reducedMotion && timeS >= ch.nextShootingStarAt) {
        spawnShootingStar();
        ch.nextShootingStarAt = timeS + 2.4 + Math.random() * 4.5;
      }

      // Fireworks Choreography (skipped for heavy bursts if reduced-motion enabled)
      if (!reducedMotion) {
        const { w, h } = sizeRef.current;

        // If user reloads mid-celebration, give an immediate sky-filling burst
        if (elapsed > 1.2 && elapsed < 16.0 && !ch.didMidJoinBurst && !ch.didOpeningSalvo) {
          ch.didMidJoinBurst = true;
          ch.didOpeningSalvo = true;
          for (let i = 0; i < 4; i++) {
            spawnRocket({
              x: w * (0.15 + i * 0.23),
              targetY: h * (0.16 + Math.random() * 0.22),
              palette: PALETTE_LIST[i % PALETTE_LIST.length],
              scale: 1.15,
            });
          }
        }

        // Opening grand salvo right at 00:00:00
        if (elapsed >= 0 && elapsed < 1.2 && !ch.didOpeningSalvo) {
          ch.didOpeningSalvo = true;
          const positions = [0.12, 0.26, 0.4, 0.5, 0.62, 0.76, 0.88];
          positions.forEach((px, idx) => {
            spawnRocket({
              x: w * px,
              targetY: h * (idx === 3 ? 0.16 : 0.18 + Math.random() * 0.22),
              kind: idx === 3 ? "pistil" : pick(["peony", "chrysanthemum", "willow", "rainbow"]),
              palette: idx === 3 ? PALETTES.gold : pick(PALETTE_LIST),
              scale: idx === 3 ? 1.45 : 1.05 + Math.random() * 0.25,
            });
          });
          ch.nextRocketAt = elapsed + 0.55;
        }

        // Continuous full-sky festival (0.5s -> 16.2s)
        if (elapsed >= 0.4 && elapsed < 16.2 && elapsed >= ch.nextRocketAt) {
          // Escalate density toward grand peak (11s–16s)
          const peakFactor = elapsed > 11 ? 1.35 : elapsed > 6 ? 1.15 : 1;
          const salvoCount = Math.random() > 0.55 ? (peakFactor > 1.2 ? 3 : 2) : 1;
          for (let i = 0; i < salvoCount; i++) {
            const isRareHeart = Math.random() > 0.88;
            spawnRocket({
              kind: isRareHeart ? "heart" : pick(SHELL_KINDS),
              palette: isRareHeart ? PALETTES.roseGold : pick(PALETTE_LIST),
              scale: (0.85 + Math.random() * 0.55) * (peakFactor > 1.2 ? 1.12 : 1),
            });
          }
          ch.nextRocketAt = elapsed + (0.24 + Math.random() * 0.34) / peakFactor;
        }

        // Gentle taper off before grand finale (16.2s -> 17.3s)
        if (elapsed >= 16.2 && elapsed < 17.1 && elapsed >= ch.nextRocketAt) {
          spawnRocket({
            kind: "willow",
            palette: PALETTES.gold,
            scale: 0.95,
          });
          ch.nextRocketAt = elapsed + 0.85;
        }

        // Launch the ONE enormous golden & pink finale rocket at 17.35s
        if (elapsed >= FINALE_LAUNCH_S && !ch.didFinaleLaunch && elapsed < FINALE_BURST_S + 0.5) {
          ch.didFinaleLaunch = true;
          spawnRocket({
            x: w * 0.5,
            targetY: h * 0.44,
            kind: "pistil",
            palette: PALETTES.roseGold,
            scale: 2.0,
            isFinale: true,
          });
        }

        // If user joins right after 18.0s, detonate the finale burst immediately at center
        if (elapsed >= FINALE_BURST_S && elapsed < MESSAGE_FADE_START_S && !ch.didFinaleBurst) {
          if (!ch.didFinaleLaunch || elapsed >= FINALE_BURST_S + 0.35) {
            ch.didFinaleLaunch = true;
            ch.didFinaleBurst = true;
            explodeShell({
              x: w * 0.5,
              y: h * 0.44,
              vx: 0,
              vy: 0,
              targetY: h * 0.44,
              color: "#FFE89E",
              palette: PALETTES.roseGold,
              kind: "pistil",
              scale: 2.0,
              isFinale: true,
              trail: [],
            });
          }
        }

        // Track when the rocket actually detonated
        if (
          ch.didFinaleLaunch &&
          !ch.didFinaleBurst &&
          !rocketsRef.current.some((r) => r.isFinale)
        ) {
          ch.didFinaleBurst = true;
        }

        // Soft drifting golden/rose shimmer dust around the final romantic message
        if (elapsed >= MESSAGE_IN_S && elapsed < MESSAGE_FADE_START_S + 1.5 && Math.random() > 0.35) {
          pushSpark({
            x: w * (0.18 + Math.random() * 0.64),
            y: h * (0.28 + Math.random() * 0.32),
            vx: (Math.random() - 0.5) * 26,
            vy: 14 + Math.random() * 28,
            color: pick(["#FFE89E", "#FFB3D1", "#FFD166", "#FFFFFF"]),
            size: Math.random() * 1.9 + 0.8,
            alpha: 0.9,
            age: 0,
            life: 1.8 + Math.random() * 1.3,
            drag: 0.985,
            gravity: 16,
            twinkle: true,
          });
        }
      }

      renderSky(timeS, dt);
      renderFx(dt);

      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);

    return () => {
      window.removeEventListener("resize", resize);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [overlayVisible, reducedMotion, getElapsedSeconds]);

  const isFinalTen = phase === "countdown" && countdownNum <= 10;

  return (
    <>
      {children}

      {/* Colorful celebration launcher */}
      {!overlayVisible && (
        <button
          type="button"
          onClick={() => startPreview("fireworks")}
          className="fixed bottom-4 right-4 z-[90] flex items-center gap-2 rounded-full border border-white/70 px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_8px_30px_rgba(236,72,153,0.45)] backdrop-blur-md transition hover:scale-105 active:scale-95"
          style={{
            background:
              "linear-gradient(135deg, #ef4444 0%, #f472b6 28%, #a855f7 58%, #3b82f6 78%, #facc15 100%)",
          }}
          title="Өнгө үзэмжтэй салют буудах"
          aria-label="Салют буудах"
        >
          <span>🎆</span>
          <span>Салют буудах</span>
        </button>
      )}

      {/* Fullscreen Cinematic New Year 2027 Experience */}
      {overlayVisible && (
        <div
          ref={overlayRef}
          className="fixed inset-0 z-[120] overflow-hidden select-none"
          style={{
            opacity: 1,
            background:
              "radial-gradient(ellipse 110% 70% at 50% 100%, #1c1238 0%, #0d0b22 45%, #040511 100%)",
          }}
          role="dialog"
          aria-modal="true"
          aria-label="New Year 2027 Celebration"
        >
          {/* Ambient drifting light clouds / nebula */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <div
              className="ny-nebula-1 absolute -top-[18%] left-[5%] h-[58vh] w-[58vw] rounded-full blur-[110px]"
              style={{
                background:
                  "radial-gradient(circle, rgba(168,85,247,0.22) 0%, rgba(244,114,182,0.12) 45%, transparent 72%)",
              }}
            />
            <div
              className="ny-nebula-2 absolute bottom-[-12%] right-[2%] h-[62vh] w-[62vw] rounded-full blur-[120px]"
              style={{
                background:
                  "radial-gradient(circle, rgba(255,180,90,0.17) 0%, rgba(236,72,153,0.14) 46%, transparent 74%)",
              }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-[32vh]"
              style={{
                background:
                  "linear-gradient(180deg, transparent 0%, rgba(28,16,48,0.45) 60%, rgba(12,8,28,0.85) 100%)",
              }}
            />
          </div>

          {/* Layer 1: Crisp twinkling stars, golden embers & shooting stars */}
          <canvas
            ref={skyCanvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {/* Layer 2: Additive particle fireworks engine (transparent trail buffer) */}
          <canvas
            ref={fxCanvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {/* Midnight golden-white cinematic flash */}
          <div
            ref={flashElRef}
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: 0,
              background:
                "radial-gradient(circle at 50% 45%, #ffffff 0%, #ffe8a3 35%, rgba(255,140,190,0.35) 68%, transparent 100%)",
            }}
          />

          {/* Phase 1: Fullscreen Countdown (23:59:00 -> 23:59:59 UTC+8) */}
          <AnimatePresence>
            {phase === "countdown" && (
              <motion.div
                key="ny-countdown"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.15 }}
                transition={{ duration: 0.45 }}
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
              >
                <p className="font-luxury mb-5 text-[11px] font-medium uppercase tracking-[0.42em] text-amber-200/80 sm:text-xs">
                  Шинэ он гарахад · Улаанбаатар {ubTime && `· ${ubTime}`}
                </p>

                <div className="relative flex items-center justify-center">
                  {/* Ambient radial halo behind number */}
                  <div
                    className="ny-halo-breath pointer-events-none absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl sm:h-[480px] sm:w-[480px]"
                    style={{
                      background: isFinalTen
                        ? "radial-gradient(circle, rgba(255,133,184,0.38) 0%, rgba(255,209,102,0.22) 45%, transparent 70%)"
                        : "radial-gradient(circle, rgba(255,209,102,0.24) 0%, rgba(168,85,247,0.18) 48%, transparent 72%)",
                    }}
                  />

                  {/* Expanding shockwave ring on each beat in the final 10 seconds */}
                  {isFinalTen && !reducedMotion && (
                    <span
                      key={`ring-${countdownBeatKey}`}
                      className="ny-pulse-ring pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 rounded-full border border-amber-200/60 sm:h-64 sm:w-64"
                    />
                  )}

                  <AnimatePresence mode="popLayout">
                    <motion.span
                      key={countdownBeatKey}
                      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: isFinalTen ? 1.5 : 1.28, filter: "blur(8px)" }}
                      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
                      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.78, filter: "blur(6px)" }}
                      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                      className="font-display relative block tabular-nums font-semibold leading-none tracking-tight text-transparent bg-clip-text"
                      style={{
                        fontSize: isFinalTen ? "clamp(9rem, 34vw, 22rem)" : "clamp(7rem, 26vw, 17rem)",
                        backgroundImage: isFinalTen
                          ? "linear-gradient(180deg, #FFFFFF 0%, #FFE89E 34%, #FF99C8 72%, #E879F9 100%)"
                          : "linear-gradient(180deg, #FFFDF5 0%, #FFE39A 45%, #F4A8C7 100%)",
                        filter: isFinalTen
                          ? "drop-shadow(0 0 38px rgba(255,209,102,0.55)) drop-shadow(0 0 80px rgba(255,105,180,0.4))"
                          : "drop-shadow(0 0 28px rgba(255,209,102,0.35)) drop-shadow(0 0 55px rgba(192,132,252,0.28))",
                      }}
                    >
                      {countdownNum}
                    </motion.span>
                  </AnimatePresence>
                </div>

                <p className="font-display mt-6 text-xl italic tracking-[0.12em] text-rose-100/75 sm:text-2xl">
                  {isFinalTen ? "Бэлэн үү... ✨" : "2027 он"}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Phase 2: Midnight Celebration Title (00:00:00 -> 00:00:17.5) */}
          {showYearTitle && (
            <div
              ref={yearTitleRef}
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
              style={{ opacity: 0 }}
            >
              <motion.p
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, letterSpacing: "0.22em" }}
                animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, letterSpacing: "0.42em" }}
                transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
                className="font-luxury text-xs font-medium uppercase text-amber-100/95 sm:text-sm md:text-lg"
                style={{
                  textShadow:
                    "0 0 18px rgba(255,209,102,0.65), 0 0 42px rgba(255,105,180,0.4)",
                }}
              >
                HAPPY NEW YEAR
              </motion.p>

              <motion.h1
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.72, filter: "blur(14px)" }
                }
                animate={
                  reducedMotion
                    ? { opacity: 1 }
                    : { opacity: 1, scale: 1, filter: "blur(0px)" }
                }
                transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
                className="font-display ny-shimmer-text mt-1 font-bold leading-none tracking-[0.06em] text-transparent bg-clip-text"
                style={{
                  fontSize: "clamp(5.2rem, 23vw, 15.5rem)",
                  backgroundImage:
                    "linear-gradient(120deg, #FFF7DC 0%, #FFD166 22%, #FFFFFF 44%, #FF99C8 68%, #C084FC 86%, #FFE89E 100%)",
                  filter:
                    "drop-shadow(0 0 28px rgba(255,209,102,0.58)) drop-shadow(0 0 70px rgba(255,105,180,0.4))",
                }}
              >
                2027
              </motion.h1>

              <motion.div
                initial={{ opacity: 0, scaleX: 0 }}
                animate={{ opacity: 0.75, scaleX: 1 }}
                transition={{ delay: 0.5, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                className="mt-3 h-px w-40 bg-gradient-to-r from-transparent via-amber-200 to-transparent sm:w-64"
              />
            </div>
          )}

          {/* Phase 3: Grand Finale Romantic Message — EXACT Mongolian Sentence */}
          {showMessage && (
            <div
              ref={messageElRef}
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
              style={{ opacity: 0 }}
            >
              {/* Luminous rose-gold halo directly behind the romantic message */}
              <div
                className="pointer-events-none absolute left-1/2 top-[46%] h-[280px] w-[92vw] max-w-[780px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[90px]"
                style={{
                  background:
                    "radial-gradient(ellipse, rgba(255,133,184,0.42) 0%, rgba(255,209,102,0.28) 42%, transparent 72%)",
                }}
              />

              <motion.p
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.88, y: 12, filter: "blur(10px)" }
                }
                animate={
                  reducedMotion
                    ? { opacity: 1 }
                    : { opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }
                }
                transition={{ duration: 1.25, ease: [0.16, 1, 0.3, 1] }}
                className="font-display relative -mt-8 font-semibold italic leading-tight tracking-wide text-transparent bg-clip-text"
                style={{
                  fontSize: "clamp(2.35rem, 8.2vw, 6rem)",
                  backgroundImage:
                    "linear-gradient(180deg, #FFFDF7 0%, #FFE4A3 38%, #FF99C8 82%, #FF6B9E 100%)",
                  filter:
                    "drop-shadow(0 0 20px rgba(255,153,200,0.75)) drop-shadow(0 0 50px rgba(255,209,102,0.52))",
                }}
              >
                Би чамд хайртай{" "}
                <span
                  className="not-italic text-rose-400"
                  style={{
                    WebkitTextFillColor: "initial",
                    filter: "drop-shadow(0 0 18px rgba(255,77,125,0.85))",
                  }}
                >
                  ❤️
                </span>
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 0.78, y: 0 }}
                transition={{ delay: 0.75, duration: 1.1 }}
                className="mt-5 h-px w-28 bg-gradient-to-r from-transparent via-rose-200/80 to-transparent sm:w-44"
              />
            </div>
          )}

          {/* Preview-mode minimal control bar (hidden during the real scheduled New Year event) */}
          {previewMode && (
            <div className="fixed bottom-4 left-1/2 z-[130] flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-3 py-1.5 text-[11px] font-semibold text-white/90 shadow-2xl backdrop-blur-md">
              <span className="mr-1 hidden text-amber-300/90 sm:inline">Preview</span>
              <button
                type="button"
                onClick={() => startPreview("countdown60")}
                className="rounded-full px-2.5 py-1 hover:bg-white/15"
              >
                60s
              </button>
              <button
                type="button"
                onClick={() => startPreview("countdown10")}
                className="rounded-full px-2.5 py-1 hover:bg-white/15"
              >
                10s
              </button>
              <button
                type="button"
                onClick={() => startPreview("fireworks")}
                className="rounded-full px-2.5 py-1 hover:bg-white/15"
              >
                2027
              </button>
              <button
                type="button"
                onClick={() => startPreview("finale")}
                className="rounded-full px-2.5 py-1 hover:bg-white/15"
              >
                ❤️
              </button>
              <span className="mx-0.5 h-3.5 w-px bg-white/20" />
              <button
                type="button"
                onClick={stopPreview}
                className="rounded-full bg-white/15 px-2.5 py-1 hover:bg-white/25"
              >
                Хаах
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
