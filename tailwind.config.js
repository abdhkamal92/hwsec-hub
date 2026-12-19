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
        // one colour per security property, as in the book's visual grammar
        conf: '#3b82f6', integ: '#22c55e', avail: '#f59e0b', auth: '#a855f7', nonrep: '#ec4899', priv: '#14b8a6', fresh: '#eab308',
        attack: '#ef4444', secret: '#fbbf24', flow: '#60a5fa',
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(124,140,255,.25), 0 8px 40px -8px rgba(99,102,241,.45)',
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
