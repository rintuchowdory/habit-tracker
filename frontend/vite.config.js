import { defineConfig } from 'vite';
export default defineConfig({
  base: '/',
  server: { port: 3000, proxy: {
    '/habits':   'http://localhost:8000',
    '/checkins': 'http://localhost:8000',
  }},
  build: { outDir: 'dist' },
});
