import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'));

// En GitHub Pages el juego vive en /<repo>/: el workflow pasa BASE_PATH.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Despertar',
        short_name: 'Despertar',
        description: 'Roguelike de cazadores, portales y despertares.',
        lang: 'es',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#04060d',
        theme_color: '#04060d',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        // Retratos de la serie: se cachean al verlos por primera vez (no se precachean).
        globIgnores: ['**/assets/personajes/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/assets/personajes/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'retratos',
              expiration: { maxEntries: 200 },
            },
          },
        ],
      },
    }),
  ],
});
