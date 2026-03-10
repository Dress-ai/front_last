import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Корень — всегда папка с этим vite.config (web-main)
export default defineConfig({
  root: __dirname,
  plugins: [react()],
})
