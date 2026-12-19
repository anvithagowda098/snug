import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // presets.json lives in ../backend/data so the API and the UI share one source of truth
  server: { fs: { allow: ['..'] } },
})
