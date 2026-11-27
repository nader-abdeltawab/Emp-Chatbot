/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Cairo', 'Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        background: '#020617', // very dark blue-gray
        surface: '#0f172a',
        surfaceMuted: '#111827',
        border: '#1f2937',
        primary: {
          DEFAULT: '#3b82f6',
          foreground: '#f9fafb',
        },
        success: '#22c55e',
        warning: '#f97316',
        danger: '#ef4444',
      },
      borderRadius: {
        xl: '12px',
      },
      boxShadow: {
        card: '0 10px 25px rgba(15,23,42,0.7)',
      },
    },
  },
  plugins: [],
};
