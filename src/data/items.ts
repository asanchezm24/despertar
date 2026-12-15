import { GEMS } from './gems';

const WEAPON_EFFECT_LABEL: Record<string, string> = { veneno: 'Envenena', quemadura: 'Quema', sangrado: 'Hace sangrar', electrizado: 'Electriza', mojado: 'Moja', congelado: 'Congela', debil: 'Debilita', cegado: 'Ciega', enraizado: 'Enraiza' };
import type { BaseClassId, Rarity, Slot } from '../core/types';

export const RARITY_INFO: Record<Rarity, { name: string; color: string; mul: number; affixes: number }> = {
  comun: { name: 'Común', color: '#b8c4d6', mul: 1, affixes: 0 },
  raro: { name: 'Raro', color: '#4dabff', mul: 1.3, affixes: 1 },
  epico: { name: 'Épico', color: '#b26bff', mul: 1.7, affixes: 2 },
  legendario: { name: 'Legendario', color: '#ffb347', mul: 2.2, affixes: 3 },
  mitico: { name: 'Mítico', color: '#ff4d6d', mul: 2.9, affixes: 4 },
};

export interface EquipBase {
  id: string;
  name: string;
  /** Sustantivo femenino (concordancia de los afijos). */
  fem?: boolean;
  slot: Slot;
  /** Reparto del poder: atk / mag / def (suman ~1). */
  atk: number;
  mag: number;
  def: number;
  /** Clases que lo aprovechan mejor (afecta al botín). */
  for?: BaseClassId[];
}

export const EQUIP_BASES: EquipBase[] = [
  { id: 'espada', name: 'Espada', fem: true, slot: 'arma', atk: 1, mag: 0, def: 0, for: ['guerrero'] },
  { id: 'hacha', name: 'Hacha', fem: true, slot: 'arma', atk: 1.15, mag: 0, def: 0, for: ['guerrero'] },
  { id: 'daga', name: 'Daga', fem: true, slot: 'arma', atk: 0.9, mag: 0, def: 0, for: ['asesino'] },
  { id: 'baculo', name: 'Báculo', slot: 'arma', atk: 0.2, mag: 1, def: 0, for: ['mago', 'invocador'] },
  { id: 'grimorio', name: 'Grimorio', slot: 'arma', atk: 0, mag: 1.1, def: 0, for: ['mago', 'invocador'] },
  { id: 'cetro', name: 'Cetro sagrado', slot: 'arma', atk: 0.3, mag: 0.9, def: 0.1, for: ['sanador'] },
  { id: 'arco', name: 'Arco', slot: 'arma', atk: 1, mag: 0.1, def: 0, for: ['tirador'] },
  { id: 'lanza', name: 'Lanza', fem: true, slot: 'arma', atk: 1.05, mag: 0, def: 0.1 },
  { id: 'cota', name: 'Cota de malla', fem: true, slot: 'armadura', atk: 0, mag: 0, def: 1.1, for: ['guerrero'] },
  { id: 'cuero', name: 'Armadura de cuero', fem: true, slot: 'armadura', atk: 0, mag: 0, def: 0.8, for: ['asesino', 'tirador'] },
  { id: 'tunica', name: 'Túnica rúnica', fem: true, slot: 'armadura', atk: 0, mag: 0.3, def: 0.6, for: ['mago', 'sanador', 'invocador'] },
  { id: 'placas', name: 'Armadura de placas', fem: true, slot: 'armadura', atk: 0, mag: 0, def: 1.35 },
  { id: 'anillo', name: 'Anillo', slot: 'accesorio', atk: 0.2, mag: 0.2, def: 0 },
  { id: 'colgante', name: 'Colgante', slot: 'accesorio', atk: 0, mag: 0.3, def: 0.1 },
  { id: 'brazalete', name: 'Brazalete', slot: 'accesorio', atk: 0.3, mag: 0, def: 0.1 },
  { id: 'pendiente', name: 'Pendiente', slot: 'accesorio', atk: 0.1, mag: 0.1, def: 0.1 },
];

export const ITEM_PREFIXES: Record<Rarity, string[]> = {
  comun: ['de hierro', 'gastado', 'de aprendiz', 'sencillo'],
  raro: ['de acero', 'del cazador', 'reforzado', 'templado'],
  epico: ['de mithril', 'del caballero', 'encantado', 'rúnico'],
  legendario: ['del héroe', 'del dragón', 'astral', 'del rey caído'],
  mitico: ['del Monarca', 'del Gobernante', 'del Abismo', 'primordial'],
};

export interface ConsumableDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  price: number;
  /** Uso: combat | field | both | passive */
  use: 'combat' | 'field' | 'both' | 'passive';
  rarity: Rarity;
}

export const CONSUMABLES: Record<string, ConsumableDef> = {
  pocion_s: { id: 'pocion_s', name: 'Poción pequeña', icon: '🧪', desc: 'Cura un 30 % de vida.', price: 25, use: 'both', rarity: 'comun' },
  pocion_m: { id: 'pocion_m', name: 'Poción', icon: '🧪', desc: 'Cura un 60 % de vida.', price: 60, use: 'both', rarity: 'raro' },
  pocion_l: { id: 'pocion_l', name: 'Poción mayor', icon: '⚗️', desc: 'Cura toda la vida.', price: 140, use: 'both', rarity: 'epico' },
  eter: { id: 'eter', name: 'Éter', icon: '🔷', desc: 'Recupera un 50 % de maná.', price: 45, use: 'both', rarity: 'comun' },
  eter_m: { id: 'eter_m', name: 'Éter concentrado', icon: '🔷', desc: 'Recupera todo el maná.', price: 110, use: 'both', rarity: 'raro' },
  panacea: { id: 'panacea', name: 'Panacea', icon: '🌿', desc: 'Elimina estados negativos y cura un 25 % de vida.', price: 85, use: 'combat', rarity: 'raro' },
  tonico_m: { id: 'tonico_m', name: 'Tónico de élite', icon: '🥤', desc: 'Tus dos próximos entrenamientos dan el doble de experiencia.', price: 120, use: 'field', rarity: 'raro' },
  elixir: { id: 'elixir', name: 'Elixir', icon: '💎', desc: 'Recupera toda la vida y el maná.', price: 260, use: 'both', rarity: 'legendario' },
  antidoto: { id: 'antidoto', name: 'Purificador', icon: '🌿', desc: 'Elimina estados negativos.', price: 30, use: 'combat', rarity: 'comun' },
  pergamino_fuego: { id: 'pergamino_fuego', name: 'Pergamino de llamas', icon: '📜', desc: 'Daño a todos los enemigos.', price: 80, use: 'combat', rarity: 'raro' },
  bomba_humo: { id: 'bomba_humo', name: 'Bomba de humo', icon: '💨', desc: 'Huida garantizada (no sirve contra jefes ni portales rojos).', price: 55, use: 'combat', rarity: 'raro' },
  piedra_retorno: { id: 'piedra_retorno', name: 'Piedra de retorno', icon: '🪨', desc: 'Sales de la mazmorra con lo que llevas (no en portales rojos).', price: 90, use: 'field', rarity: 'raro' },
  llave: { id: 'llave', name: 'Llave de sala secreta', icon: '🗝️', desc: 'Abre salas secretas en las mazmorras.', price: 70, use: 'passive', rarity: 'raro' },
  resurreccion: { id: 'resurreccion', name: 'Pergamino de resurrección', icon: '🪶', desc: 'Si mueres, revives con la mitad de vida (se gasta solo).', price: 400, use: 'passive', rarity: 'legendario' },
  tonico: { id: 'tonico', name: 'Tónico de entrenamiento', icon: '🥤', desc: 'Tu próximo entrenamiento da el doble de experiencia.', price: 50, use: 'field', rarity: 'comun' },
  runa_afinidad: { id: 'runa_afinidad', name: 'Runa elemental', icon: '🔮', desc: 'Despierta una afinidad nueva al azar.', price: 600, use: 'field', rarity: 'mitico' },
  piedra_despertar: { id: 'piedra_despertar', name: 'Piedra del despertar', icon: '💠', desc: '+1 a todos tus stats.', price: 350, use: 'field', rarity: 'epico' },
};

/**
 * Lo que vende la tienda mejora con los días: lo básico desaparece y llega lo bueno, más caro.
 * Tramos: días 1–11, 12–23 y 24 en adelante.
 */
export const SHOP_TIERS: string[][] = [
  ['pocion_s', 'pocion_m', 'pocion_l'],
  ['eter', 'eter_m', 'eter_m'],
  ['antidoto', 'panacea', 'panacea'],
  ['tonico', 'tonico_m', 'tonico_m'],
];

export function shopTier(day: number): number {
  return day >= 24 ? 2 : day >= 12 ? 1 : 0;
}

export const MATERIALS: Record<string, { id: string; name: string; icon: string; desc: string; price: number }> = {
  esencia_e: { id: 'esencia_e', name: 'Esencia menor', icon: '🔹', desc: 'Material de portales E–D.', price: 8 },
  esencia_c: { id: 'esencia_c', name: 'Esencia', icon: '🔷', desc: 'Material de portales C–B.', price: 25 },
  esencia_a: { id: 'esencia_a', name: 'Esencia mayor', icon: '💠', desc: 'Material de portales A–S.', price: 70 },
  nucleo: { id: 'nucleo', name: 'Núcleo de jefe', icon: '🟣', desc: 'Se obtiene de los jefes. Necesario para mejoras altas.', price: 120 },
};

// Gemas de encantamiento (normales y pulidas) como materiales apilables.
for (const [k, gm] of Object.entries(GEMS)) {
  const fx = WEAPON_EFFECT_LABEL[k] ?? k;
  MATERIALS[`gema_${k}`] = { id: `gema_${k}`, name: gm.name, icon: gm.icon, desc: `Encanta en el herrero. Arma: ${fx.toLowerCase()} al golpear${gm.affinity ? ` y afinidad ${gm.affinity}` : ''}. Armadura o accesorio: te protege de ese estado. Tres iguales se pulen.`, price: 45 };
  MATERIALS[`gema_${k}_2`] = { id: `gema_${k}_2`, name: `${gm.name} pulida`, icon: gm.icon, desc: `Como la normal, pero el efecto en el arma es un 60 % más probable y fuerte.`, price: 160 };
}
