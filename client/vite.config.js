import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    cssCodeSplit: true,
    reportCompressedSize: false,
    target: ['es2020', 'safari14'],
    rollupOptions: {
      output: {
        // The "ls-" prefix gives every file a fresh address, past any wrong copies browsers kept
        entryFileNames: 'assets/ls-[name]-[hash].js',
        chunkFileNames: 'assets/ls-[name]-[hash].js',
        assetFileNames: 'assets/ls-[name]-[hash][extname]',
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-dom/client'],
          'router-vendor': ['react-router-dom'],
          'motion-vendor': ['framer-motion'],
        }
      }
    }
  }
})
