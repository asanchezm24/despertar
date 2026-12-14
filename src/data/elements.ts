// Tabla elemental e identidad de cada afinidad en combate.
//
// Ciclo: agua > fuego > hielo > viento > tierra > rayo > agua; luz y sombra se vencen entre sí.
// - Golpear la debilidad de un enemigo: ×1,5 y baja su guardia.
// - Golpear su mismo elemento: ×0,6 (lo resiste). Golpear al que te vence: ×0,8.
// - Un enemigo cuyo elemento vence a tu afinidad principal te hace +25 %.

import type { AffinityId } from '../core/types';

export const BEATS: Record<AffinityId, AffinityId> = {
  agua: 'fuego', fuego: 'hielo', hielo: 'viento', viento: 'tierra', tierra: 'rayo', rayo: 'agua', luz: 'sombra', sombra: 'luz',
};

export const ELEMENTS = Object.keys(BEATS) as AffinityId[];

/** Elementos que vencen a `def` (su debilidad). */
export function weaknessesOf(def: AffinityId): AffinityId[] {
  return ELEMENTS.filter((a) => BEATS[a] === def);
}

/** Multiplicador de un ataque de elemento `atk` contra un defensor de elemento `def`. */
export function elementMul(atk: AffinityId | undefined, def: AffinityId | undefined): number {
  if (!atk || !def) return 1;
  if (BEATS[atk] === def) return 1.5;
  if (atk === def) return 0.6;
  if (BEATS[def] === atk) return 0.8;
  return 1;
}

/** Multiplicador cuando un enemigo golpea al jugador según su afinidad principal (más suave). */
export function elementMulVsPlayer(atk: AffinityId | undefined, playerAff: AffinityId): number {
  if (!atk) return 1;
  if (BEATS[atk] === playerAff) return 1.25;
  if (atk === playerAff) return 0.75;
  return 1;
}

/** Elemento de un ataque a partir de sus etiquetas (la primera afinidad que aparezca). */
export function skillElement(tags: string[]): AffinityId | undefined {
  return ELEMENTS.find((a) => tags.includes(a));
}

/** Cómo juega cada afinidad: lo que la hace distinta en combate. */
export interface AffinityIdentity {
  /** Multiplicador de velocidad (orden de turnos). */
  speed: number;
  /** Bono de daño aditivo con todos tus ataques (puede ser negativo). */
  dmg: number;
  /** Fuerte en / floja en (para la ficha y el cambio de clase). */
  strong: string;
  weak: string;
  /** Qué carencia de la afinidad cubre cada tipo de clase. */
  lacks: 'golpe' | 'defensa' | 'directo' | 'velocidad' | 'vida' | 'arranque' | 'bruto' | 'grupos';
}

export const IDENTITY: Record<AffinityId, AffinityIdentity> = {
  rayo: { speed: 1.3, dmg: -0.1, strong: 'velocidad, golpes en cadena y parálisis', weak: 'daño por golpe bajo', lacks: 'golpe' },
  fuego: { speed: 1, dmg: 0.2, strong: 'daño bruto y quemaduras que se acumulan', weak: 'defensa nula; lo más fuerte te quema', lacks: 'defensa' },
  agua: { speed: 1, dmg: -0.1, strong: 'control, combinaciones y curación', weak: 'daño directo', lacks: 'directo' },
  tierra: { speed: 0.8, dmg: 0.05, strong: 'aguante, escudos y romper guardias', weak: 'actúa el último', lacks: 'velocidad' },
  viento: { speed: 1.15, dmg: 0, strong: 'muchos golpes, evasión y quitar escudos', weak: 'poca vida', lacks: 'vida' },
  hielo: { speed: 0.95, dmg: 0, strong: 'congelación acumulativa: control de jefes', weak: 'arranque lento', lacks: 'arranque' },
  luz: { speed: 1, dmg: -0.1, strong: 'curar, purgar y castigar a no-muertos y demonios', weak: 'daño bruto bajo', lacks: 'bruto' },
  sombra: { speed: 1.05, dmg: 0, strong: 'robo de vida, debilitar y sigilo en duelos', weak: 'grupos grandes', lacks: 'grupos' },
};

/** Texto de la carencia y las clases que la cubren. */
export const LACK_INFO: Record<AffinityIdentity['lacks'], { text: string; classes: string[] }> = {
  golpe: { text: 'tu daño por golpe es bajo', classes: ['asesino', 'guerrero', 'tirador'] },
  defensa: { text: 'aguantas poco', classes: ['guerrero', 'sanador'] },
  directo: { text: 'te cuesta hacer daño directo', classes: ['mago', 'asesino', 'tirador'] },
  velocidad: { text: 'actúas el último', classes: ['asesino', 'tirador'] },
  vida: { text: 'tienes poca vida', classes: ['guerrero', 'sanador'] },
  arranque: { text: 'los combates te empiezan lentos', classes: ['mago', 'tirador'] },
  bruto: { text: 'tu daño bruto es bajo', classes: ['mago', 'guerrero', 'asesino'] },
  grupos: { text: 'sufres contra grupos', classes: ['mago', 'invocador'] },
};

/** Etiquetas de criatura que la luz castiga el doble. */
export const HOLY_BANE = ['nomuerto', 'demonio', 'estelar'];
