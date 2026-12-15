// Motor de pixel art procedural: se modela con formas con volumen (elipses, cápsulas,
// polígonos), se rasteriza a baja resolución con luz desde arriba a la izquierda,
// se sombrea con rampas de color (las sombras tiran a frío y las luces a cálido) y
// se contornea de forma selectiva (contorno del color del material, no negro puro).

export interface Material {
  /** Color base (#rrggbb). */
  base: string;
  /** Pasos de la rampa (de oscuro a claro). */
  steps?: number;
  /** Ruido de textura (pelo, piedra): 0–0.5. */
  noise?: number;
  /** Brillo especular (metal). */
  shine?: number;
  /** Emisivo: no recibe sombra (ojos, magia). */
  glow?: boolean;
}

type Prim =
  | { k: 'ell'; cx: number; cy: number; rx: number; ry: number; rot: number; m: string; z: number; g: number }
  | { k: 'cap'; x1: number; y1: number; x2: number; y2: number; r1: number; r2: number; m: string; z: number; g: number }
  | { k: 'poly'; pts: [number, number][]; round: number; m: string; z: number; g: number };

export interface Hit { m: string; z: number; g: number; nx: number; ny: number; nz: number }

const LIGHT = (() => {
  const v = [-0.55, -0.7, 0.62];
  const l = Math.hypot(v[0], v[1], v[2]);
  return v.map((x) => x / l);
})();

// ---------- color ----------
function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

/** Desplaza el tono hacia un objetivo (las sombras van a azul/violeta, las luces a amarillo). */
function hueToward(h: number, target: number, amt: number): number {
  let d = ((target - h + 540) % 360) - 180;
  return h + d * amt;
}

/** Rampa de color con desplazamiento de tono, como se hace a mano en pixel art. */
export function ramp(base: string, steps = 6): string[] {
  const [h, s, l] = hexToHsl(base);
  const out: string[] = [];
  for (let i = 0; i < steps; i++) {
    const t = steps === 1 ? 0.5 : i / (steps - 1); // 0 oscuro … 1 claro
    const dl = (t - 0.55) * 0.62;
    // Desplazamiento de tono moderado (máx. ~14°) para no virar la piel a rojo.
    const shift = (target: number, amt: number) => {
      const d = ((target - h + 540) % 360) - 180;
      return h + Math.sign(d) * Math.min(Math.abs(d) * amt, 14 * amt * 2.5);
    };
    const hh = t < 0.55 ? shift(250, (0.55 - t) * 0.4) : shift(55, (t - 0.55) * 0.3);
    const ss = s * (t < 0.55 ? 1 - (0.55 - t) * 0.3 : 1 - (t - 0.55) * 0.4);
    // Los colores muy oscuros (pelo negro) necesitan luces más altas para leerse.
    const up = l < 0.2 && t > 0.55 ? (t - 0.55) * 0.5 : 0;
    out.push(hslToHex(hh, ss, Math.max(0.03, l + dl * (l < 0.25 ? 0.7 : 0.85) + up)));
  }
  return out;
}

export function darken(hex: string, f: number): string {
  const [h, s, l] = hexToHsl(hex);
  return hslToHex(hueToward(h, 255, 0.2), s, l * f);
}

function hash(x: number, y: number, seed = 0): number {
  let n = (x * 374761393 + y * 668265263 + seed * 982451653) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

// ---------- modelo ----------
export class Model {
  prims: Prim[] = [];
  stamps: { x: number; y: number; c: string; z: number }[] = [];
  private gid = 0;
  /** Desplazamiento global (para encajar el modelo en el lienzo). */
  ox = 0;
  oy = 0;
  constructor(public w: number, public h: number) {}

  /** Agrupa formas: dentro de un grupo no se dibuja línea de separación. */
  group(): number { return ++this.gid; }

  ell(cx: number, cy: number, rx: number, ry: number, m: string, z: number, rot = 0, g = this.group()): this {
    this.prims.push({ k: 'ell', cx: cx + this.ox, cy: cy + this.oy, rx, ry, rot, m, z, g });
    return this;
  }

  cap(x1: number, y1: number, x2: number, y2: number, r1: number, r2: number, m: string, z: number, g = this.group()): this {
    this.prims.push({ k: 'cap', x1: x1 + this.ox, y1: y1 + this.oy, x2: x2 + this.ox, y2: y2 + this.oy, r1, r2, m, z, g });
    return this;
  }

  poly(pts: [number, number][], m: string, z: number, round = 2, g = this.group()): this {
    this.prims.push({ k: 'poly', pts: pts.map(([x, y]) => [x + this.ox, y + this.oy] as [number, number]), round, m, z, g });
    return this;
  }

  /** Píxel suelto (ojos, dientes, brillos). z alto = por encima de todo. */
  px(x: number, y: number, c: string, z = 99): this {
    this.stamps.push({ x: Math.round(x + this.ox), y: Math.round(y + this.oy), c, z });
    return this;
  }

  line(x1: number, y1: number, x2: number, y2: number, c: string, z = 99): this {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= n; i++) this.px(Math.round(x1 + ((x2 - x1) * i) / n), Math.round(y1 + ((y2 - y1) * i) / n), c, z);
    return this;
  }

  private hitAt(x: number, y: number): Hit | null {
    let best: Hit | null = null;
    for (const p of this.prims) {
      if (best && p.z < best.z) continue;
      const h = hitPrim(p, x, y);
      if (h && (!best || p.z >= best.z)) best = h;
    }
    return best;
  }

  /** Rasteriza: devuelve una cuadrícula de colores ('' = transparente). */
  render(mats: Record<string, Material>, opts: { outline?: boolean; seed?: number; light?: 'left' | 'right' } = {}): string[][] {
    const LX = opts.light === 'right' ? -LIGHT[0] : LIGHT[0];
    const W = this.w, H = this.h;
    const ramps: Record<string, string[]> = {};
    for (const [k, m] of Object.entries(mats)) ramps[k] = ramp(m.base, m.steps ?? 6);
    const hits: (Hit | null)[][] = [];
    const col: string[][] = [];
    for (let y = 0; y < H; y++) {
      hits.push([]);
      col.push([]);
      for (let x = 0; x < W; x++) {
        const h = this.hitAt(x + 0.5, y + 0.5);
        hits[y].push(h);
        if (!h) { col[y].push(''); continue; }
        const mat = mats[h.m] ?? { base: '#ff00ff' };
        const r = ramps[h.m] ?? ramp('#ff00ff');
        if (mat.glow) { col[y].push(r[Math.min(r.length - 1, Math.floor(r.length * 0.75 + h.nz * r.length * 0.25))]); continue; }
        let I = h.nx * LX + h.ny * LIGHT[1] + h.nz * LIGHT[2];
        I = 0.18 + Math.max(0, I) * 0.9;
        // Ruido en vetas verticales cortas (pelaje, piedra), no sal y pimienta.
        if (mat.noise) I += (hash(x, Math.floor(y / 2) + (x % 3), opts.seed) - 0.5) * mat.noise;
        if (mat.shine && I > 0.92) I += mat.shine;
        // Tramado ordenado suave en los saltos de tono.
        I += (BAYER[y & 3][x & 3] / 16 - 0.5) * 0.08;
        const idx = Math.max(0, Math.min(r.length - 1, Math.floor(I * r.length)));
        col[y].push(r[idx]);
      }
    }
    // Líneas internas: donde una parte está delante de otra, la de detrás se oscurece en el borde.
    const out = col.map((r) => [...r]);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const h = hits[y][x];
        if (!h) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const q = hits[y + dy]?.[x + dx];
          if (q && q.g !== h.g && q.z > h.z + 0.01) {
            const r = ramps[h.m] ?? ramp('#ff00ff');
            out[y][x] = darken(r[0], 0.8);
            break;
          }
        }
      }
    }
    // Contorno selectivo exterior: color oscuro del material vecino; más oscuro abajo/derecha.
    if (opts.outline !== false) {
      const res = out.map((r) => [...r]);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (hits[y][x]) continue;
          let best: { h: Hit; dark: boolean } | null = null;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const q = hits[y + dy]?.[x + dx];
            if (q && (!best || q.z > best.h.z)) best = { h: q, dark: dx < 0 || dy < 0 };
          }
          if (best) {
            const r = ramps[best.h.m] ?? ramp('#ff00ff');
            // El lado en sombra (contrario a la luz) lleva el contorno más oscuro.
            const shadowSide = opts.light === 'right' ? !best.dark : best.dark;
            res[y][x] = darken(r[0], shadowSide ? 0.42 : 0.68);
          }
        }
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[y][x] = res[y][x];
    }
    for (const s of this.stamps.sort((a, b) => a.z - b.z)) {
      if (s.x >= 0 && s.y >= 0 && s.x < W && s.y < H) out[s.y][s.x] = s.c;
    }
    return out;
  }
}

function hitPrim(p: Prim, x: number, y: number): Hit | null {
  if (p.k === 'ell') {
    const dx = x - p.cx, dy = y - p.cy;
    const c = Math.cos(p.rot), s = Math.sin(p.rot);
    const u = (dx * c + dy * s) / p.rx, v = (-dx * s + dy * c) / p.ry;
    const d2 = u * u + v * v;
    if (d2 > 1) return null;
    const nx = u * c - v * s, ny = u * s + v * c;
    return { m: p.m, z: p.z, g: p.g, nx, ny, nz: Math.sqrt(1 - d2) };
  }
  if (p.k === 'cap') {
    const vx = p.x2 - p.x1, vy = p.y2 - p.y1;
    const L2 = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((x - p.x1) * vx + (y - p.y1) * vy) / L2));
    const px = p.x1 + vx * t, py = p.y1 + vy * t;
    const r = p.r1 + (p.r2 - p.r1) * t;
    const dx = x - px, dy = y - py;
    const d = Math.hypot(dx, dy);
    if (d > r) return null;
    const q = d / r;
    return { m: p.m, z: p.z, g: p.g, nx: dx / r, ny: dy / r, nz: Math.sqrt(Math.max(0, 1 - q * q)) };
  }
  // Polígono: dentro/fuera y normal según la distancia al borde (bordes redondeados).
  let inside = false;
  const pts = p.pts;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  if (!inside) return null;
  let best = Infinity, bx = 0, by = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [x1, y1] = pts[j], [x2, y2] = pts[i];
    const vx = x2 - x1, vy = y2 - y1;
    const L2 = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((x - x1) * vx + (y - y1) * vy) / L2));
    const dx = x - (x1 + vx * t), dy = y - (y1 + vy * t);
    const d = Math.hypot(dx, dy);
    if (d < best) { best = d; bx = -dx / (d || 1); by = -dy / (d || 1); }
  }
  const s = Math.min(1, best / Math.max(0.01, p.round));
  const nx = bx * (1 - s), ny = by * (1 - s);
  return { m: p.m, z: p.z, g: p.g, nx, ny, nz: Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) };
}

/**
 * Cuadrícula de colores → PNG (data URL). En el iPhone una imagen se pinta mucho más
 * deprisa que un SVG con miles de <rect>, y el navegador la decodifica una sola vez.
 */
const pngCache = new Map<string, string>();
export function gridPng(key: string, grid: string[][], flip = false): string {
  const hit = pngCache.get(key);
  if (hit) return hit;
  if (typeof document === 'undefined') return '';
  const H = grid.length, W = grid[0]?.length ?? 0;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = grid[y][flip ? W - 1 - x : x];
      if (!c) continue;
      const n = parseInt(c.slice(1), 16);
      const i = (y * W + x) * 4;
      img.data[i] = (n >> 16) & 255;
      img.data[i + 1] = (n >> 8) & 255;
      img.data[i + 2] = n & 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const url = cv.toDataURL('image/png');
  pngCache.set(key, url);
  return url;
}

/** Cuadrícula de colores → SVG con tramos horizontales agrupados. */
export function colorGridSvg(grid: string[][], scale = 3, flip = false): string {
  const H = grid.length, W = grid[0]?.length ?? 0;
  const rects: string[] = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const c = grid[y][x];
      if (!c) { x++; continue; }
      let x2 = x + 1;
      while (x2 < W && grid[y][x2] === c) x2++;
      rects.push(`<rect x="${x}" y="${y}" width="${x2 - x}" height="1" fill="${c}"/>`);
      x = x2;
    }
  }
  const tf = flip ? ` transform="translate(${W} 0) scale(-1 1)"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${Math.round(W * scale)}" height="${Math.round(H * scale)}" shape-rendering="crispEdges"><g${tf}>${rects.join('')}</g></svg>`;
}
