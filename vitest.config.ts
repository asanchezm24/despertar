import { defineConfig } from 'vitest/config';

export default defineConfig({
  // El módulo del service worker solo existe con el plugin PWA del build.
  resolve: { alias: { 'virtual:pwa-register': new URL('./test/pwa-stub.ts', import.meta.url).pathname } },
  define: { __APP_VERSION__: JSON.stringify('test') },
  test: {
    // Los tests normales. La simulación de equilibrado larga: `npm run balance`.
    include: ['test/**/*.test.ts'],
  },
});
