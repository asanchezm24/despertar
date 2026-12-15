// Convierte una ilustración "pixel art" generada a resolución alta (bloques de N px,
// con ruido y bordes suaves) en un sprite limpio a su resolución lógica:
// detecta el tamaño del píxel, toma el color dominante de cada celda, quita el fondo,
// reduce la paleta y recorta. Uso: node scripts/pixelize.mjs in.png out.png [--colors 24] [--pitch N]
import sharp from 'sharp';

/** Devuelve { w, h, rgba, pitch } del sprite limpio. */
export async function pixelize(inp, o = {}) {
const opt = (k, d) => o[k.replace('--', '')] ?? d;
const K = opt('--colors', 24);
const { data, info } = await sharp(inp).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const px = (x, y) => { const i = (y * W + x) * 4; return [data[i], data[i + 1], data[i + 2], data[i + 3]]; };
const diff = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);

// 1) Paso de la cuadrícula: energía de bordes por columna y por fila, y peine.
function edges(horizontal) {
  const n = horizontal ? W : H, m = horizontal ? H : W;
  const e = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    let s = 0;
    for (let j = 0; j < m; j += 2) {
      const a = horizontal ? px(i, j) : px(j, i), b = horizontal ? px(i - 1, j) : px(j, i - 1);
      const d = diff(a, b);
      if (d > 40) s += 1;
    }
    e[i] = s;
  }
  return e;
}
function bestPitch(e) {
  // El paso real y sus múltiplos puntúan parecido: se queda el más pequeño cerca del máximo.
  const mean = e.reduce((a, b) => a + b, 0) / e.length;
  const res = [];
  for (let p = opt('--min', 6); p <= opt('--max', 14); p += 0.02) {
    let best = { p, ph: 0, sc: -1 };
    for (let ph = 0; ph < p; ph += 0.5) {
      let on = 0, cnt = 0;
      for (let x = ph; x < e.length; x += p) { const i = Math.round(x); if (i > 0 && i < e.length - 1) { on += Math.max(e[i], e[i - 1], e[i + 1]); cnt++; } }
      const sc = on / Math.max(1, cnt) / mean;
      if (sc > best.sc) best = { p, ph, sc };
    }
    res.push(best);
  }
  const max = Math.max(...res.map((r) => r.sc));
  return res.find((r) => r.sc >= max * 0.9);
}
// Con --pitch se fija el tamaño del píxel (imágenes JPEG o con píxeles irregulares).
const forced = opt('--pitch', 0);
const bx = forced ? { p: forced, ph: 0 } : bestPitch(edges(true));
const by = forced ? { p: forced, ph: 0 } : bestPitch(edges(false));
const pitch = (bx.p + by.p) / 2;
if (o.verbose) console.error(`pitch x ${bx.p.toFixed(2)} ph ${bx.ph} · y ${by.p.toFixed(2)} ph ${by.ph}`);

// 2) Color dominante de cada celda (centro de la celda, sin bordes suaves).
const gw = Math.floor((W - bx.ph) / bx.p), gh = Math.floor((H - by.ph) / by.p);
const cells = [];
for (let gy = 0; gy < gh; gy++) {
  const row = [];
  for (let gx = 0; gx < gw; gx++) {
    const x0 = bx.ph + gx * bx.p, y0 = by.ph + gy * by.p;
    const samples = [];
    for (let sy = 0.3; sy <= 0.71; sy += 0.2) for (let sx = 0.3; sx <= 0.71; sx += 0.2) {
      samples.push(px(Math.min(W - 1, Math.round(x0 + sx * bx.p)), Math.min(H - 1, Math.round(y0 + sy * by.p))));
    }
    // mediana por canal
    const med = [0, 1, 2, 3].map((c) => samples.map((s) => s[c]).sort((a, b) => a - b)[samples.length >> 1]);
    row.push(med);
  }
  cells.push(row);
}

// 3) Fondo: color claro y uniforme conectado con el borde → transparente.
const bg = cells[0][0];
const isBg = (c) => c[3] < 40 || (diff(c, bg) < 60 && (c[0] + c[1] + c[2]) > 600) || (c[0] > 235 && c[1] > 235 && c[2] > 235);
const trans = cells.map((r) => r.map(() => false));
const stack = [];
for (let x = 0; x < gw; x++) { stack.push([x, 0], [x, gh - 1]); }
for (let y = 0; y < gh; y++) { stack.push([0, y], [gw - 1, y]); }
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < 0 || y < 0 || x >= gw || y >= gh || trans[y][x] || !isBg(cells[y][x])) continue;
  trans[y][x] = true;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}

// 3a) Fondo encerrado (dentro de un anillo, entre brazo y cuerpo): zonas blancas grandes.
{
  const white = (c) => c[0] > 232 && c[1] > 232 && c[2] > 232;
  const seen = cells.map((r) => r.map(() => false));
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    if (seen[y][x] || trans[y][x] || !white(cells[y][x])) continue;
    const reg = [], st = [[x, y]];
    seen[y][x] = true;
    while (st.length) {
      const [cx, cy] = st.pop();
      reg.push([cx, cy]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= gw || ny >= gh || seen[ny][nx] || trans[ny][nx] || !white(cells[ny][nx])) continue;
        seen[ny][nx] = true; st.push([nx, ny]);
      }
    }
    if (reg.length >= (o.holeMin ?? 10)) for (const [rx, ry] of reg) trans[ry][rx] = true;
  }
}

// 3b) Halo: píxeles claros y grises pegados al fondo (antialias o JPEG) → transparentes.
for (let pass = 0; pass < 2; pass++) {
  const kill = [];
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    if (trans[y][x]) continue;
    const c = cells[y][x];
    const mn = Math.min(c[0], c[1], c[2]), mx = Math.max(c[0], c[1], c[2]);
    if (mn < 165 || mx - mn > 40) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => trans[y + dy]?.[x + dx])) kill.push([x, y]);
  }
  for (const [x, y] of kill) trans[y][x] = true;
}

// 4) Paleta: k-medias sobre los colores del sprite.
const cols = [];
cells.forEach((r, y) => r.forEach((c, x) => { if (!trans[y][x]) cols.push(c); }));
let cents = [];
for (let i = 0; i < K; i++) cents.push(cols[Math.floor((i + 0.5) * cols.length / K)].slice(0, 3));
const near = (c) => { let b = 0, bd = 1e9; cents.forEach((k, i) => { const d = (c[0] - k[0]) ** 2 + (c[1] - k[1]) ** 2 + (c[2] - k[2]) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
for (let it = 0; it < 12; it++) {
  const acc = cents.map(() => [0, 0, 0, 0]);
  for (const c of cols) { const k = near(c); acc[k][0] += c[0]; acc[k][1] += c[1]; acc[k][2] += c[2]; acc[k][3]++; }
  cents = acc.map((a, i) => (a[3] ? [a[0] / a[3], a[1] / a[3], a[2] / a[3]] : cents[i]));
}

// 5) Recorte a la caja útil y salida.
let x0 = gw, x1 = 0, y0 = gh, y1 = 0;
trans.forEach((r, y) => r.forEach((t, x) => { if (!t) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
const ow = x1 - x0 + 1, oh = y1 - y0 + 1;
const buf = Buffer.alloc(ow * oh * 4);
for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
  if (trans[y + y0][x + x0]) continue;
  const k = cents[near(cells[y + y0][x + x0])];
  const i = (y * ow + x) * 4;
  buf[i] = Math.round(k[0]); buf[i + 1] = Math.round(k[1]); buf[i + 2] = Math.round(k[2]); buf[i + 3] = 255;
}
return { w: ow, h: oh, rgba: buf, pitch };
}

// Uso por consola: node scripts/pixelize.mjs in.png out.png [--min 6 --max 14 --colors 24]
if (import.meta.url === `file://${process.argv[1]}`) {
  const a = process.argv.slice(2);
  const num = (k, d) => { const i = a.indexOf(k); return i >= 0 ? Number(a[i + 1]) : d; };
  const r = await pixelize(a[0], { min: num('--min', 6), max: num('--max', 14), pitch: num('--pitch', 0), colors: num('--colors', 24), verbose: true });
  await sharp(r.rgba, { raw: { width: r.w, height: r.h, channels: 4 } }).png().toFile(a[1]);
  console.log(JSON.stringify({ w: r.w, h: r.h, pitch: +r.pitch.toFixed(2) }));
}
