"use client";

let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(value: boolean) {
  enabled = value;
}

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType = "sine",
  volume = 0.12
) {
  const audio = getCtx();
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, audio.currentTime + start);
  gain.gain.linearRampToValueAtTime(volume, audio.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + start + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start(audio.currentTime + start);
  osc.stop(audio.currentTime + start + duration + 0.05);
}

export const sounds = {
  click() {
    if (!enabled) return;
    tone(660, 0, 0.08, "triangle", 0.06);
  },
  hug() {
    if (!enabled) return;
    tone(392, 0, 0.25, "sine", 0.12);
    tone(523, 0.12, 0.3, "sine", 0.12);
    tone(659, 0.24, 0.4, "sine", 0.1);
  },
  kiss() {
    if (!enabled) return;
    tone(880, 0, 0.12, "triangle", 0.1);
    tone(1174, 0.08, 0.15, "triangle", 0.09);
  },
  love() {
    if (!enabled) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35, "sine", 0.1));
  },
  goodnight() {
    if (!enabled) return;
    [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.15, 0.4, "sine", 0.09));
  },
  win() {
    if (!enabled) return;
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.3, "triangle", 0.09));
  },
  pop() {
    if (!enabled) return;
    tone(440, 0, 0.07, "square", 0.05);
  },
  flip() {
    if (!enabled) return;
    tone(520, 0, 0.06, "triangle", 0.07);
  },
  ring() {
    if (!enabled) return;
    for (let i = 0; i < 3; i++) {
      tone(1047, i * 0.35, 0.25, "sine", 0.1);
      tone(1319, i * 0.35 + 0.12, 0.3, "sine", 0.08);
    }
  },
};
