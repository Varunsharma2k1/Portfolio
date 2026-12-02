import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // three.js is lazy-loaded in its own chunk; it is expected to be large.
    chunkSizeWarningLimit: 1100,
  },
})
