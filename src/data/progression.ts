// Progresión dentro de la run: pasivas innatas de afinidad, umbrales de atributos,
// maestría de ataques por uso, evolución de ataques, dominio de afinidad y de armas.

import type { AffinityId, StatKey, Stats, StatusId } from '../core/types';

// ===== Pasiva innata de la afinidad principal =====
export interface AffinityPassive {
  name: string;
  desc: string;
}

export const AFFINITY_PASSIVES: Record<AffinityId, AffinityPassive> = {
  fuego: { name: 'Ímpetu ígneo', desc: '+15 % de daño con todos tus ataques y quemaduras un 50 % más fuertes.' },
  agua: { name: 'Corriente', desc: 'Curas un 20 % más y los enemigos mojados reciben un 10 % más de daño.' },
  rayo: { name: 'Chispa', desc: '+10 % de probabilidad de crítico.' },
  tierra: { name: 'Raíces firmes', desc: 'Recibes un 12 % menos de daño.' },
  viento: { name: 'Pies ligeros', desc: '+8 % de evasión y +10 % de daño con golpes múltiples.' },
  hielo: { name: 'Frío intenso', desc: 'Los enemigos congelados reciben un 25 % más de daño.' },
  luz: { name: 'Fe', desc: 'Curas un 20 % más y haces un 8 % más de daño por cada estado del enemigo (máx. +24 %).' },
  sombra: { name: 'Hambre', desc: 'Robas un 8 % del daño que haces como vida.' },
};

// ===== Umbrales de atributos =====
export interface StatPerk {
  id: string;
  name: string;
  desc: string;
  req: Partial<Stats>;
}

export const STAT_PERKS: StatPerk[] = [
  { id: 'piel_acero', name: 'Piel de acero', desc: 'Recibes un 8 % menos de daño.', req: { fue: 34, vit: 38 } },
  { id: 'brazo_pesado', name: 'Brazo pesado', desc: '+10 % de daño físico.', req: { fue: 40 } },
  { id: 'reflejos', name: 'Reflejos', desc: '+5 % de evasión.', req: { agi: 36 } },
  { id: 'doble_paso', name: 'Doble paso', desc: '10 % de probabilidad de dar un ataque básico extra.', req: { agi: 45 } },
  { id: 'flujo_mana', name: 'Flujo de maná', desc: 'Recuperas un 3 % más de maná cada turno.', req: { int: 45 } },
  { id: 'mente_clara', name: 'Mente clara', desc: '+10 % de probabilidad de aplicar estados.', req: { int: 36, per: 34 } },
  { id: 'ojo_critico', name: 'Ojo crítico', desc: 'Tus críticos hacen ×1,95 en vez de ×1,75.', req: { per: 42 } },
  { id: 'regeneracion', name: 'Regeneración', desc: 'Recuperas un 2 % de vida cada turno.', req: { vit: 48 } },
];

export function activePerks(s: Stats): StatPerk[] {
  return STAT_PERKS.filter((p) => (Object.entries(p.req) as [StatKey, number][]).every(([k, v]) => s[k] >= v));
}

// ===== Maestría de ataques por uso =====
export const SKILL_MASTERY_USES = [8, 20, 40];
export const SKILL_MASTERY_TEXT = [
  'Nivel 1: +10 % de daño o curación.',
  'Nivel 2: +12 % de probabilidad de estado y −1 de maná.',
  'Nivel 3: +10 % más de daño y +10 % de crítico.',
];

export function skillMasteryLevel(uses: number): number {
  return SKILL_MASTERY_USES.filter((u) => uses >= u).length;
}

/** Un ataque por afinidad evoluciona al llegar a maestría 3. */
export const EVOLUTIONS: Record<string, string> = {
  f_bola: 'f_bola_ev',
  a_chorro: 'a_chorro_ev',
  r_chispa: 'r_chispa_ev',
  t_roca: 't_roca_ev',
  v_cuchilla: 'v_cuchilla_ev',
  h_lanza: 'h_lanza_ev',
  l_rayo: 'l_rayo_ev',
  s_garra: 's_garra_ev',
  a_punalada: 'a_punalada_ev',
  t_disparo: 't_disparo_ev',
  m_misil: 'm_misil_ev',
  g_tajo: 'g_tajo_ev',
};

// ===== Dominio de afinidad =====
export const AFFINITY_DOMAIN = [
  { at: 30, mul: 1.1, text: '+10 % de daño con ataques de esta afinidad' },
  { at: 60, mul: 1.2, text: '+20 % de daño con ataques de esta afinidad' },
];

export function affinityDomainMul(mastery: number): number {
  let m = 1;
  for (const t of AFFINITY_DOMAIN) if (mastery >= t.at) m = t.mul;
  return m;
}

// ===== Dominio de armas =====
export const WEAPON_GROUPS: Record<string, { name: string; plural: string }> = {
  espada: { name: 'Espada', plural: 'espadas' },
  hacha: { name: 'Hacha', plural: 'hachas' },
  daga: { name: 'Daga', plural: 'dagas' },
  baculo: { name: 'Báculo', plural: 'báculos' },
  grimorio: { name: 'Grimorio', plural: 'grimorios' },
  cetro: { name: 'Cetro', plural: 'cetros' },
  arco: { name: 'Arco', plural: 'arcos' },
  lanza: { name: 'Lanza', plural: 'lanzas' },
};

export const WEAPON_EXPERTISE = [
  { at: 20, dmg: 1.08, crit: 3, title: 'Iniciado' },
  { at: 50, dmg: 1.16, crit: 6, title: 'Experto' },
];

export function weaponExpertise(kills: number): { dmg: number; crit: number; title: string } | null {
  let r: (typeof WEAPON_EXPERTISE)[number] | null = null;
  for (const t of WEAPON_EXPERTISE) if (kills >= t.at) r = t;
  return r;
}

// ===== Efectos de arma =====
export const WEAPON_EFFECTS: Record<string, { status: StatusId; chance: number; turns: number; power: number; adj: string; label: string }> = {
  veneno: { status: 'veneno', chance: 0.3, turns: 3, power: 0.2, adj: 'venenoso', label: 'Envenena' },
  quemadura: { status: 'quemadura', chance: 0.3, turns: 2, power: 0.2, adj: 'ígneo', label: 'Quema' },
  sangrado: { status: 'sangrado', chance: 0.3, turns: 3, power: 0.18, adj: 'dentado', label: 'Hace sangrar' },
  electrizado: { status: 'electrizado', chance: 0.3, turns: 2, power: 0.15, adj: 'voltaico', label: 'Electriza' },
  mojado: { status: 'mojado', chance: 0.4, turns: 2, power: 0, adj: 'de marea', label: 'Moja' },
  congelado: { status: 'congelado', chance: 0.12, turns: 1, power: 0, adj: 'gélido', label: 'Congela' },
  debil: { status: 'debil', chance: 0.25, turns: 2, power: 0, adj: 'sombrío', label: 'Debilita' },
  cegado: { status: 'cegado', chance: 0.2, turns: 1, power: 0, adj: 'radiante', label: 'Ciega' },
  enraizado: { status: 'enraizado', chance: 0.2, turns: 1, power: 0, adj: 'de raíz', label: 'Enraiza' },
};

/** Efecto natural de cada afinidad de equipo. */
export const TAG_EFFECT: Record<string, string> = {
  fuego: 'quemadura', agua: 'mojado', rayo: 'electrizado', tierra: 'enraizado',
  viento: 'sangrado', hielo: 'congelado', luz: 'cegado', sombra: 'debil',
};
