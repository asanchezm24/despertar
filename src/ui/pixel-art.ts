// Sprites de píxeles en la interfaz.
import { h } from './dom';
import { DEFAULT_LOOK, SHADOW_SPRITES, gridSvg, hunterGrid, hunterPalette, type HunterLook } from '../data/pixel';

const cache = new Map<string, string>();

function svgCached(key: string, make: () => string): string {
  let s = cache.get(key);
  if (!s) { s = make(); cache.set(key, s); }
  return s;
}

/** Cazador personalizado (20 × 32 píxeles × escala). */
export function hunterSprite(look: HunterLook | undefined, scale = 3, cls = ''): HTMLElement {
  const l = look ?? DEFAULT_LOOK;
  const key = `h|${scale}|${JSON.stringify(l)}`;
  const el = h('div', { class: `px-sprite hunter ${cls}` });
  el.innerHTML = svgCached(key, () => gridSvg(hunterGrid(l), hunterPalette(l), scale));
  return el;
}

export function hasShadowSprite(id: string): boolean {
  return !!SHADOW_SPRITES[id];
}

/** Sombra o demonio invocado. */
export function shadowSprite(id: string, scale = 2, cls = ''): HTMLElement {
  const s = SHADOW_SPRITES[id];
  const el = h('div', { class: `px-sprite shadow ${cls}` });
  if (s) el.innerHTML = svgCached(`s|${id}|${scale}`, () => gridSvg(s.grid, s.pal, scale));
  return el;
}
