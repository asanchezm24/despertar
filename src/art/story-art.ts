// Arte ilustrado del modo historia (npm run story-art): retratos con expresiones y fondos.
// Si falta un dibujo se usa el generado por código, así nunca queda un hueco.
import ART from '../data/story-art.json';
import { battleBackgroundPng } from './backgrounds';

const FACES = ART.faces as Record<string, number>;
const BGS = new Set<string>(ART.bgs);
const url = (f: string) => `${import.meta.env.BASE_URL}assets/historia/${f}.webp`;

/** Retrato del personaje con esa expresión (0 normal, 1 sonrisa, 2 tensión). */
export function faceUrl(id: string, mood = 0): string | null {
  const n = FACES[id];
  return n ? url(`${id}-${Math.min(mood, n - 1)}`) : null;
}

export function storyBackground(id?: string, cls?: string): HTMLImageElement {
  const img = document.createElement('img');
  if (cls) img.className = cls;
  img.alt = '';
  img.decoding = 'async';
  img.draggable = false;
  img.src = id && BGS.has(id) ? url(`bg/${id}`) : battleBackgroundPng(id);
  return img;
}
