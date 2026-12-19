import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' so the same build runs on Vercel/Cloudflare Pages, GitHub Pages and inside the Capacitor Android WebView.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1500, sourcemap: false },
})
