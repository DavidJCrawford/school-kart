import { defineConfig } from 'vite';

export default defineConfig({
  base: '/school-kart/',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  server: { host: true },
});
