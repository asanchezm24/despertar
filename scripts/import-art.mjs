// Convierte los originales de art/raw/ (PNG 2048×2048 de Gemini) en WebP 256×256
// para el juego y regenera src/data/art.ts con la lista de imágenes disponibles.
//   node scripts/import-art.mjs
import sharp from 'sharp';
import { readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, basename, extname } from 'node:path';

const RAW = 'art/raw';
const OUT = 'public/assets';
const SIZE = 256;

/** Prefijo del archivo → carpeta, margen y si se recorta el fondo transparente. */
const KINDS = {
  enemigos: { margin: 0.04, trim: true },
  objetos: { margin: 0.1, trim: true },
  invocaciones: { margin: 0.04, trim: true },
  cazadores: { margin: 0, trim: false },
};

/** Prefijo del original → categoría: e_goblin.png, i_espada.png, s_lobo.png, h_hunter_01.jpg. */
const PREFIX = { e: 'enemigos', i: 'objetos', s: 'invocaciones', h: 'cazadores' };

const found = { enemigos: [], objetos: [], invocaciones: [], cazadores: [] };

for (const file of readdirSync(RAW).sort()) {
  if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
  const m = /^([eish])_(.+)$/.exec(basename(file, extname(file)));
  const kind = m && PREFIX[m[1]];
  const id = m?.[2];
  if (!kind) {
    console.warn(`sin categoría: ${file}`);
    continue;
  }
  const { margin, trim } = KINDS[kind];
  mkdirSync(join(OUT, kind), { recursive: true });
  let img = sharp(join(RAW, file)).ensureAlpha();
  if (trim) {
    // Recorta el margen transparente y vuelve a centrar en un cuadrado.
    const buf = await img.trim({ threshold: 10 }).png().toBuffer();
    const meta = await sharp(buf).metadata();
    const side = Math.round(Math.max(meta.width, meta.height) / (1 - margin * 2));
    img = sharp(buf).extend({
      top: Math.floor((side - meta.height) / 2),
      bottom: Math.ceil((side - meta.height) / 2),
      left: Math.floor((side - meta.width) / 2),
      right: Math.ceil((side - meta.width) / 2),
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    });
  }
  const out = join(OUT, kind, `${id}.webp`);
  await sharp(await img.png().toBuffer())
    .resize(SIZE, SIZE, { fit: 'cover', kernel: 'lanczos3' })
    .webp({ quality: 86, alphaQuality: 90, effort: 6 })
    .toFile(out);
  found[kind].push(id);
  console.log(`${out}`);
}

const list = (a) => a.map((x) => `'${x}'`).join(', ');
const hunterSlots = () => {
  const nums = found.cazadores.map((x) => Number(/(\d+)$/.exec(x)?.[1] ?? 0)).filter(Boolean);
  const max = Math.max(0, ...nums);
  return Array.from({ length: max }, (_, i) => {
    const id = found.cazadores.find((x) => Number(/(\d+)$/.exec(x)?.[1]) === i + 1);
    return id ? `'${id}'` : 'null';
  }).join(', ');
};
writeFileSync(
  'src/data/art.ts',
  `// Generado por scripts/import-art.mjs: imágenes disponibles en public/assets/.
// Lo que no aparece aquí sigue usando el arte SVG o el emoji.

/** Enemigos por id de enemigo o de arquetipo (ver enemy-art.ts). */
export const ENEMY_IMAGES = new Set<string>([${list(found.enemigos)}]);

/** Objetos por baseId (equipo) o id (consumibles y materiales). */
export const ITEM_IMAGES = new Set<string>([${list(found.objetos)}]);

/** Invocaciones por id (ver data/summons). */
export const SUMMON_IMAGES = new Set<string>([${list(found.invocaciones)}]);

/** Retratos de cazador por posición del selector (hunter_01 → 0); null = sin ilustración. */
export const HUNTER_IMAGES: (string | null)[] = [${hunterSlots()}];

export function artUrl(kind: 'enemigos' | 'objetos' | 'invocaciones' | 'cazadores', id: string): string {
  return \`\${import.meta.env.BASE_URL}assets/\${kind}/\${id}.webp\`;
}
`,
);
console.log('src/data/art.ts actualizado');
