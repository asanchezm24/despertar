import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Los tests normales. La simulación de equilibrado larga: `npm run balance`.
    include: ['test/**/*.test.ts'],
  },
});
