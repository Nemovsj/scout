import type { Config } from "tailwindcss";

/**
 * DESIGN TOKENS
 * Change the accent once, here, and it updates cards, glows, icons, and CTAs.
 * The reference direction is monochrome, so the single accent is white.
 */
const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#050505",
          raised: "#0A0A0A",
        },
        accent: {
          DEFAULT: "#FFFFFF",
        },
        paper: "#FFFFFF",
        /*
         * PRODUCT TOKENS
         * The signed-in network reads from CSS variables scoped to .pn so the
         * theme can flip without touching marketing. Accent lives in one place.
         */
        canvas: "var(--pn-bg)",
        panel: "var(--pn-panel)",
        tile: "var(--pn-surface)",
        fg: "var(--pn-fg)",
        muted: "var(--pn-muted)",
        line: "var(--pn-line)",
        "line-strong": "var(--pn-line-strong)",
        lime: {
          DEFAULT: "var(--pn-accent)",
          ink: "var(--pn-accent-ink)",
          strong: "var(--pn-accent-strong)",
        },
      },
      /*
       * TYPOGRAPHY
       * Display: Apoc Revelations. UI, body, and labels: Helvetica.
       * Instrument Serif is a visual fallback until the licensed Apoc
       * Revelations webfont is supplied. Arial stands in for Helvetica off
       * macOS.
       */
      fontFamily: {
        serif: [
          '"Apoc Revelations"',
          "var(--font-serif-fallback)",
          "Georgia",
          "serif",
        ],
        sans: ["Helvetica", '"Helvetica Neue"', "Arial", "sans-serif"],
        mono: ["Helvetica", '"Helvetica Neue"', "Arial", "sans-serif"],
        ui: ["var(--font-geist-sans)", "Inter", "system-ui", "sans-serif"],
        data: [
          "var(--font-geist-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      borderRadius: {
        card: "20px",
        panel: "16px",
        product: "16px",
        tile: "12px",
        control: "10px",
        pill: "999px",
      },
      maxWidth: {
        shell: "1320px",
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(14px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "caret-blink": {
          "0%, 45%": { opacity: "1" },
          "50%, 100%": { opacity: "0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both",
        "caret-blink": "caret-blink 1s steps(1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
