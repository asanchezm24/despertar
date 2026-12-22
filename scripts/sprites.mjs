// Genera los sprites de combate a partir de las ilustraciones de art/raw/combate.
// Salida: public/assets/sprites/combate/<id>.png (+ <id>.mask.png para teñir) y
// src/data/combat-sprites.json con tamaño, anclaje de los pies y orientación.
import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { pixelize } from './pixelize.mjs';

const cfg = JSON.parse(readFileSync('art/combate.json', 'utf8'));
const OUT = 'public/assets/sprites/combate';
mkdirSync(OUT, { recursive: true });
// Solo algunos: `npm run sprites -- arana jefe_arana` (los derivados necesitan también su origen).
const only = process.argv.slice(2);
const prev = only.length ? JSON.parse(readFileSync('src/data/combat-sprites.json', 'utf8')) : {};
const manifest = {};
const built = {};

const hsv = (r, g, b) => {
  const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, d = mx - mn;
  let h = 0;
  if (d) h = mx === r / 255 ? ((g - b) / 255 / d) % 6 : mx === g / 255 ? (b - r) / 255 / d + 2 : (r - g) / 255 / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx];
};

/** Máscara de materiales del cazador: 1 piel, 2 pelo, 3 chaqueta, 4 pantalón, 5 ojos. */
function hunterMask(w, h, rgba) {
  const m = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (!rgba[i + 3]) continue;
    const [hu, s, v] = hsv(rgba[i], rgba[i + 1], rgba[i + 2]);
    const fy = y / h;
    let mat = 0;
    if (hu >= 8 && hu <= 48 && s > 0.22 && v > 0.38) mat = 1;
    else if (hu >= 195 && hu <= 255 && s > 0.28 && v > 0.12) mat = fy < 0.2 ? 5 : 3;
    else if (fy < 0.21 && v > 0.07 && v < 0.62 && s < 0.45) mat = 2;
    else if (fy > 0.47 && fy < 0.86 && v > 0.1 && v < 0.75 && s < 0.32) mat = 4;
    m[i] = mat * 40; m[i + 3] = 255;
  }
  return m;
}

/** Versión sombra: luminancia → rampa violeta oscura con brillos fríos. */
/** Recoloreado por tono: { hue: grados, sat: ×, light: × } (variantes del mismo bicho). */
function hueRecipe(w, h, rgba, o) {
  const out = Buffer.from(rgba);
  for (let i = 0; i < w * h * 4; i += 4) {
    if (!out[i + 3]) continue;
    let r = out[i] / 255, g = out[i + 1] / 255, b = out[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    let H = 0, L = (mx + mn) / 2, S = 0;
    if (mx !== mn) {
      const d = mx - mn;
      S = L > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      H = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      H *= 60;
    }
    H = (H + (o.hue ?? 0) + 360) % 360;
    S = Math.min(1, Math.max(S, o.minSat ?? 0) * (o.sat ?? 1));
    L = Math.min(1, L * (o.light ?? 1));
    const q = L < 0.5 ? L * (1 + S) : L + S - L * S, p = 2 * L - q;
    const f = (t) => { t = (t + 360) % 360 / 360; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    out[i] = Math.round(f(H + 120) * 255); out[i + 1] = Math.round(f(H) * 255); out[i + 2] = Math.round(f(H - 120) * 255);
  }
  return out;
}

function shadowRecipe(w, h, rgba) {
  const out = Buffer.from(rgba);
  const ramp = [[10, 8, 20], [22, 16, 40], [38, 28, 70], [62, 44, 118], [104, 76, 190], [190, 160, 255]];
  for (let i = 0; i < out.length; i += 4) {
    if (!out[i + 3]) continue;
    const [hu, s, v] = hsv(out[i], out[i + 1], out[i + 2]);
    // El visor (blanco azulado) brilla como los ojos de las sombras.
    const glow = s < 0.25 && v > 0.7;
    const L = (0.3 * out[i] + 0.59 * out[i + 1] + 0.11 * out[i + 2]) / 255;
    const k = glow ? 5 : Math.min(4, Math.floor(Math.pow(L, 0.8) * 6.2));
    [out[i], out[i + 1], out[i + 2]] = ramp[k];
    void hu;
  }
  return out;
}

/** Quita trozos sueltos (la punta del arma del fotograma vecino): deja las piezas grandes. */
function dropFragments(w, h, buf) {
  const lab = new Int32Array(w * h).fill(-1);
  const sizes = [];
  for (let i = 0; i < w * h; i++) {
    if (lab[i] >= 0 || !buf[i * 4 + 3]) continue;
    const id = sizes.length, st = [i];
    lab[i] = id; let n = 0;
    while (st.length) {
      const j = st.pop(); n++;
      const x = j % w, y = (j / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, k = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || lab[k] >= 0 || !buf[k * 4 + 3]) continue;
        lab[k] = id; st.push(k);
      }
    }
    sizes.push(n);
  }
  const big = Math.max(...sizes);
  for (let i = 0; i < w * h; i++) if (lab[i] >= 0 && sizes[lab[i]] < big * 0.06) buf[i * 4 + 3] = 0;
}

function firstFrame(st, w, h) {
  const buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) st.rgba.copy(buf, y * w * 4, y * w * st.n * 4, (y * w * st.n + w) * 4);
  return buf;
}

function feet(w, h, rgba) {
  // Ancla: centro de los píxeles opacos de las 3 filas más bajas.
  let sx = 0, n = 0;
  for (let y = h - 3; y < h; y++) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3]) { sx += x; n++; }
  return n ? Math.round(sx / n) : w >> 1;
}

/**
 * Lámina de poses: separa filas (una por animación) y fotogramas por los huecos vacíos,
 * y los alinea por los pies en un lienzo común.
 */
function cutSheet(r, rowNames, gap = 3, expect = null) {
  const { w, h, rgba } = r;
  const op = (x, y) => rgba[(y * w + x) * 4 + 3] > 0;
  const spans = (n, has) => {
    const out = []; let st = -1, empty = 0;
    for (let i = 0; i <= n; i++) {
      const f = i < n && has(i);
      if (f) { if (st < 0) st = i; empty = 0; }
      else if (st >= 0) { empty++; if (empty >= gap || i === n) { out.push([st, i - empty]); st = -1; empty = 0; } }
    }
    return out;
  };
  const rows = spans(h, (y) => { for (let x = 0; x < w; x++) if (op(x, y)) return true; return false; }).filter(([a, b]) => b - a > 6);
  const anims = {};
  rows.slice(0, rowNames.length).forEach(([y0, y1], ri) => {
    const colCount = (x) => { let n = 0; for (let y = y0; y <= y1; y++) if (op(x, y)) n++; return n; };
    const cols = spans(w, (x) => colCount(x) > 0).filter(([a, b]) => b - a > 3);
    // Si dos poses se tocan (una espada que llega a la siguiente), se parte el tramo más
    // ancho por su columna más vacía hasta tener los fotogramas esperados.
    const want = expect?.[ri] ?? 0;
    while (want && cols.length < want) {
      let wi = 0;
      cols.forEach((c, i) => { if (c[1] - c[0] > cols[wi][1] - cols[wi][0]) wi = i; });
      const [a0, a1] = cols[wi];
      let cut = -1, best = 1e9;
      for (let x = a0 + Math.floor((a1 - a0) * 0.3); x <= a0 + Math.ceil((a1 - a0) * 0.7); x++) { const n = colCount(x); if (n < best) { best = n; cut = x; } }
      if (cut < 0) break;
      cols.splice(wi, 1, [a0, cut - 1], [cut + 1, a1]);
    }
    const frames = cols.map(([x0, x1]) => {
      let top = y1, bot = y0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (op(x, y)) { top = Math.min(top, y); bot = Math.max(bot, y); }
      const fw = x1 - x0 + 1, fh = bot - top + 1;
      const buf = Buffer.alloc(fw * fh * 4);
      for (let y = 0; y < fh; y++) rgba.copy(buf, y * fw * 4, ((top + y) * w + x0) * 4, ((top + y) * w + x1 + 1) * 4);
      dropFragments(fw, fh, buf);
      return { w: fw, h: fh, rgba: buf, ax: feet(fw, fh, buf) };
    });
    if (process.env.DEBUG) console.log(rowNames[ri], frames.map((f) => `${f.w}x${f.h}`).join(" "));
    anims[rowNames[ri]] = frames;
  });
  // Lienzo común: el más ancho a cada lado del ancla de los pies y el más alto.
  const all = Object.values(anims).flat();
  const L = Math.max(...all.map((f) => f.ax)), R = Math.max(...all.map((f) => f.w - f.ax));
  const H = Math.max(...all.map((f) => f.h)), W = L + R;
  const strips = {};
  for (const [name, frames] of Object.entries(anims)) {
    const buf = Buffer.alloc(W * frames.length * H * 4);
    frames.forEach((f, k) => {
      const ox = k * W + (L - f.ax), oy = H - f.h;
      for (let y = 0; y < f.h; y++) f.rgba.copy(buf, ((oy + y) * W * frames.length + ox) * 4, y * f.w * 4, (y + 1) * f.w * 4);
    });
    strips[name] = { n: frames.length, rgba: buf };
  }
  return { w: W, h: H, ax: L, strips };
}

for (const [id, c] of Object.entries(cfg)) {
  if (id.startsWith('_')) continue;
  if (only.length && !only.includes(id)) { if (prev[id]) manifest[id] = prev[id]; continue; }
  if (c.sheet) {
    const src = `art/raw/combate/${c.sheet}`;
    if (!existsSync(src)) { console.warn(`${id}: falta ${src}`); continue; }
    const r = await pixelize(src, { min: c.min, max: c.max, pitch: c.pitch, holeMin: c.holeMin, colors: c.colors ?? 32 });
    const names = c.rows ?? ['idle', 'attack', 'hit'];
    const sh = cutSheet(r, names, c.gap ?? 3, c.frames ?? [4, 6, 3]);
    const entry = { w: sh.w, h: sh.h, ax: sh.ax, faces: c.faces, scale: c.scale, anims: {} };
    for (const [name, st] of Object.entries(sh.strips)) {
      const sw = sh.w * st.n;
      await sharp(st.rgba, { raw: { width: sw, height: sh.h, channels: 4 } }).png({ palette: true, colors: 128 }).toFile(`${OUT}/${id}.${name}.png`);
      if (c.masks === 'hunter') await sharp(hunterMask(sw, sh.h, st.rgba), { raw: { width: sw, height: sh.h, channels: 4 } }).png().toFile(`${OUT}/${id}.${name}.mask.png`);
      entry.anims[name] = { n: st.n, ms: c.ms?.[name] ?? null };
    }
    if (c.masks === 'hunter') entry.mask = true;
    // Primer fotograma de la guardia como imagen fija (bestiario, sin movimiento).
    built[id] = { w: sh.w, h: sh.h, rgba: firstFrame(sh.strips[names[0]], sh.w, sh.h), strips: sh.strips, entry };
    await sharp(built[id].rgba, { raw: { width: sh.w, height: sh.h, channels: 4 } }).png({ palette: true, colors: 64 }).toFile(`${OUT}/${id}.png`);
    manifest[id] = entry;
    console.log(`${id}: lámina ${sh.w}×${sh.h} · ${Object.entries(sh.strips).map(([n, s]) => `${n} ${s.n}`).join(', ')}`);
    continue;
  }
  if (id.startsWith('_')) continue;
  let r;
  if (c.from && built[c.from]?.strips) {
    // Derivado de una lámina: se recolorean todas las tiras.
    const b = built[c.from];
    const recolor = (w, h, px) => (c.recipe === 'shadow' ? shadowRecipe(w, h, px) : c.recipe ? hueRecipe(w, h, px, c.recipe) : px);
    const entry = { ...b.entry, faces: c.faces ?? b.entry.faces, scale: c.scale ?? b.entry.scale, mask: undefined, anims: {} };
    for (const [name, st] of Object.entries(b.strips)) {
      const sw = b.w * st.n;
      await sharp(recolor(sw, b.h, st.rgba), { raw: { width: sw, height: b.h, channels: 4 } }).png({ palette: true, colors: 64 }).toFile(`${OUT}/${id}.${name}.png`);
      entry.anims[name] = b.entry.anims[name];
    }
    await sharp(recolor(b.w, b.h, b.rgba), { raw: { width: b.w, height: b.h, channels: 4 } }).png({ palette: true, colors: 64 }).toFile(`${OUT}/${id}.png`);
    manifest[id] = entry;
    console.log(`${id}: derivado de la lámina ${c.from}`);
    continue;
  }
  if (c.from) {
    const b = built[c.from];
    if (!b) { console.warn(`${id}: falta ${c.from}`); continue; }
    r = { w: b.w, h: b.h, rgba: c.recipe === 'shadow' ? shadowRecipe(b.w, b.h, b.rgba) : b.rgba };
  } else {
    const src = `art/raw/combate/${c.src}`;
    if (!existsSync(src)) { console.warn(`${id}: falta ${src}`); continue; }
    r = await pixelize(src, { min: c.min, max: c.max, pitch: c.pitch, colors: c.colors ?? 24 });
  }
  built[id] = r;
  await sharp(r.rgba, { raw: { width: r.w, height: r.h, channels: 4 } }).png({ palette: true, colors: 64 }).toFile(`${OUT}/${id}.png`);
  const entry = { w: r.w, h: r.h, ax: feet(r.w, r.h, r.rgba), faces: c.faces, scale: c.scale };
  if (c.masks === 'hunter') {
    await sharp(hunterMask(r.w, r.h, r.rgba), { raw: { width: r.w, height: r.h, channels: 4 } }).png().toFile(`${OUT}/${id}.mask.png`);
    entry.mask = true;
  }
  manifest[id] = entry;
  console.log(`${id}: ${r.w}×${r.h}`);
}
writeFileSync('src/data/combat-sprites.json', JSON.stringify(manifest, null, 2) + '\n');
