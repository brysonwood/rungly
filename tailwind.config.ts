import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: "#070A11",
        surface: "#0B1019",
        panel: "#0E141F",
        elevated: "#131B28",
        line: "#1B2433",
        lineStrong: "#2A3648",
        ink: "#EAF0F8",
        muted: "#8D9AAF",
        faint: "#5D6B80",
        accent: {
          DEFAULT: "#10B981",
          bright: "#34D399",
          dim: "#0B7A5B",
          soft: "#0B2B24",
        },
        cyan: "#22D3EE",
        amber: "#F5B544",
        rose: "#FB7185",
        violet: "#A78BFA",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(16,185,129,.16), 0 18px 60px -24px rgba(16,185,129,.35)",
        card: "0 1px 0 0 rgba(255,255,255,.03) inset, 0 24px 60px -36px rgba(0,0,0,.9)",
        lift: "0 20px 50px -24px rgba(0,0,0,.85)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: ".45" },
        },
        "flow": {
          "0%": { strokeDashoffset: "24" },
          "100%": { strokeDashoffset: "0" },
        },
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: ".15" },
        },
        confetti: {
          "0%": { transform: "translateY(0) rotate(0deg)", opacity: "1" },
          "100%": { transform: "translateY(180px) rotate(540deg)", opacity: "0" },
        },
        "scan-sweep": {
          "0%": { transform: "translateX(-120%)" },
          "100%": { transform: "translateX(220%)" },
        },
        "spin-slow": {
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "fade-up": "fade-up .55s cubic-bezier(.2,.7,.2,1) both",
        "fade-in": "fade-in .4s ease both",
        "pulse-soft": "pulse-soft 2.4s ease-in-out infinite",
        flow: "flow 1s linear infinite",
        shimmer: "shimmer 1.6s ease-in-out infinite",
        float: "float 5s ease-in-out infinite",
        marquee: "marquee 38s linear infinite",
        blink: "blink 1.1s steps(2, start) infinite",
        confetti: "confetti 1.4s ease-out forwards",
        "scan-sweep": "scan-sweep 2.8s ease-in-out infinite",
        "spin-slow": "spin-slow 4s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
