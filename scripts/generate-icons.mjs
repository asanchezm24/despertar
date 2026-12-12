// Genera los PNG de la PWA a partir de public/icon.svg.
// Uso: npm run icons
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';

const svg = await readFile(new URL('../public/icon.svg', import.meta.url));
const out = (name) => new URL(`../public/${name}`, import.meta.url).pathname;
const BG = '#04060d';

await sharp(svg).resize(192, 192).png().toFile(out('pwa-192.png'));
await sharp(svg).resize(512, 512).png().toFile(out('pwa-512.png'));
// iOS no usa transparencia en el icono: fondo sólido.
await sharp(svg).resize(180, 180).flatten({ background: BG }).png().toFile(out('apple-touch-icon.png'));
// Maskable: el contenido dentro de la zona segura (80 %).
const inner = await sharp(svg).resize(410, 410).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: BG } })
  .composite([{ input: inner, gravity: 'center' }])
  .png()
  .toFile(out('pwa-maskable-512.png'));

console.log('Iconos generados.');
