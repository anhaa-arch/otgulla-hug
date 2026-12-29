import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        lavender: {
          DEFAULT: "#B9A5E8",
          light: "#E9DFFD",
          deep: "#9A84D8",
        },
        blush: {
          DEFAULT: "#F4C9DD",
          light: "#FDEBF3",
          deep: "#E5A9C6",
        },
        cream: "#FFF9FD",
        night: {
          DEFAULT: "#292747",
          deep: "#1D1830",
          soft: "#3A3263",
        },
      },
      fontFamily: {
        sans: ["var(--font-quicksand)", "var(--font-nunito)", "system-ui", "sans-serif"],
        hand: ["var(--font-caveat)", "cursive"],
      },
      boxShadow: {
        soft: "0 10px 40px -12px rgba(41, 39, 71, 0.18)",
        glow: "0 0 30px rgba(185, 165, 232, 0.55)",
        heart: "0 8px 30px -8px rgba(244, 201, 221, 0.9)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px) rotate(0deg)" },
          "50%": { transform: "translateY(-16px) rotate(4deg)" },
        },
        twinkle: {
          "0%, 100%": { opacity: "0.2", transform: "scale(0.8)" },
          "50%": { opacity: "1", transform: "scale(1.15)" },
        },
        drift: {
          "0%": { transform: "translateY(0) translateX(0)", opacity: "0" },
          "10%": { opacity: "0.8" },
          "90%": { opacity: "0.6" },
          "100%": { transform: "translateY(-110vh) translateX(30px)", opacity: "0" },
        },
        heartbeat: {
          "0%, 100%": { transform: "scale(1)" },
          "14%": { transform: "scale(1.18)" },
          "28%": { transform: "scale(1)" },
          "42%": { transform: "scale(1.12)" },
          "70%": { transform: "scale(1)" },
        },
        wiggle: {
          "0%, 100%": { transform: "rotate(-4deg)" },
          "50%": { transform: "rotate(4deg)" },
        },
        envelopeOpen: {
          "0%": { transform: "perspective(800px) rotateX(0deg)", opacity: "1" },
          "100%": { transform: "perspective(800px) rotateX(-160deg)", opacity: "0" },
        },
        snowFall: {
          "0%": { transform: "translateY(-10vh) translateX(0) rotate(0deg)" },
          "100%": { transform: "translateY(110vh) translateX(60px) rotate(360deg)" },
        },
        sparkle: {
          "0%, 100%": { transform: "scale(0.6) rotate(0deg)", opacity: "0.4" },
          "50%": { transform: "scale(1.1) rotate(20deg)", opacity: "1" },
        },
      },
      animation: {
        float: "float 4s ease-in-out infinite",
        twinkle: "twinkle 3s ease-in-out infinite",
        drift: "drift 12s linear infinite",
        heartbeat: "heartbeat 1.6s ease-in-out infinite",
        wiggle: "wiggle 1s ease-in-out infinite",
        envelopeOpen: "envelopeOpen 0.9s ease-in forwards",
        snowFall: "snowFall linear infinite",
        sparkle: "sparkle 2.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
