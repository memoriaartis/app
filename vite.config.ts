import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  cacheDir: 'node_modules/.vite-app',
  base: mode === 'production' ? '/app/' : '/',
  server: { port: 5173, strictPort: true, origin: 'http://localhost:5173', cors: true },
  build: { outDir: 'dist/web/app', emptyOutDir: true, chunkSizeWarningLimit: 900 },
}));
