/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        deepSpaceBlue: "#0A0F1F",
        nebulaPurple: "#7A4FFF",
        cyberAqua: "#2DE2E6",
        galaxyPink: "#FF5AF1",
        softWhite: "#E9EDFF",
        cloudFog: "rgba(255,255,255,0.08)",
      },
      fontFamily: {
        space: ["\"Space Grotesk\"", "system-ui", "sans-serif"],
        body: ["Inter", "Sora", "system-ui", "sans-serif"],
        code: ["\"JetBrains Mono\"", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      backgroundImage: {
        "nebula-gradient":
          "radial-gradient(circle_at_top, rgba(122,79,255,0.7) 0, transparent 55%), radial-gradient(circle_at_bottom, rgba(255,90,241,0.7) 0, transparent 55%), linear-gradient(to_bottom, #050814, #0A0F1F)",
        "cosmic-glow": "linear-gradient(135deg, #2DE2E6, #7A4FFF)",
        "aurora-beam": "linear-gradient(120deg, #2DE2E6, #3A82F7)",
      },
      boxShadow: {
        cosmic: "0 0 40px rgba(58,130,247,0.45)",
        bubble: "0 0 30px rgba(255,103,210,0.45)",
        "soft-glass": "0 18px 60px rgba(0,0,0,0.55)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(0, -10px, 0)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(0, -18px, 0)" },
        },
        "glow-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 rgba(41,223,255,0)" },
          "50%": { boxShadow: "0 0 35px rgba(41,223,255,0.55)" },
        },
        "nebula-drift": {
          "0%": { transform: "translate3d(0,0,0) scale(1)" },
          "50%": { transform: "translate3d(-20px,10px,0) scale(1.05)" },
          "100%": { transform: "translate3d(0,0,0) scale(1)" },
        },
        "fog-drift": {
          "0%": { transform: "translate3d(-40px,0,0)" },
          "50%": { transform: "translate3d(40px,10px,0)" },
          "100%": { transform: "translate3d(-40px,0,0)" },
        },
        twinkle: {
          "0%, 100%": { opacity: "0.25" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        float: "float 10s ease-in-out infinite",
        "float-slow": "float-slow 18s ease-in-out infinite",
        "glow-pulse": "glow-pulse 6s ease-in-out infinite",
        "nebula-drift": "nebula-drift 35s ease-in-out infinite alternate",
        "fog-drift": "fog-drift 40s linear infinite",
        twinkle: "twinkle 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
