// Быстрые тесты без браузера. unit: логика и данные в Node. components: отдельные части экрана в jsdom.
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Часовой пояс не UTC, иначе ошибки с датами около полуночи не видны.
process.env.TZ = 'Europe/Kyiv';

export default defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  define: { __APP_VERSION__: '"0.0.0"', __BUILD_DATE__: '"01.01.2026"' },
  test: {
    restoreMocks: true,
    unstubGlobals: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['tests/unit/**/*.test.ts'],
          setupFiles: ['tests/unit/setup.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'components',
          environment: 'jsdom',
          include: ['tests/components/**/*.test.{ts,tsx}'],
          setupFiles: ['tests/components/setup.ts'],
        },
      },
    ],
    coverage: { include: ['src/**'], reporter: ['text', 'html'], reportsDirectory: '.out/coverage' },
  },
});
