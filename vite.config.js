import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative paths, so the same build works at https://salongames.co.il/ and at sivanmahler-lab.github.io/salon-games/
  base: './',
})