import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { apiPlugin } from './server/apiPlugin.js'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react(), apiPlugin()],
  server: {
    port: 3006,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        dev: resolve(__dirname, 'dev.html'),
      },
    },
  },
})
