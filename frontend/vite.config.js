import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The backend runs on :8000. Vite proxies /api there so the browser
// talks to a single origin (avoids CORS during development).
export default defineConfig({
  plugins: [react()],
  // Served at site root in dev; under a subpath in production (e.g. /english-prep/).
  base: process.env.APP_BASE || '/',
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
})
