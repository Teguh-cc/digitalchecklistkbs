/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        base: "#EFF2F6",
        kbs: {
          orange: "#F37C2E",
          deep: "#D24610",
        },
        ink: "#1E293B",
        muted: "#64748B",
        success: "#10B981",
        danger: "#E11D48",
        shadow: {
          light: "#FFFFFF",
          dark: "#D1D9E6",
        },
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
