import { CLASSES, NO_CLASS_GROWTH } from '../data/classes';
import { activePerks, weaponExpertise } from '../data/progression';
import { RANKS, STAT_KEYS, type Equipment, type Player, type Rank, type StatKey, type Stats } from './types';

export const STAT_NAMES: Record<StatKey, string> = {
  fue: 'Fuerza',
  agi: 'Agilidad',
  int: 'Inteligencia',
  vit: 'Vitalidad',
  per: 'Percepción',
};

export const rankIndex = (r: Rank) => RANKS.indexOf(r);
export const rankAt = (i: number): Rank => RANKS[Math.max(0, Math.min(RANKS.length - 1, i))];

/** Bono de stats por rango (al empezar y al subir de rango). */
export const RANK_STAT_BONUS = [0, 6, 14, 24, 36, 50];

/** Experiencia necesaria para pasar del nivel L al L+1. */
export function expToNext(level: number): number {
  return Math.round(28 * Math.pow(level, 1.45) + 20);
}

/** Nivel mínimo para presentarse al examen de cada rango. */
export const RANK_EXAM_LEVEL: Record<Rank, number> = { E: 0, D: 7, C: 14, B: 21, A: 28, S: 36 };

export function equippedItems(p: Player): Equipment[] {
  return Object.values(p.equipment).filter((e): e is Equipment => !!e);
}

/** Stats totales: base + equipo + modificadores temporales. */
export function totalStats(p: Player): Stats {
  const s: Stats = { ...p.stats };
  for (const e of equippedItems(p)) {
    for (const k of STAT_KEYS) s[k] += e.bonus[k] ?? 0;
  }
  for (const m of p.tempMods) s[m.stat] += m.amount;
  for (const k of STAT_KEYS) s[k] = Math.max(1, s[k]);
  return s;
}

export function extra(p: Player, key: keyof Equipment['extras']): number {
  return equippedItems(p).reduce((sum, e) => sum + (e.extras[key] ?? 0), 0);
}

export interface Derived {
  maxHp: number;
  maxMp: number;
  atk: number;
  mag: number;
  def: number;
  crit: number;
  evasion: number;
  agi: number;
}

export function derived(p: Player): Derived {
  const s = totalStats(p);
  const eq = equippedItems(p);
  const plusMul = (e: Equipment) => 1 + 0.12 * e.plus;
  const wAtk = eq.reduce((n, e) => n + e.atk * plusMul(e), 0);
  const wMag = eq.reduce((n, e) => n + e.mag * plusMul(e), 0);
  const wDef = eq.reduce((n, e) => n + e.def * plusMul(e), 0);
  const cls = p.classId ? CLASSES[p.classId] : null;
  const awakened = p.awakening || p.sacrifice ? 1.1 : 1;
  const avatar = cls?.passive === 'avatar' ? 1.2 : 1;

  let maxHp = (60 + s.vit * 9 + p.level * 6) * (1 + extra(p, 'vida') / 100);
  if (cls?.passive === 'aguante') maxHp *= 1.15;
  if (cls?.passive === 'coloso') maxHp *= 1.3;
  const bl = p.blessings ?? [];
  if (bl.includes('b_baek_bestia')) maxHp *= 1.1;
  if (bl.includes('w_cristal')) maxHp *= 0.7;
  if (bl.includes('d_gremio_cazadores')) maxHp *= 1.1;
  if (p.primaryAffinity === 'viento') maxHp *= 0.9; // poca vida
  if (p.primaryAffinity === 'tierra') maxHp *= 1.08;
  maxHp *= 1 - Math.min(0.4, (p.stardust ?? 0) * 0.05); // el polvo estelar consume el cuerpo
  const defMul = p.primaryAffinity === 'fuego' ? 0.85 : 1; // el fuego no se defiende
  const maxMp = (24 + s.int * 3 + p.level * 2) * (1 + extra(p, 'mana') / 100) * (bl.includes('b_choi_mana') ? 1.15 : 1) * ((p.traits ?? []).includes('agotado') ? 0.85 : 1);
  return {
    maxHp: Math.round(maxHp * avatar),
    maxMp: Math.round(maxMp),
    atk: Math.round((s.fue * 2 + s.agi * 0.5 + wAtk) * awakened * avatar),
    mag: Math.round((s.int * 2 + s.per * 0.5 + wMag) * awakened * avatar),
    def: Math.round((s.vit * 0.7 + s.fue * 0.2 + wDef) * avatar * defMul),
    crit: Math.min(80, 5 + s.agi * 0.35 + s.per * 0.25 + extra(p, 'crit') + (cls?.passive === 'letal' || cls?.passive === 'colmillos' ? 10 : 0) + (p.primaryAffinity === 'rayo' ? 10 : 0) + weaponCrit(p) + (bl.includes('b_baek_garras') ? 8 : 0)),
    evasion: Math.min(45, 2 + s.agi * 0.3 + extra(p, 'evasion') + (p.primaryAffinity === 'viento' ? 8 : 0) + (perkIds(s).has('reflejos') ? 5 : 0) + (bl.includes('b_cha_aroma') ? 8 : 0) - ((p.traits ?? []).includes('paranoia') ? 8 : 0)),
    agi: s.agi,
  };
}

export function perkIds(s: Stats): Set<string> {
  return new Set(activePerks(s).map((x) => x.id));
}

function weaponCrit(p: Player): number {
  const w = p.equipment.arma;
  return w ? (weaponExpertise(p.weaponKills?.[w.baseId] ?? 0)?.crit ?? 0) : 0;
}

/** Reparte n puntos de stat según un reparto de pesos. Devuelve lo ganado. */
export function distribute(
  weights: Partial<Record<StatKey, number>>,
  points: number,
  rnd: () => number,
): Partial<Stats> {
  const gained: Partial<Stats> = {};
  const entries = STAT_KEYS.map((k) => [k, weights[k] ?? 0] as const).filter(([, w]) => w > 0);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  for (let i = 0; i < points; i++) {
    let r = rnd() * total;
    for (const [k, w] of entries) {
      r -= w;
      if (r < 0) {
        gained[k] = (gained[k] ?? 0) + 1;
        break;
      }
    }
  }
  return gained;
}

export function growthWeights(p: Player): Partial<Record<StatKey, number>> {
  if (p.classId) return CLASSES[p.classId].growth;
  // Sin clase: según la inclinación más alta, suavizado.
  return NO_CLASS_GROWTH;
}

/** Puntos de stat por nivel. */
export function pointsPerLevel(p: Player): number {
  let n = 4;
  if (p.awakening || p.sacrifice) n += 2;
  if (p.awakening?.mega) n += 1;
  if (p.classId && CLASSES[p.classId].kind !== 'base') n += 1;
  return n;
}

export function formatStats(s: Partial<Stats>): string {
  return STAT_KEYS.filter((k) => s[k])
    .map((k) => `${s[k]! > 0 ? '+' : ''}${s[k]} ${k.toUpperCase()}`)
    .join(', ');
}
