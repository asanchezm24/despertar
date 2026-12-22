// Sprites de combate ilustrados (generados como imagen y limpiados con npm run sprites).
// Están en public/assets/sprites/combate; el cazador se tiñe con el aspecto elegido.
import MANIFEST from '../data/combat-sprites.json';
import { ramp } from './pxgen';
import type { HunterLook } from '../data/pixel';

interface Anim { n: number; ms: number | null }
interface Entry { w: number; h: number; ax: number; faces: 'left' | 'right'; mask?: boolean; scale?: number; anims?: Record<string, Anim> }
const M = MANIFEST as Record<string, Entry>;

/** Píxeles de pantalla por píxel del dibujo (2 píxeles físicos en un iPhone de 3×). */
export const DENSITY = 2 / 3;

/** Enemigos e invocaciones cuyo id choca con otro sprite o que comparten dibujo. */
const ENEMY_ART: Record<string, string> = { cazador: 'cazador_rival', heraldo_itarim: 'gran_portal', lobo2: 'lobo' };
export const enemyArt = (id: string) => ENEMY_ART[id] ?? id;

export function hasDrawn(id: string): boolean {
  return !!M[id];
}

const url = (f: string) => `${import.meta.env.BASE_URL}assets/sprites/combate/${f}`;

/**
 * Caja con el sprite; `face` es hacia dónde debe mirar en el escenario. Si hay láminas
 * de animación, cada una es una capa (guardia en bucle; ataque y golpe al dispararse).
 */
export function drawnBox(id: string, face: 'left' | 'right', scale = 1, srcOf?: (file: string) => Promise<string>): HTMLElement | null {
  const e = M[id];
  if (!e) return null;
  const k = DENSITY * scale * (e.scale ?? 1);
  const box = document.createElement('div');
  box.className = 'pose pose-idle drawn';
  box.style.width = `${Math.round(e.w * k)}px`;
  box.style.height = `${Math.round(e.h * k)}px`;
  if (e.faces !== face) box.style.transform = 'scaleX(-1)';
  const set = (file: string, apply: (src: string) => void) => {
    if (!srcOf) return apply(url(file));
    srcOf(file).then(apply).catch(() => apply(url(file)));
  };
  if (e.anims) {
    box.classList.add('animated');
    for (const [name, a] of Object.entries(e.anims)) {
      const layer = document.createElement('div');
      layer.className = `sp sp-${name}`;
      layer.style.setProperty('--n', String(a.n));
      layer.style.backgroundSize = `${a.n * 100}% 100%`;
      if (srcOf) layer.style.visibility = 'hidden';
      set(`${id}.${name}.png`, (src) => { layer.style.backgroundImage = `url("${src}")`; layer.style.visibility = ''; });
      box.appendChild(layer);
    }
    return box;
  }
  const img = document.createElement('img');
  img.alt = '';
  img.decoding = 'async';
  img.draggable = false;
  if (srcOf) img.style.visibility = 'hidden';
  set(`${id}.png`, (src) => { img.src = src; img.style.visibility = ''; });
  box.appendChild(img);
  return box;
}

// ---- Teñido del cazador según su aspecto ----
const tinted = new Map<string, Promise<string>>();
const load = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Material de la máscara: 1 piel, 2 pelo, 3 chaqueta, 4 pantalón, 5 ojos. */
function tint(look: HunterLook, file: string): Promise<string> {
  const key = [file, look.skin, look.hairColor, look.outfitColor, look.pants, look.eyes].join('|');
  let p = tinted.get(key);
  if (!p) {
    p = (async () => {
      const [img, mask] = await Promise.all([load(url(file)), load(url(file.replace(/\.png$/, '.mask.png')))]);
      const w = img.width, h = img.height;
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d')!;
      ctx.drawImage(mask, 0, 0);
      const mk = ctx.getImageData(0, 0, w, h).data;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, w, h);
      const px = d.data;
      const base: Record<number, string> = { 1: look.skin, 2: look.hairColor, 3: look.outfitColor, 4: look.pants, 5: look.eyes };
      // Rango de luminancia original de cada material, para conservar el sombreado.
      const lum = (i: number) => 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2];
      const rng: Record<number, [number, number]> = {};
      for (let i = 0; i < px.length; i += 4) {
        const m = Math.round(mk[i] / 40);
        if (!m || !px[i + 3]) continue;
        const L = lum(i);
        const r = (rng[m] ??= [255, 0]);
        r[0] = Math.min(r[0], L); r[1] = Math.max(r[1], L);
      }
      const ramps: Record<number, [number, number, number][]> = {};
      for (const [m, c] of Object.entries(base)) ramps[+m] = ramp(c, 6).map(hexRgb);
      for (let i = 0; i < px.length; i += 4) {
        const m = Math.round(mk[i] / 40);
        if (!m || !px[i + 3] || !ramps[m]) continue;
        const [lo, hi] = rng[m];
        const t = hi > lo ? (lum(i) - lo) / (hi - lo) : 0.5;
        const c = ramps[m][Math.max(0, Math.min(5, Math.round(t * 5)))];
        px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
      }
      ctx.putImageData(d, 0, 0);
      return cv.toDataURL('image/png');
    })();
    tinted.set(key, p);
  }
  return p;
}

/** Cazador (jugador o compañero) teñido con su aspecto; usa la lámina de su arma si existe. */
export function hunterBox(look: HunterLook, weaponBase?: string, scale = 1): HTMLElement | null {
  // Armas sin lámina propia: la más parecida (los cetros y grimorios son de mago).
  const alias: Record<string, string> = { cetro: 'baculo', grimorio: 'baculo', hacha: 'espada' };
  const w = weaponBase ? alias[weaponBase] ?? weaponBase : 'punos';
  const id = [`cazador_${w}`, 'cazador_espada', 'cazador'].find((k) => M[k])!;
  const e = M[id];
  if (!e) return null;
  return drawnBox(id, 'right', scale, e.mask ? (file) => tint(look, file) : undefined);
}
