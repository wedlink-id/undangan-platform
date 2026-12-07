import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * Konfigurasi khusus skrip tema (`pnpm themes:check`).
 * Dipisah dari `vitest.config.ts` supaya pemeriksaan aset (butuh fs & public/)
 * tidak ikut berjalan di setiap `pnpm test`.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['scripts/**/*.check.test.ts'],
    reporters: ['verbose'],
  },
});
