import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' يضمن عمل اللعبة ولوحة التحكم بدون شاشة بيضاء على كل من GitHub Pages و Vercel معاً
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false
  },
  server: {
    port: 5173
  }
});
