/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'ui-monospace', 'monospace'],
      },
      colors: {
        ink: Object.fromEntries([950, 900, 850, 800, 700, 600, 500, 400, 300, 200, 100].map((k) => [k, `rgb(var(--ink-${k}) / <alpha-value>)`])),
        white: 'rgb(var(--fg) / <alpha-value>)',
        // brand: apricot, with coral and honey beside it. Remapping these scales re-themes every accent in the
        // app without touching the components. Apricot is light, so text on it is `onaccent`, never white.
        onaccent: '#2d190d',
        indigo: { 50: '#fff8f0', 100: '#ffeedb', 200: '#ffdcb8', 300: '#ffc78f', 400: '#ffb066', 500: '#f79a4b', 600: '#cf7430', 700: '#a35722', 800: '#77401c', 900: '#4f2b15', 950: '#2d190d' },
        violet: { 50: '#fff5f1', 100: '#ffe6dc', 200: '#ffcbb8', 300: '#ffab90', 400: '#fb8d6c', 500: '#ec7252', 600: '#c7563a', 700: '#9c422d', 800: '#723124', 900: '#4b211a', 950: '#2b130f' },
        fuchsia: { 50: '#fff5f1', 100: '#ffe6dc', 200: '#ffcbb8', 300: '#ffab90', 400: '#fb8d6c', 500: '#ec7252', 600: '#c7563a', 700: '#9c422d', 800: '#723124', 900: '#4b211a', 950: '#2b130f' },
        teal: { 50: '#fffaeb', 100: '#fff1c9', 200: '#fde49a', 300: '#f7d271', 400: '#e9bb4c', 500: '#cb9c34', 600: '#a07a2a', 700: '#785b23', 800: '#56421d', 900: '#392c15', 950: '#20190c' },
        // one colour per security property, as in the book's visual grammar
        conf: '#3b82f6', integ: '#22c55e', avail: '#f59e0b', auth: '#a855f7', nonrep: '#ec4899', priv: '#14b8a6', fresh: '#eab308',
        attack: '#ef4444', secret: '#fbbf24', flow: '#60a5fa',
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(255,199,143,.25), 0 8px 40px -8px rgba(247,154,75,.40)',
      },
      keyframes: {
        dash: { to: { strokeDashoffset: '-20' } },
        pulseGlow: { '0%,100%': { opacity: '.55' }, '50%': { opacity: '1' } },
      },
      animation: { dash: 'dash 1s linear infinite', pulseGlow: 'pulseGlow 2.4s ease-in-out infinite' },
    },
  },
  plugins: [],
}
