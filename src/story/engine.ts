// Motor del modo historia: escenas en orden, decisiones, combates fijos y descansos.
// La partida es un RunState con `story`, así que combate, equipo y ficha son los del juego.
// Perder un combate nunca termina la partida: se repite ese combate.

import { startCombat } from '../core/combat';
import { Game } from '../core/game';
import { makeConsumable, makeEquipment } from '../core/loot';
import { normalizeMeta } from '../core/meta';
import { Rng } from '../core/rng';
import { STAT_KEYS, type CombatState, type Meta, type Player, type RunState, type StatKey, type StoryEnd, type StoryState } from '../core/types';
import { ADRI_PORTRAIT } from '../data/art';
import type { HunterLook } from '../data/pixel';
import { CAST, cast, type CastDef, type CastId } from './cast';
import { CHAPTER_1 } from './chapter1';
import { CHAPTER_2 } from './chapter2';
import type { Chapter, Choice, Fx, Line, StoryNode } from './types';

export const CHAPTERS: Chapter[] = [CHAPTER_1, CHAPTER_2];
const BY_ID: Record<string, Chapter> = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));

export const POINTS_PER_LEVEL = 5;

export function chapterOf(s: StoryState): Chapter {
  return BY_ID[s.chapter];
}

export function storyOf(g: Game): StoryState {
  return g.run.story!;
}

export function nodeOf(g: Game): StoryNode {
  const s = storyOf(g);
  return chapterOf(s).nodes[s.node];
}

/** Líneas visibles de la escena actual (según lo decidido antes). */
export function linesOf(g: Game): Line[] {
  const n = nodeOf(g);
  return n.t === 'talk' ? n.lines.filter((l) => !l.if || l.if(storyOf(g))) : [];
}

/**
 * Meta propio de la historia: comparte los ajustes con el perfil, pero no su legado,
 * sus récords ni su códice.
 */
export function openStory(run: RunState, profile: Meta): Game {
  const meta = normalizeMeta(null);
  meta.settings = profile.settings;
  meta.weak = run.story!.weak;
  return new Game(run, meta);
}

/** Protagonista elegido por el jugador: nombre, retrato y aspecto. */
export interface Hero { name: string; portrait: number; look: HunterLook }

export const defaultHero = (): Hero => ({ name: CAST.adri.name, portrait: ADRI_PORTRAIT, look: { ...CAST.adri.look } });

/** Sustituye {yo}, {formal} y {sync} en los textos del guion. */
export function say(g: Game, text: string): string {
  if (!text.includes('{')) return text;
  const name = g.p.name;
  return text
    .replaceAll('{yo}', name)
    .replaceAll('{formal}', name === 'Adri' ? 'Adrián' : name)
    .replaceAll('{sync}', storyOf(g).sync.toFixed(1).replace('.', ','));
}

function freshPlayer(rng: Rng): Player {
  return {
    name: CAST.adri.name, portrait: ADRI_PORTRAIT, look: CAST.adri.look, level: 1, exp: 0, rank: 'E',
    stats: { fue: 10, agi: 13, vit: 9, int: 11, per: 12 },
    tempMods: [], hp: 1, mp: 1, classId: null,
    inclination: { guerrero: 0, asesino: 10, mago: 0, sanador: 0, tirador: 0, invocador: 0 },
    affinities: ['rayo'], primaryAffinity: 'rayo', mastery: {}, awakening: null,
    skills: ['atacar', 'a_punalada', 'patada_baja'],
    equipment: {
      arma: { ...makeEquipment(rng, 'h1', 1, 'comun', { slot: 'arma', baseId: 'daga' }), bonus: {}, extras: {}, effect: undefined },
    },
    bag: [makeConsumable('h2', 'pocion_s', 3)],
    gold: 0, consumableSlots: 6, shadows: [],
  };
}

interface StoryOpts { seed?: number; hero?: Hero; from?: StoryEnd }

/** Empieza un capítulo. Si continúa otro, parte de cómo acabó (`from`) o del punto por defecto. */
export function newStory(chapter: string, diff: StoryState['diff'], profile: Meta, { seed = Rng.newSeed(), hero, from }: StoryOpts = {}): Game {
  const ch = BY_ID[chapter];
  const rng = new Rng(seed);
  const prev = ch.after && from ? structuredClone(from) : null;
  const player: Player = prev?.player ?? freshPlayer(rng);
  if (hero) Object.assign(player, { name: hero.name.trim() || CAST.adri.name, portrait: hero.portrait, look: { ...hero.look } });
  const old = prev?.story;
  const run: RunState = {
    id: `story-${Date.now()}`, seed: rng.seed, day: 1, maxDays: 1, player, companions: [], alignment: 0, resonance: 0, flags: {},
    phase: 'story', dayOptions: [], usedToday: [], quest: null, dungeon: null, combat: null, tower: null, queue: [],
    counters: { kills: 0, portals: 0, bosses: 0, questsDone: 0, days0: 0 }, synergiesFound: [], charactersMet: [],
    legacyFloor: 0, uidCounter: 10, buffs: {}, masteryRolled: [], megaChecks: 0,
    story: {
      chapter, node: ch.start, line: 0, diff, sync: old?.sync ?? 0, trust: old?.trust ?? {}, flags: old?.flags ?? {},
      points: old?.points ?? 0, seen: [], tries: 0, losses: 0, weak: old?.weak ?? {},
    },
  };
  const g = openStory(run, profile);
  // Los objetos del capítulo anterior conservan su uid: los nuevos no pueden repetirlo.
  if (prev) run.uidCounter = 1000 * ch.n;
  if (ch.after && !prev && ch.preset) {
    applyFx(g, ch.preset);
    for (const f of ch.preset.flags ?? []) run.story!.flags[f] = 1;
  }
  g.fullHeal();
  goTo(g, ch.start);
  return g;
}

function applyFx(g: Game, fx: Fx | undefined): void {
  if (!fx) return;
  const s = storyOf(g);
  const p = g.p;
  if (fx.stats) p.stats = { ...fx.stats };
  if (fx.level && fx.level > p.level) {
    s.points += (fx.level - p.level) * POINTS_PER_LEVEL;
    p.level = fx.level;
  }
  for (const id of fx.learn ?? []) g.learnSkill(id, 'patada_baja'); // si no cabe, deja sitio la más básica
  for (const [id, qty] of fx.items ?? []) g.addItem(makeConsumable(g.uid('i'), id, qty), true);
  if (fx.points) s.points += fx.points;
  if (fx.equip) {
    const e = fx.equip;
    const item = makeEquipment(new Rng(7), g.uid('i'), e.level, e.rarity, { slot: 'arma', baseId: e.base });
    p.equipment.arma = { ...item, name: e.name, bonus: e.bonus ?? {}, extras: {}, effect: e.effect, tag: e.tag };
  }
  if (fx.sync) s.sync = Math.max(0.5, Math.round((s.sync + fx.sync) * 10) / 10);
  for (const [k, v] of Object.entries(fx.trust ?? {})) s.trust[k] = (s.trust[k] ?? 0) + (v ?? 0);
  if (fx.flag) s.flags[fx.flag] = 1;
  if (fx.breakWeapon) delete p.equipment.arma;
  if (fx.heal) {
    const d = g.d;
    p.hp = Math.max(p.hp, Math.round(d.maxHp * fx.heal));
    p.mp = Math.max(p.mp, Math.round(d.maxMp * fx.heal));
  }
}

export function goTo(g: Game, id: string): void {
  const s = storyOf(g);
  const n = chapterOf(s).nodes[id];
  if (!n) throw new Error(`Escena desconocida: ${s.chapter}/${id}`);
  s.node = id;
  s.line = 0;
  s.tries = 0;
  if (n.bg) s.bg = n.bg;
  applyFx(g, n.enter);
  if (n.t === 'end') s.done = true;
}

function follow(g: Game, next: string | ((s: StoryState) => string)): void {
  goTo(g, typeof next === 'string' ? next : next(storyOf(g)));
}

/** Avanza una línea; al acabar la escena pasa a la siguiente (o espera la decisión). */
export function advance(g: Game, all = false): void {
  const s = storyOf(g);
  const n = nodeOf(g);
  if (n.t !== 'talk') return;
  const last = linesOf(g).length - 1;
  if (s.line < last) { s.line = all ? last : s.line + 1; if (!all || n.choices) return; }
  if (n.next) follow(g, n.next);
}

export function choose(g: Game, c: Choice): void {
  applyFx(g, c.fx);
  goTo(g, c.to);
}

/** Deja el descanso o el reparto de puntos. */
export function leave(g: Game): void {
  const n = nodeOf(g);
  if (n.t === 'rest' || n.t === 'stats') follow(g, n.next);
}

export function visit(g: Game, to: string): void {
  const s = storyOf(g);
  if (!s.seen.includes(to)) s.seen.push(to);
  goTo(g, to);
}

export function spendPoint(g: Game, k: StatKey): void {
  const s = storyOf(g);
  if (s.points <= 0 || !STAT_KEYS.includes(k)) return;
  const before = g.d;
  s.points--;
  g.addStats({ [k]: 1 });
  // Lo que crece el máximo se suma a lo que tienes.
  g.p.hp += Math.max(0, g.d.maxHp - before.maxHp);
  g.p.mp += Math.max(0, g.d.maxMp - before.maxMp);
}

/** Ficha de un personaje en este capítulo (rango y nivel cambian con la historia). */
export function member(s: StoryState, id: CastId): CastDef {
  const c = cast(id);
  const up = chapterOf(s).crew?.[id];
  if (!up) return c;
  return { ...c, role: up.role ?? c.role, fighter: c.fighter && { ...c.fighter, rank: up.rank ?? c.fighter.rank, level: up.level ?? c.fighter.level } };
}

export function beginFight(g: Game): void {
  const s = storyOf(g);
  const n = nodeOf(g);
  if (n.t !== 'fight' || g.run.combat) return;
  s.check = structuredClone(g.p);
  g.run.companions = n.allies(s).map((id) => {
    const c = member(s, id);
    const f = c.fighter!;
    return g.makeCompanion(f.cls, f.rank, f.level, c.name, { stance: f.stance });
  });
  // Los combates que corta el guion no se pueden perder: no hace falta suavizarlos.
  const mul = s.diff === 'historia' && !n.cut ? 0.6 : 1;
  startCombat(g, n.enemies(s).map((e) => ({ ...e, mul: (e.mul ?? 1) * mul })), { type: 'story' }, false);
  const c = g.run.combat!;
  if (n.status) for (const e of c.enemies) e.statuses.push({ id: n.status, turns: 99, power: 0 });
  const shield = n.shield?.(s) ?? 0;
  if (shield) for (const a of c.allies) a.statuses.push({ id: 'escudo', turns: 4, power: Math.round(a.maxHp * shield) });
  if (n.hesitate) c.mods.hesitate = s.diff === 'historia' ? n.hesitate / 2 : n.hesitate;
  if (n.cut) c.mods.cutTurn = n.cut;
}

/** Fin de un combate de historia (lo llama finishCombat). */
export function finishStoryFight(g: Game, combat: CombatState): void {
  const s = storyOf(g);
  g.run.combat = null;
  g.run.phase = 'story';
  g.run.companions = [];
  if (combat.finished !== 'win') {
    if (s.check) g.run.player = s.check;
    s.check = undefined;
    g.run.queue = [];
    s.tries++;
    s.losses++;
    return;
  }
  s.check = undefined;
  const n = nodeOf(g);
  if (n.t !== 'fight') return;
  g.heal(0.25, 0.4);
  follow(g, n.next);
}
