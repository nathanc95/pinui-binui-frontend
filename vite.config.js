import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { inlineFirstPaintCss } from './build/firstPaintCss.js';

export default defineConfig({
  plugins: [vue(), tailwindcss(), inlineFirstPaintCss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: 'localhost', port: 5174, strictPort: true },
  test: { environment: 'happy-dom', include: ['test/**/*.test.js'] },
});
