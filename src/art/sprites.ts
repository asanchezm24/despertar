// Sprites de combate laterales (cacheados como SVG).
import { colorGridSvg, gridPng } from './pxgen';
import { hunter, spider, wolf, type Built, type HunterParts, type Pose } from './models';
import type { HunterLook } from '../data/pixel';
import { DEFAULT_LOOK } from '../data/pixel';

export interface SpriteImg { svg: string; w: number; h: number; png?: () => string }
const cache = new Map<string, SpriteImg>();

function build(key: string, make: () => Built, light: 'left' | 'right', flip = false): SpriteImg {
  let c = cache.get(key);
  if (!c) {
    const b = make();
    const grid = b.model.render(b.mats, { light });
    c = { svg: colorGridSvg(grid, 1, flip), w: b.model.w, h: b.model.h, png: () => gridPng(key, grid, flip) };
    cache.set(key, c);
  }
  return c;
}

const WEAPON_SHAPE: Record<string, HunterParts['weapon']> = {
  espada: 'espada', hacha: 'espada', daga: 'daga', baculo: 'baston', cetro: 'baston', grimorio: 'punos', arco: 'arco', lanza: 'lanza',
};

export function heroParts(look: HunterLook | undefined, weaponBase?: string): HunterParts {
  const l = look ?? DEFAULT_LOOK;
  return { skin: l.skin, hair: l.hairColor, hairStyle: l.hair, eyes: l.eyes, outfit: l.outfit, outfitColor: l.outfitColor, pants: l.pants, weapon: WEAPON_SHAPE[weaponBase ?? ''] ?? 'espada' };
}

export function heroSprite(p: HunterParts, pose: Pose) {
  return build(`hero|${pose}|${JSON.stringify(p)}`, () => hunter(p, pose), 'right');
}

/** Modelos laterales de enemigos disponibles (el resto usa su sprite frontal). */
const H = (p: Partial<HunterParts>) => (pose: Pose) => hunter({ skin: '#e9b48a', hair: '#1a1a24', hairStyle: 'revuelto', eyes: '#1a1a24', outfit: 'chaqueta', outfitColor: '#3a3a44', pants: '#1c1c22', ...p }, pose);
/** Humanoides: se dibujan mirando a la derecha y se voltean. */
const HUMANOIDS: Record<string, (pose: Pose) => Built> = {
  elfo_oscuro: H({ skin: '#8a7aa8', hairStyle: 'largo', hair: '#e8e4dc', eyes: '#e0405a', outfit: 'gabardina', outfitColor: '#2a1a3a', elfEars: true, weapon: 'daga' }),
  elfo_hielo: H({ skin: '#e0ecf4', hairStyle: 'largo', hair: '#b8e0ff', eyes: '#3b6cd6', outfit: 'armadura', outfitColor: '#8ab8e0', pants: '#5a5a66', elfEars: true, weapon: 'lanza' }),
  maton: H({ hairStyle: 'rapado', outfit: 'chaqueta', outfitColor: '#4a3a2a', pants: '#1f2a44', weapon: 'punos' }),
  asaltante: H({ hairStyle: 'flequillo', outfit: 'sudadera', outfitColor: '#3a3a44', eyes: '#e0405a', weapon: 'daga' }),
  sectario_h: H({ outfit: 'gabardina', outfitColor: '#5a1a1a', hood: '#4a1414', weapon: 'baston' }),
  cazador: H({ hairStyle: 'puntas', outfit: 'armadura', outfitColor: '#4a5a6a', hair: '#3b2a20', weapon: 'espada' }),
  luchador: H({ hairStyle: 'rapado', outfit: 'traje', skin: '#c98a5e', hair: '#d8a55a', weapon: 'punos' }),
  guardia: H({ hairStyle: 'rapado', outfit: 'armadura', outfitColor: '#2f4a6a', pants: '#1f2a44', weapon: 'lanza' }),
  orco: H({ skin: '#5a8a3a', hairStyle: 'rapado', hair: '#1a1a14', eyes: '#ffde3a', outfit: 'armadura', outfitColor: '#5a4030', pants: '#3a2a1a', tusks: true, weapon: 'hacha' }),
  chaman_orco: H({ skin: '#6a8a3a', eyes: '#ffde3a', outfit: 'gabardina', outfitColor: '#4a5a2a', hood: '#5a4a2a', tusks: true, weapon: 'baston' }),
  jefe_orco: H({ skin: '#3a6a2a', hairStyle: 'coleta', hair: '#1a1a14', eyes: '#ff3a3a', outfit: 'armadura', outfitColor: '#7a2020', pants: '#2a1a14', tusks: true, weapon: 'hacha' }),
};

const ENEMY_MODELS: Record<string, (pose: Pose) => Built> = {
  arana: (pose) => spider({ body: '#3a2a3a', mark: '#8a2a2a', eye: '#ff3a3a' }, pose),
  jefe_arana: (pose) => spider({ body: '#2a1a2a', mark: '#c02a8a', eye: '#ff4ad0' }, pose),
  lobo_colmillo: (pose) => wolf({ fur: '#6a7080', belly: '#a8aebc', eye: '#ffde3a', mane: '#4a505e' }, pose),
  lobo_infernal: (pose) => wolf({ fur: '#3a1a18', belly: '#7a3a20', eye: '#ffde3a', mane: '#ff6a2a' }, pose),
  bestia_colmillo: (pose) => wolf({ fur: '#5a3a2a', belly: '#b08a5a', eye: '#ff5a3a', mane: '#3a2418' }, pose),
  rata_gigante: (pose) => wolf({ fur: '#5a4a40', belly: '#9a8676', eye: '#ff3a3a' }, pose),
  jefe_lobo: (pose) => wolf({ fur: '#b8c0d0', belly: '#eef2f8', eye: '#5ad0ff', mane: '#e8ecf4' }, pose),
  sombra_lobo: (pose) => wolf({ fur: '#2b2433', belly: '#4a3f5a', eye: '#cdb4ff', mane: '#8a5cff' }, pose),
};

/** Tamaño relativo de cada modelo lateral (los orcos son más grandes que un humano). */
export const SIDE_SCALE: Record<string, number> = { orco: 1.18, chaman_orco: 1.1, jefe_orco: 1.3, jefe_lobo: 1.25, jefe_arana: 1.25, rata_gigante: 0.8 };

export function hasSideModel(id: string): boolean {
  return !!ENEMY_MODELS[id] || !!HUMANOIDS[id];
}

export function enemySideSprite(id: string, pose: Pose) {
  const hm = HUMANOIDS[id];
  if (hm) return build(`en|${id}|${pose}`, () => hm(pose), 'right', true);
  const f = ENEMY_MODELS[id];
  if (!f) return null;
  return build(`en|${id}|${pose}`, () => f(pose), 'left');
}

import { EYE_COLORS, HAIR_COLORS, OUTFIT_COLORS, PANTS_COLORS, SKIN_TONES, HUNTER_HAIRS, HUNTER_OUTFITS } from '../data/pixel';

import { CAST_LOOKS } from '../story/cast';

/** Aspecto estable para un compañero a partir de su nombre. */
export function lookFor(name: string): HunterLook {
  const known = CAST_LOOKS[name];
  if (known) return known;
  let n = 0;
  for (const ch of name) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  const pick = <T>(arr: T[], k: number) => arr[(n >>> k) % arr.length];
  return {
    skin: pick(SKIN_TONES, 1), hair: pick(Object.keys(HUNTER_HAIRS), 4), hairColor: pick(HAIR_COLORS, 7), eyes: pick(EYE_COLORS, 10),
    outfit: pick(Object.keys(HUNTER_OUTFITS), 13), outfitColor: pick(OUTFIT_COLORS, 16), pants: pick(PANTS_COLORS, 19),
  };
}
