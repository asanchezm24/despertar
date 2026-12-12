import { defineConfig } from 'vitest/config';

// Simulación de equilibrado: `npm run balance` (N=80 npm run balance para más runs).
export default defineConfig({ test: { include: ['scripts/balance.test.ts'] } });
