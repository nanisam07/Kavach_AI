/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        display: ["Manrope", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        kavach: {
          bg: "#F7F8FC",
          card: "#FFFFFF",
          ink: "#172033",
          muted: "#667085",
          border: "#E8EAF0",
          indigo: "#635BFF",
          blue: "#3B82F6",
          lavender: "#F1EEFF",
          softBlue: "#EAF2FF",
        },
      },
    },
  },
  plugins: [],
};
