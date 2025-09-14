import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { crx } from '@crxjs/vite-plugin'
import manifest from './manifest.json'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    react(),
    crx({ 
      manifest,
      contentScripts: {
        injectCss: true
      }
    })
  ],
  css: {
    postcss: './postcss.config.js',
  },
  build: {
    target: 'esnext',
    minify: false,
    outDir: 'dist',
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'src/popup/popup.html')
      }
    }
  },
  base: './',
  server: {
    port: 5175,
    strictPort: true,
    hmr: {
      port: 5175
    }
  }
})
