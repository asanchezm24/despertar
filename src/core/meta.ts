// Meta-progreso: lo que persiste entre runs.

import type { AffinityId, Meta } from './types';

export function defaultMeta(): Meta {
  return {
    runsFinished: 0,
    wins: 0,
    winsByAffinity: {},
    winStreak: 0,
    alignment: 0,
    codex: { synergies: [], enemies: [], characters: [], classes: [] },
    towerUnlocked: false,
    towerRecord: 0,
    legacyFloor: 0,
    history: [],
    titles: [],
    settings: { sound: true, haptics: true, textSpeed: 18, pixelArt: true },
    threatMax: 0,
    recipes: [],
    weak: {},
    echoes: [],
    daily: null,
    weekly: null,
    achievements: [],
  };
}

type WeeklyRec = NonNullable<Meta['weekly']>;

/** ¿Es `next` mejor récord semanal que `prev`? Ganar vale más; a igualdad, llegar más lejos. */
export function betterWeekly(prev: WeeklyRec | null | undefined, next: WeeklyRec): boolean {
  if (!prev || prev.week !== next.week) return true;
  if (next.result !== prev.result) return next.result === 'win';
  return next.day > prev.day;
}

/** El mejor de dos récords semanales (para importar copias sin perder el récord). */
export function bestWeekly(a: WeeklyRec | null | undefined, b: WeeklyRec | null | undefined): WeeklyRec | null {
  if (!a) return b ?? null;
  if (!b) return a;
  if (a.week !== b.week) return a.week > b.week ? a : b;
  return betterWeekly(a, b) ? b : a;
}

/** Completa un meta guardado con los campos nuevos de versiones posteriores. */
export function normalizeMeta(m: Meta | null): Meta {
  if (!m) return defaultMeta();
  // Rellena campos nuevos si el guardado es de una versión anterior compatible.
  const d = defaultMeta();
  return { ...d, ...m, codex: { ...d.codex, ...m.codex }, settings: { ...d.settings, ...m.settings }, weak: { ...(m.weak ?? {}) } };
}


/** Runs jugadas hasta el final (las abandonadas no cuentan para desbloquear nada). */
export function playedRuns(m: Meta): number {
  return m.runsFinished - (m.abandons ?? 0);
}

/** Runs terminadas necesarias para desbloquear la Torre. */
export const TOWER_UNLOCK_RUNS = 10;

/** Probabilidad base (0–1) de despertar Monarca/Fragmento por victorias con la afinidad. */
export function baseAwakeningChance(wins: number): number {
  const table = [0, 0.03, 0.05, 0.08, 0.11, 0.15, 0.18, 0.21, 0.25];
  return table[Math.min(wins, table.length - 1)];
}

export function streakBonus(streak: number): number {
  return Math.min(10, streak) * 0.01;
}

/** Bonos del Legado de la Torre según el piso alcanzado en el último intento. */
export function legacy(floor: number) {
  return {
    rareItem: floor >= 10,
    extraSlot: floor >= 20,
    lootBonus: floor >= 30 ? 0.05 : 0,
    relicChoice: floor >= 40,
    rankBoost: floor >= 50,
    extraClass: floor >= 60,
    fusionBonus: floor >= 70 ? 0.01 : 0,
    awakeningBonus: floor >= 80 ? 0.03 : 0,
    secondAffinity: floor >= 90,
    mythic: floor >= 100,
  };
}

export const LEGACY_TABLE: [number, string][] = [
  [10, 'Empiezas con 1 objeto Raro'],
  [20, '+1 hueco de consumibles'],
  [30, '+5 % de rareza de botín'],
  [40, 'Eliges 1 de 3 reliquias iniciales'],
  [50, 'Mejor tirada de rango inicial'],
  [60, '+1 clase ofrecida en el cambio de clase'],
  [70, '+1 % de probabilidad de fusión'],
  [80, '+3 % de probabilidad de Monarca/Fragmento'],
  [90, 'Empiezas con una segunda afinidad'],
  [100, 'Objeto Mítico + tirada extra de despertar'],
];

export function startAwakeningChance(meta: Meta, aff: AffinityId): number {
  const wins = meta.winsByAffinity[aff] ?? 0;
  const lg = legacy(meta.legacyFloor);
  return baseAwakeningChance(wins) * 0.5 + streakBonus(meta.winStreak) * 0.5 + lg.awakeningBonus;
}
