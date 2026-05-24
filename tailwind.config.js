/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: '#1a1a2e',
          elevated: '#16213e',
          border: '#2a2a4a',
        },
        stage: {
          ingest: '#3b82f6',
          plan: '#8b5cf6',
          build: '#f59e0b',
          commit: '#10b981',
          review: '#eab308',
          fix: '#ef4444',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Cascadia Code', 'monospace'],
      },
    },
  },
  plugins: [],
};
