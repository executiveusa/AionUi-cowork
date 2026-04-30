import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import UnoCSS from 'unocss/vite'

export default defineConfig({
  plugins: [
    react(),
    UnoCSS(),
  ],
  server: {
    port: 3000,
    strictPort: false,
    open: false,
    hmr: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@common': path.resolve(__dirname, './src/common'),
      '@renderer': path.resolve(__dirname, './src/renderer'),
      '@process': path.resolve(__dirname, './src/process'),
      '@worker': path.resolve(__dirname, './src/worker'),
      '@office-ai/platform': path.resolve(__dirname, './src/web/platform-mock.ts'),
    },
  },
  build: {
    outDir: 'dist-web',
    sourcemap: true,
  },
  define: {
    'process.env.ELECTRON_FORGE_DEV': JSON.stringify(process.env.NODE_ENV !== 'production'),
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom'],
  },
})
