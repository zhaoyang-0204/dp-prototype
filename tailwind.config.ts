import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{vue,ts}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#eef6ff",
          600: "#2563eb",
          700: "#1d4ed8"
        }
      },
      fontFamily: {
        serif: ['"Songti SC"', '"Noto Serif SC"', "ui-serif", "Georgia", "serif"]
      }
    }
  },
  plugins: []
} satisfies Config;
