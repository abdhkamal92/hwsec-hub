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
        // brand: the icon's light-brown -> dark-brown -> black ramp. Remapping these scales
        // re-themes every accent in the app without touching the components.
        indigo: { 50: '#fdf6ec', 100: '#f9e8cf', 200: '#f1cf9f', 300: '#e6b273', 400: '#d6954d', 500: '#b97a37', 600: '#9a612a', 700: '#7a4b22', 800: '#5c391c', 900: '#3f2814', 950: '#26180c' },
        violet: { 50: '#fcf3ee', 100: '#f7e1d4', 200: '#efc2a8', 300: '#e9a27c', 400: '#dc8458', 500: '#c4683c', 600: '#a2522e', 700: '#7f3f25', 800: '#5e2f1d', 900: '#402015', 950: '#26120b' },
        fuchsia: { 50: '#fcf3ee', 100: '#f7e1d4', 200: '#efc2a8', 300: '#e9a27c', 400: '#dc8458', 500: '#c4683c', 600: '#a2522e', 700: '#7f3f25', 800: '#5e2f1d', 900: '#402015', 950: '#26120b' },
        teal: { 50: '#faf7ec', 100: '#f2ebcf', 200: '#e6d8a3', 300: '#d8c37a', 400: '#c6aa55', 500: '#a88d3d', 600: '#86702f', 700: '#665526', 800: '#4a3e1e', 900: '#312915', 950: '#1c170b' },
        // one colour per security property, as in the book's visual grammar
        conf: '#3b82f6', integ: '#22c55e', avail: '#f59e0b', auth: '#a855f7', nonrep: '#ec4899', priv: '#14b8a6', fresh: '#eab308',
        attack: '#ef4444', secret: '#fbbf24', flow: '#60a5fa',
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(230,178,115,.25), 0 8px 40px -8px rgba(185,122,55,.45)',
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
