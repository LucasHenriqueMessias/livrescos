import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        night: "#060B19",
        midnight: "#091124",
        surface: "#0F1B36",
        gold: {
          DEFAULT: "#F5C767",
          deep: "#D4AF37",
          soft: "#FFE3A3",
        },
        cream: "#F8F1D8",
        ink: "#F1F5F9",
        muted: "#94A3B8",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["var(--font-playfair)", "ui-serif", "Georgia", "serif"],
      },
      boxShadow: {
        "gold-glow": "0 0 28px -8px rgba(245, 199, 103, 0.55)",
        card: "0 24px 60px -32px rgba(2, 6, 20, 0.9)",
        "inner-gold": "inset 0 1px 0 0 rgba(248, 241, 216, 0.08)",
      },
      backgroundImage: {
        "gold-gradient":
          "linear-gradient(120deg, #F8F1D8 0%, #F5C767 45%, #D4AF37 100%)",
      },
      letterSpacing: {
        widest: "0.24em",
      },
      animation: {
        float: "float 14s ease-in-out infinite",
        twinkle: "twinkle 7s ease-in-out infinite alternate",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        twinkle: {
          "0%, 100%": { opacity: "0.45" },
          "50%": { opacity: "0.9" },
        },
      },
    },
  },
  plugins: [typography],
};

export default config;
