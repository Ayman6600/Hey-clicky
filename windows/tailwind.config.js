/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        clicky: {
          blue: "#3B82F6",
          blueGlow: "rgba(59, 130, 246, 0.4)",
          panelDark: "rgba(18, 18, 22, 0.92)",
          panelBorder: "rgba(255, 255, 255, 0.1)",
          cardBg: "rgba(30, 30, 38, 0.8)",
          textPrimary: "#F3F4F6",
          textSecondary: "#9CA3AF",
          accentPurple: "#8B5CF6",
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'glow-blue': '0 0 25px rgba(59, 130, 246, 0.5)',
        'panel-dark': '0 20px 50px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.08)',
      }
    },
  },
  plugins: [],
}
