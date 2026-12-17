import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { cpSync } from 'node:fs';
import { resolve } from 'node:path';

// npm run build: göreli yollarla derler, dist/ klasörü hangi adresin altında açılırsa açılsın çalışır
// (örneğin GitHub Pages'te kullaniciadi.github.io/proje/).
// npm run build:kampus: ders sitesi için /kampus/ taban yoluyla derler.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? process.env.KAMPUS_BASE || './' : '/',
  plugins: [react(), {
    name: 'kampus-dosyalari',
    apply: 'build',
    writeBundle({ dir }) {
      cpSync(resolve('public'), resolve(dir ?? 'dist'), { recursive: true });
    },
  }],
  server: { port: 5173, host: true },
  build: { chunkSizeWarningLimit: 2500, copyPublicDir: false },
}));
