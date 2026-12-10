import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  mode: 'offline',
  base: './',
  resolve: { tsconfigPaths: true, dedupe: ['react', 'react-dom'] },
  plugins: [tailwind(), react()],
  build: {
    outDir: 'dist-offline',
    assetsInlineLimit: 5_000_000,
    cssCodeSplit: false,
    modulePreload: { polyfill: false },
    rollupOptions: { input: 'offline.html', output: { inlineDynamicImports: true } },
  },
})
