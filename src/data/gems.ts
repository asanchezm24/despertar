// Gemas de encantamiento. En el herrero:
// - En el ARMA, la gema le da su efecto al golpear (y su afinidad si es elemental).
// - En la ARMADURA o un ACCESORIO, te protege de ese estado.
// - Tres gemas iguales se pulen en una gema pulida (efecto más fuerte).

import type { AffinityId, StatusId } from '../core/types';

export interface GemDef {
  /** Clave de WEAPON_EFFECTS que da al arma. */
  effect: string;
  name: string;
  icon: string;
  /** Afinidad que da al arma (las gemas de estado no tienen). */
  affinity?: AffinityId;
  /** Estados de los que protege en armadura o accesorio. */
  ward: StatusId[];
}

export const GEMS: Record<string, GemDef> = {
  veneno: { effect: 'veneno', name: 'Gema venenosa', icon: '🟢', ward: ['veneno'] },
  quemadura: { effect: 'quemadura', name: 'Gema ígnea', icon: '🔴', affinity: 'fuego', ward: ['quemadura'] },
  mojado: { effect: 'mojado', name: 'Gema de marea', icon: '🔵', affinity: 'agua', ward: ['mojado'] },
  electrizado: { effect: 'electrizado', name: 'Gema voltaica', icon: '🟡', affinity: 'rayo', ward: ['electrizado', 'paralizado'] },
  enraizado: { effect: 'enraizado', name: 'Gema de raíz', icon: '🟤', affinity: 'tierra', ward: ['enraizado'] },
  sangrado: { effect: 'sangrado', name: 'Gema del vendaval', icon: '⚪', affinity: 'viento', ward: ['sangrado'] },
  congelado: { effect: 'congelado', name: 'Gema gélida', icon: '🧊', affinity: 'hielo', ward: ['congelado', 'escarcha'] },
  cegado: { effect: 'cegado', name: 'Gema radiante', icon: '✨', affinity: 'luz', ward: ['cegado'] },
  debil: { effect: 'debil', name: 'Gema sombría', icon: '🟣', affinity: 'sombra', ward: ['debil', 'marca'] },
};

export const GEM_IDS = Object.keys(GEMS);

/** Id del material: gema_<efecto> (normal) o gema_<efecto>_2 (pulida). */
export function gemItemId(effect: string, polished = false): string {
  return `gema_${effect}${polished ? '_2' : ''}`;
}

export function parseGem(id: string): { effect: string; lv: number } | null {
  const m = /^gema_([a-z]+)(_2)?$/.exec(id);
  return m && GEMS[m[1]] ? { effect: m[1], lv: m[2] ? 2 : 1 } : null;
}

/** Multiplicador de probabilidad y potencia del efecto según el nivel de la gema. */
export const GEM_LV_MUL = [1, 1, 1.6];
