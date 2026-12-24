// Arte del modo historia: retratos con tres expresiones y fondos de escena.
//   art/raw/retratos/<id>.jpeg  → public/assets/historia/<id>-0..2.webp (fondo blanco fuera)
//   art/raw/fondos/<lámina>.jpeg → public/assets/historia/bg/<id>.webp (láminas de 2 × 2)
// Uso: npm run story-art [-- id id…]. Configuración en art/historia.json.
import sharp from 'sharp';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const cfg = JSON.parse(readFileSync('art/historia.json', 'utf8'));
const OUT = 'public/assets/historia';
mkdirSync(`${OUT}/bg`, { recursive: true });
const only = process.argv.slice(2);
const wants = (id) => !only.length || only.includes(id);
const H = 520; // alto final del retrato

/** Quita el fondo blanco: lo conectado al borde y los huecos cerrados grandes (entre brazo y cuerpo). */
function cutWhite(d, w, h, holeMin) {
  const n = w * h;
  const lo = (i) => Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  const bg = new Uint8Array(n);
  const flood = (seeds, min) => {
    const st = [], out = [];
    for (const s of seeds) if (!bg[s] && lo(s) >= min) { bg[s] = 1; st.push(s); }
    while (st.length) {
      const i = st.pop(); out.push(i);
      const x = i % w, y = (i / w) | 0;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && !bg[j] && lo(j) >= min) { bg[j] = 1; st.push(j); }
    }
    return out;
  };
  const border = [];
  for (let x = 0; x < w; x++) border.push(x);
  for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
  flood(border, 236);
  for (let i = 0; i < n; i++) if (!bg[i] && lo(i) >= 252) {
    const comp = flood([i], 246);
    if (comp.length < holeMin) for (const j of comp) bg[j] = 2; // blanco propio del dibujo
  }
  // Borde: se deshace la mezcla con el blanco para que no quede halo.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (bg[i] === 1) { d[i * 4 + 3] = 0; continue; }
    let near = false;
    for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) {
      const X = x + dx, Y = y + dy;
      if (X >= 0 && Y >= 0 && X < w && Y < h && bg[Y * w + X] === 1) { near = true; break; }
    }
    if (!near) continue;
    const a = Math.min(1, (255 - lo(i)) / 150);
    for (let k = 0; k < 3; k++) d[i * 4 + k] = a > 0.02 ? Math.max(0, Math.round((d[i * 4 + k] - 255 * (1 - a)) / a)) : 0;
    d[i * 4 + 3] = Math.round(a * 255);
  }
}

async function portrait(id, c) {
  const src = `art/raw/retratos/${c.src ?? `${id}.jpeg`}`;
  if (!existsSync(src)) { console.warn(`${id}: falta ${src}`); return; }
  const { data: d, info: { width: w, height: h } } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  cutWhite(d, w, h, c.holeMin ?? 900);
  // Columnas ocupadas → figuras.
  const cnt = new Int32Array(w);
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 40) cnt[i % w]++;
  const n = c.ids?.length ?? 3;
  let spans = [], st = -1;
  for (let x = 0; x <= w; x++) {
    const on = x < w && cnt[x] > 3;
    if (on && st < 0) st = x;
    if (!on && st >= 0) { if (x - st > 60) spans.push([st, x - 1]); st = -1; }
  }
  while (spans.length < n) { // dos figuras que se tocan: se parte por la columna más vacía
    const k = spans.reduce((b, s, i) => (s[1] - s[0] > spans[b][1] - spans[b][0] ? i : b), 0);
    const [a, b] = spans[k]; let cut = a, best = 1e9;
    for (let x = Math.round(a + (b - a) * 0.25); x < a + (b - a) * 0.75; x++) if (cnt[x] < best) { best = cnt[x]; cut = x; }
    spans.splice(k, 1, [a, cut], [cut + 1, b]);
    console.warn(`${id}: figuras pegadas, corte en ${cut}`);
  }
  spans = spans.slice(0, n);
  // Mismo encuadre para las tres: misma escala, mismo suelo.
  let top = h;
  for (let y = 0; y < h && top === h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { top = y; break; }
  const bottom = Math.round(h * (c.bottom ?? 1));
  const wide = Math.max(...spans.map(([a, b]) => b - a + 1));
  for (let k = 0; k < n; k++) {
    const [a, b] = spans[k];
    const pad = Math.floor((wide - (b - a + 1)) / 2);
    const cut = await sharp(d, { raw: { width: w, height: h, channels: 4 } })
      .extract({ left: a, top, width: b - a + 1, height: bottom - top }).extend({ left: pad, right: wide - (b - a + 1) - pad, background: '#0000' }).png().toBuffer();
    const name = c.ids ? `${c.ids[k]}-0` : `${id}-${k}`;
    const out = await sharp(cut).resize({ height: H }).webp({ quality: 84, alphaQuality: 90 }).toFile(`${OUT}/${name}.webp`);
    console.log(`${name}: ${out.width}×${out.height} · ${Math.round(out.size / 1024)} KB`);
  }
}

async function scenes(id, c) {
  const src = `art/raw/fondos/${id}.jpeg`;
  if (!existsSync(src)) { console.warn(`${id}: falta ${src}`); return; }
  const m = await sharp(src).metadata();
  const g = c.gap ?? 8;
  const cw = m.width >> 1, ch = m.height >> 1;
  for (let k = 0; k < c.ids.length; k++) {
    if (!c.ids[k]) continue;
    // El marco blanco que deja Gemini varía: se recorta todo lo blanco del borde y un poco más.
    const cell = await sharp(src).extract({ left: (k % 2) * cw, top: (k >> 1) * ch, width: cw, height: ch }).png().toBuffer();
    const { data, info } = await sharp(cell).trim({ background: '#fff', threshold: 40 }).png().toBuffer({ resolveWithObject: true });
    const out = await sharp(data).extract({ left: g, top: g, width: info.width - 2 * g, height: info.height - 2 * g })
      .resize({ width: 960 }).webp({ quality: 78 }).toFile(`${OUT}/bg/${c.ids[k]}.webp`);
    console.log(`${c.ids[k]}: ${out.width}×${out.height} · ${Math.round(out.size / 1024)} KB`);
  }
}

for (const [id, c] of Object.entries(cfg.retratos)) if (wants(id)) await portrait(id, c);
for (const [id, c] of Object.entries(cfg.fondos)) if (wants(id)) await scenes(id, c);

// Icono cuadrado del protagonista para la cuadrícula de retratos.
if (wants('adri') && existsSync(`${OUT}/adri-0.webp`)) {
  const { width } = await sharp(`${OUT}/adri-0.webp`).metadata();
  const side = 190, bg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><defs><radialGradient id="g" cy="0.35"><stop offset="0" stop-color="#3a3f86"/><stop offset="1" stop-color="#0b1026"/></radialGradient></defs><rect width="256" height="256" fill="url(#g)"/></svg>');
  const head = await sharp(`${OUT}/adri-0.webp`).extract({ left: Math.min(width - side, Math.round(width * 0.24)), top: 0, width: side, height: side - 8 }).resize({ width: 248 }).png().toBuffer();
  await sharp(bg).composite([{ input: head, gravity: 'south' }]).webp({ quality: 86 }).toFile('public/assets/cazadores/adri.webp');
}

// Lista para el juego (lo que no esté sale con el sprite o el fondo dibujado por código).
const faces = {}, bgs = [];
for (const [id, c] of Object.entries(cfg.retratos)) for (const [name, n] of c.ids ? c.ids.map((x) => [x, 1]) : [[id, 3]]) if (existsSync(`${OUT}/${name}-0.webp`)) faces[name] = n;
for (const c of Object.values(cfg.fondos)) for (const b of c.ids) if (b && existsSync(`${OUT}/bg/${b}.webp`)) bgs.push(b);
writeFileSync('src/data/story-art.json', JSON.stringify({ faces, bgs }, null, 2) + '\n');
