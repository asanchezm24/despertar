// Combate por turnos. Opera sobre run.combat (serializable).

import { AFFIXES, BOSSES, BOSS_KITS, ENEMIES, ENEMY_SKILLS, HUNTER_AFF_SKILL, HUNTER_ART, HUNTER_CLASS_SKILLS, SHADOW_RANKS, SUMMONS, enemyDef, shadowFor, shadowRank, type EnemyDef } from '../data/enemies';
import { GEMS, GEM_LV_MUL } from '../data/gems';
import { HOLY_BANE, IDENTITY, elementMul, elementMulVsPlayer, skillElement } from '../data/elements';
import { THEME_BY_ID } from '../data/themes';
import { activeMastery, sumMastery } from '../data/mastery';
import { hasTier } from '../data/classes';
import { SKILLS, type SkillDef, type StatusApply } from '../data/skills';
import { SYNERGIES, SYNERGY_BY_ID, type SynergyApi, type StartApi } from '../data/synergies';
import { CLASSES } from '../data/classes';
import { CONSUMABLES } from '../data/items';
import { awakeningFor } from '../data/affinities';
import { finishStoryFight } from '../story/engine';
import { EVENTS } from '../data/events';
import type { Game } from './game';
import { rankIndex, extra, perkIds, totalStats } from './player';
import { EVOLUTIONS, SKILL_MASTERY_USES, WEAPON_EFFECTS, WEAPON_GROUPS, WEAPON_EXPERTISE, affinityDomainMul, skillMasteryLevel, weaponExpertise } from '../data/progression';
import { itemName, makeMaterial } from './loot';
import type { AffinityId, BaseClassId, Combatant, CombatContext, CombatState, Rank, Status, StatusId } from './types';

export interface EnemySpec {
  /** Id de EnemyDef; vacío = aleatorio según rango. */
  def: string;
  level: number;
  rank: Rank;
  elite?: boolean;
  boss?: boolean;
  mimic?: boolean;
  /** Multiplicador extra de vida y ataque (Torre). */
  mul?: number;
  /** Temática del portal: elige el enemigo de su ecosistema. */
  theme?: string;
  /** Nombre visible (personajes, cazadores). */
  name?: string;
  /** Cazador con clase y afinidad. */
  hunter?: { cls: BaseClassId; aff: AffinityId };
  /** Afinidad forzada (null = sin afinidad). */
  element?: AffinityId | null;
  /** Afijos forzados (élites). */
  affixes?: string[];
  /** Esbirro (menos recompensa). */
  minion?: boolean;
  /** Mecánicas de jefe forzadas (BOSS_KITS). */
  kit?: string;
  /** Jefe de historia: más vida y aguante (nunca cae de un golpe). */
  story?: boolean;
  /** Sprite propio (modo historia). */
  sprite?: string;
}

/** Curva de vida: a partir del nivel 18 crece más que lineal (rangos B, A y S son otra liga). */
export function hpCurve(level: number): number {
  return 1 + Math.max(0, level - 20) * 0.05;
}

/** Máximo de bono de daño aditivo del jugador (+100 % = ×2). */
export const DMG_CAP = 1;
/** Vida de los enemigos (ajuste global de equilibrio). */
export const HP_SCALE = 0.75;
/** Pociones por combate. */
export const POTION_LIMIT = 2;
const POTIONS = ['pocion_s', 'pocion_m', 'pocion_l', 'elixir'];

/** Estados de control: se descuentan cuando el afectado tendría su turno, no al cerrar la ronda. */
const CONTROL: StatusId[] = ['aturdido', 'congelado', 'enraizado', 'paralizado'];
/** Estados que el afijo «Inquebrantable» ignora y los jefes resisten a veces. */
const HARD_CONTROL: StatusId[] = ['aturdido', 'congelado', 'paralizado', 'enraizado'];

function consumeControl(c: Combatant): void {
  let changed = false;
  for (const s of c.statuses) {
    if (CONTROL.includes(s.id)) {
      s.turns--;
      changed = true;
    }
  }
  if (changed) c.statuses = c.statuses.filter((s) => s.turns > 0);
}

const NEGATIVE: StatusId[] = ['sangrado', 'quemadura', 'veneno', 'congelado', 'mojado', 'electrizado', 'aturdido', 'marca', 'debil', 'enraizado', 'cegado', 'paralizado', 'escarcha'];
const STATUS_NAMES: Record<StatusId, string> = {
  sangrado: 'sangrado', quemadura: 'quemadura', veneno: 'veneno', congelado: 'congelado', mojado: 'mojado',
  electrizado: 'electrizado', aturdido: 'aturdido', escudo: 'escudo', marca: 'marcado', debil: 'débil',
  fortalecido: 'fortalecido', regeneracion: 'regeneración', sigilo: 'sigilo', enraizado: 'enraizado', cegado: 'cegado', provocar: 'provocando',
  paralizado: 'paralizado', escarcha: 'escarcha', reflejo: 'reflejo mágico', inmune: 'inmune',
};
export const STATUS_ICON: Record<StatusId, string> = {
  sangrado: '🩸', quemadura: '🔥', veneno: '☠️', congelado: '🧊', mojado: '💧', electrizado: '⚡', aturdido: '💫',
  escudo: '🛡️', marca: '🎯', debil: '⬇️', fortalecido: '⬆️', regeneracion: '💚', sigilo: '👤', enraizado: '🌿', cegado: '🌫️', provocar: '📣',
  paralizado: '〰️', escarcha: '❄️', reflejo: '🪞', inmune: '🔰',
};
export { STATUS_NAMES };

function allyAlive(c: CombatState) {
  return c.allies.filter((a) => a.hp > 0);
}
function enemyAlive(c: CombatState) {
  return c.enemies.filter((e) => e.hp > 0);
}

// =====================================================================
// Creación
// =====================================================================

function pickEnemyDef(g: Game, spec: EnemySpec): EnemyDef {
  if (spec.hunter) return enemyDef('cazador')!;
  if (spec.def) {
    const found = enemyDef(spec.def);
    if (found) return found;
  }
  const ri = rankIndex(spec.rank);
  const theme = spec.theme ? THEME_BY_ID[spec.theme] : undefined;
  if (theme) {
    const ids = spec.boss ? theme.bosses : theme.enemies;
    const defs = ids.map((id) => enemyDef(id)).filter((d): d is EnemyDef => !!d);
    // Primero los que encajan con el rango; si no, cualquiera de la temática (se escala por nivel).
    const fit = defs.filter((e) => rankIndex(e.minRank) - 1 <= ri && ri <= rankIndex(e.maxRank) + 1);
    if (fit.length || defs.length) return g.rng.pick(fit.length ? fit : defs);
  }
  const pool = (spec.boss ? BOSSES : ENEMIES).filter((e) => !e.story);
  const list = pool.filter((e) => rankIndex(e.minRank) <= ri && ri <= rankIndex(e.maxRank));
  return g.rng.pick(list.length ? list : pool);
}

const HUNTER_STATS: Record<BaseClassId, [number, number, number, number]> = {
  guerrero: [1.35, 1.05, 1.35, 0.9],
  asesino: [0.9, 1.3, 0.8, 1.5],
  mago: [0.85, 1.3, 0.8, 1],
  sanador: [1.05, 0.95, 1, 1],
  tirador: [0.9, 1.25, 0.85, 1.3],
  invocador: [0.95, 1, 0.9, 1],
};

const HUNTER_CLASS_NAME: Record<BaseClassId, string> = {
  guerrero: 'Guerrero', asesino: 'Asesino', mago: 'Mago', sanador: 'Sanador', tirador: 'Tirador', invocador: 'Invocador',
};

function buildEnemy(g: Game, spec: EnemySpec, _i: number): Combatant {
  const def = pickEnemyDef(g, spec);
  const L = spec.level;
  const ri = rankIndex(spec.rank);
  const bossFlag0 = spec.boss || def.boss;
  const eliteMul = (spec.elite ? 1.5 : 1) * (spec.mul ?? 1) * (spec.minion ? 0.6 : 1) * HP_SCALE * (bossFlag0 && !spec.hunter ? 0.75 : 1);
  const bossFlag = spec.boss || def.boss;
  const threat = g.pact('nivel');
  const threatMul = 1 + g.pact('vida') * 0.12;
  const hs = spec.hunter ? HUNTER_STATS[spec.hunter.cls] : [1, 1, 1, 1];
  const c: Combatant = {
    uid: g.uid('e'),
    name: spec.name ?? (spec.mimic ? 'Mímico' : spec.hunter ? `${HUNTER_CLASS_NAME[spec.hunter.cls]} de ${spec.hunter.aff}` : def.name),
    side: 'enemy',
    role: 'enemy',
    refId: def.id,
    level: L,
    hp: 0,
    maxHp: Math.round(def.hp * hs[0] * (26.5 + 12 * L) * (1 + ri * 0.05) * eliteMul * threatMul * hpCurve(L) * (spec.story ? 1.5 : 1)),
    atk: Math.round(def.atk * hs[1] * (5 + 2.2 * L) * (spec.elite ? 1.15 : 1) * Math.sqrt(spec.mul ?? 1) * (spec.minion ? 0.85 : 1) * (1 + threat * 0.04)),
    mag: 0,
    def: Math.round(def.def * hs[2] * (2 + 1.2 * L)),
    agi: Math.round(def.agi * hs[3] * (5 + L)),
    crit: 5 + (bossFlag ? 5 : 0) + (spec.hunter?.cls === 'asesino' ? 15 : 0),
    evasion: Math.min(20, def.agi * hs[3] * 4),
    statuses: [],
    tags: spec.hunter ? ['humano'] : def.tags,
    boss: !!bossFlag,
    portrait: spec.mimic ? '📦' : def.icon,
    art: spec.mimic ? undefined : spec.hunter ? HUNTER_ART[spec.hunter.cls] : def.art,
    element: spec.element === null ? undefined : spec.element ?? spec.hunter?.aff ?? (spec.mimic ? undefined : def.element),
    minion: spec.minion,
  };
  if (spec.hunter) c.hunter = spec.hunter;
  if (spec.sprite) c.sprite = spec.sprite;
  c.speed = c.agi;
  // Guardia: se rompe golpeando su debilidad (o con críticos).
  c.guardMax = bossFlag ? 6 : spec.elite ? 4 : spec.minion ? 2 : 3;
  // Afijos de élite
  if (spec.elite && !bossFlag && !spec.mimic) {
    const n = spec.affixes ? 0 : ri >= 3 ? 2 : 1;
    const list = spec.affixes ?? g.rng.sample(Object.keys(AFFIXES), n);
    c.affixes = list;
    if (list.length) c.name = `${def.name} ${list.map((a) => AFFIXES[a].name.toLowerCase()).join(' y ')}`;
    if (list.includes('blindado')) { c.def = Math.round(c.def * 1.6); c.guardMax += 2; }
    if (list.includes('veloz')) c.speed = Math.round(c.agi * 1.7);
  } else if (spec.elite && !spec.mimic) c.name = `${c.name} (élite)`;
  c.guard = c.guardMax;
  // Aguante: ningún turno puede quitarles más de este % de vida.
  if (spec.story) { c.tough = 0.25; c.story = true; }
  else if (bossFlag && !spec.minion && (L >= 18 || g.run.threat)) c.tough = 0.35;
  else if (spec.elite) c.tough = 0.6;
  if (bossFlag && (L >= 20 || spec.story)) c.phase = 1;
  if (bossFlag) c.kit = spec.kit ?? (BOSS_KITS[def.id] ? def.id : def.kit);
  c.mag = c.atk;
  c.hp = c.maxHp;
  return c;
}

/** Habilidades que usa un enemigo (los cazadores, según su clase y afinidad). */
function enemySkills(e: Combatant): string[] {
  if (e.hunter) return [...HUNTER_CLASS_SKILLS[e.hunter.cls], HUNTER_AFF_SKILL[e.hunter.aff]];
  return [...new Set(enemyDef(e.refId)?.skills ?? ['golpe'])];
}

/** Esbirro para un jefe o un invocador. */
function spawnMinions(g: Game, combat: CombatState, defId: string, n: number, from: Combatant): Combatant[] {
  const out: Combatant[] = [];
  for (let k = 0; k < n; k++) {
    if (enemyAlive(combat).length >= 5) break;
    const theme = g.run.dungeon?.theme;
    const id = defId || (theme ? g.rng.pick(THEME_BY_ID[theme].enemies) : '');
    const m = buildEnemy(g, { def: id, level: Math.max(1, from.level - 2), rank: combat.reward.rank, minion: true, theme }, combat.enemies.length);
    combat.enemies.push(m);
    planIntent(g, m);
    out.push(m);
  }
  return out;
}

/** Un enemigo de la sala empieza un ritual de 2 rondas (matarlo o romper su guardia lo corta). */
export function startRitual(g: Game): void {
  const combat = g.run.combat;
  if (!combat) return;
  const e = [...enemyAlive(combat)].sort((a, b) => b.maxHp - a.maxHp)[1] ?? enemyAlive(combat)[0];
  if (!e) return;
  e.charge = { skill: 'ritual', turns: 2, text: 'Ritual' };
  e.name = `${e.name} (canalizador)`;
  planIntent(g, e);
  combat.log.push(`🔮 ${e.name} empieza un ritual: en 2 rondas golpeará a todo tu grupo. Mátalo o rompe su guardia.`);
}

function playerCombatant(g: Game): Combatant {
  const d = g.d;
  return {
    uid: 'player',
    name: g.p.name,
    side: 'ally',
    role: 'player',
    refId: 'player',
    level: g.p.level,
    hp: g.p.hp,
    maxHp: d.maxHp,
    atk: d.atk,
    mag: d.mag,
    def: d.def,
    agi: d.agi,
    crit: d.crit,
    evasion: d.evasion,
    statuses: [],
    tags: [...g.p.affinities],
  };
}

const STANCE_MUL: Record<string, [number, number]> = { agresivo: [1.25, 0.7], defensivo: [0.85, 1.5], apoyo: [0.8, 1], equilibrado: [1, 1] };

function companionCombatant(c: Game['run']['companions'][number]): Combatant {
  const [am, dm] = STANCE_MUL[c.stance ?? 'equilibrado'];
  return {
    uid: c.uid,
    name: c.name,
    side: 'ally',
    role: 'companion',
    refId: c.classId,
    level: c.level,
    hp: c.hp,
    maxHp: c.maxHp,
    atk: Math.round(c.atk * am),
    mag: Math.round(c.atk * am),
    def: Math.round((c.level * 1.2 + 4) * dm),
    agi: 10 + c.level,
    crit: 10,
    evasion: 5,
    tags: c.stance ? [`postura_${c.stance}`] : [],
    portrait: c.characterId,
    statuses: c.stance === 'defensivo' ? [{ id: 'provocar', turns: 2, power: 0 }] : [],
  };
}

export function makeSummon(g: Game, combat: CombatState, id: string, n?: number): Combatant[] {
  const def = SUMMONS[id];
  if (!def) return [];
  const pl = combat.allies.find((a) => a.role === 'player')!;
  const passive = g.p.classId ? CLASSES[g.p.classId].passive : undefined;
  const hpMul = passive === 'vinculo' ? 1.25 : 1;
  const atkMul = (passive === 'manada' ? 1.3 : 1) * (hasB(g, 'b_jinwoo_rey') ? 1.2 : 1) * (hasB(g, 'd_ahjin') ? 1.25 : 1);
  const base = Math.max(pl.atk, pl.mag);
  const out: Combatant[] = [];
  const count = n ?? def.count ?? 1;
  const isShadow = def.turns >= 99 && def.id.startsWith('sombra_');
  const sr = isShadow ? shadowRank(g.p.shadowXp?.[def.id] ?? 0) : 0;
  const rankMul = 1 + sr * 0.25;
  for (let i = 0; i < count; i++) {
    const s: Combatant = {
      uid: g.uid('s'),
      name: def.id === 'elemental' ? `Bestia de ${g.p.primaryAffinity}` : isShadow && sr ? `${def.name} · ${SHADOW_RANKS[sr].name}` : def.name,
      side: 'ally',
      role: 'summon',
      refId: def.id,
      level: g.p.level,
      hp: Math.round(pl.maxHp * def.hp * hpMul * rankMul),
      maxHp: Math.round(pl.maxHp * def.hp * hpMul * rankMul),
      atk: Math.round(base * def.atk * atkMul * rankMul),
      mag: Math.round(base * def.atk * atkMul * rankMul),
      def: Math.round(pl.def * 0.6),
      agi: pl.agi,
      crit: 8,
      evasion: 3,
      statuses: def.taunt ? [{ id: 'provocar', turns: 99, power: 0 }] : [],
      tags: def.id === 'elemental' ? [g.p.primaryAffinity] : sr >= 4 ? [...def.tags, 'doble'] : def.tags,
      summonTurns: def.turns >= 99 ? 999 : Math.round(def.turns * (combat.mods.summonTurns ?? 1)),
      portrait: def.icon,
    };
    out.push(s);
  }
  combat.allies.push(...out);
  return out;
}

/**
 * Regla única de huida: nunca de jefes, exámenes, castigos, la Torre, el portal rojo
 * ni el Gran Portal (incluidos mímicos y combates de evento dentro de ellos).
 */
function fleeAllowed(g: Game, specs: EnemySpec[], context: CombatContext, requested: boolean): boolean {
  if (!requested) return false;
  if (specs.some((s) => s.boss)) return false;
  if (['final', 'exam', 'punishment', 'tower', 'betrayal'].includes(context.type)) return false;
  if (g.run.phase === 'tower') return false;
  const dg = g.run.dungeon;
  if (g.run.phase === 'dungeon' && dg && (dg.kind === 'rojo' || dg.kind === 'final')) return false;
  return true;
}

export function startCombat(g: Game, specs: EnemySpec[], context: CombatContext, requestFlee: boolean): void {
  const canFlee = fleeAllowed(g, specs, context, requestFlee);
  const enemies = specs.map((s, i) => buildEnemy(g, s, i));
  const combat: CombatState = {
    allies: [playerCombatant(g), ...g.run.companions.filter((c) => c.hp > 0 && !c.injured && !(g.pact('soledad') && c.daysLeft === null && g.run.phase === 'dungeon' && !!g.run.dungeon && rankIndex(g.run.dungeon.rank) > rankIndex(g.p.rank))).map(companionCombatant)],
    enemies,
    turn: 1,
    log: [],
    cooldowns: {},
    lastTags: [],
    canFlee,
    context,
    defending: false,
    reward: { exp: 0, gold: 0, lootRolls: 0, rank: specs[0]?.rank ?? 'E', boss: specs.some((s) => s.boss) },
    returnPhase: g.run.phase,
    fallen: [],
    mods: {},
    potions: 0,
    impulse: 0,
    kitUsed: [],
  };
  g.run.combat = combat;
  // Escolta inicial de los jefes
  for (const e of [...enemies]) {
    const kit = e.kit ? BOSS_KITS[e.kit] : undefined;
    if (kit?.start) spawnMinions(g, combat, kit.start.def, kit.start.n, e);
  }
  g.run.phase = 'combat';
  for (const e of enemies) {
    if (!g.meta.codex.enemies.includes(e.refId)) g.meta.codex.enemies.push(e.refId);
  }
  const pl = combat.allies[0];
  pl.speed = Math.round(pl.agi * IDENTITY[g.p.primaryAffinity].speed);
  // Presión de maná: un portal de más rango que tú te aplasta.
  const dgr = g.run.dungeon && g.run.phase === 'combat' && combat.returnPhase === 'dungeon' ? g.run.dungeon.rank : null;
  const diff = dgr ? rankIndex(dgr) - rankIndex(g.p.rank) : 0;
  if (diff > 0 && context.type !== 'exam') {
    const m = Math.max(0.7, 1 - 0.08 * diff);
    combat.pressure = diff;
    pl.atk = Math.round(pl.atk * m);
    pl.mag = Math.round(pl.mag * m);
    pl.def = Math.round(pl.def * m);
    combat.log.push(`🌫 Presión de maná: el portal es ${diff} ${diff === 1 ? 'rango' : 'rangos'} superior al tuyo (−${Math.round((1 - m) * 100)} % de ataque y defensa).`);
  }
  // Sombras extraídas
  for (const sid of g.p.shadows) makeSummon(g, combat, sid, 1);
  // Pasivas de clase/despertar al empezar
  const passive = g.p.classId ? CLASSES[g.p.classId].passive : undefined;
  if (passive === 'acecho') addStatus(combat, pl, 'sigilo', 2, 0);
  if (passive === 'frio_eterno') combat.mods.frostCap = 2;
  if (g.pact('pociones')) combat.mods.potionCap = 1;
  for (const e of [g.p.equipment.armadura, g.p.equipment.acc1, g.p.equipment.acc2]) {
    if (e?.ward && GEMS[e.ward]) for (const st of GEMS[e.ward].ward) combat.mods[`ward_${st}`] = 1;
  }
  if (hasB(g, 'b_liu_viento')) combat.impulse = Math.min(3, (combat.impulse ?? 0) + 1);
  if (hasB(g, 'd_asociacion')) addStatus(combat, pl, 'escudo', 3, Math.round(pl.maxHp * 0.25));
  const compMul = (hasB(g, 'b_yoo_lealtad') ? 1.2 : 1) * (hasB(g, 'd_ahjin') ? 1.25 : 1) * (hasB(g, 'w_hermandad') ? 1.25 : 1);
  if (compMul > 1) for (const a of combat.allies) if (a.role === 'companion') { a.atk = Math.round(a.atk * compMul); a.mag = Math.round(a.mag * compMul); }
  const aw = g.p.awakening ? awakeningFor(g.p.awakening.affinity, g.p.awakening.faction).passiveId : undefined;
  if (aw === 'montana') addStatus(combat, pl, 'escudo', 3, Math.round(pl.maxHp * 0.4));
  if (aw === 'crepusculo') for (const e of enemies) addStatus(combat, e, 'debil', 2, 0);
  if (aw === 'vendaval') pl.evasion += 20;
  // Sinergias de inicio
  const api: StartApi = {
    classId: g.p.classId,
    affinities: g.p.affinities,
    skills: g.p.skills,
    player: pl,
    allies: combat.allies,
    enemies,
    apply: (c, s, t, p) => addStatus(combat, c, s, t, p ?? 0),
    log: (t) => combat.log.push(t),
    mods: combat.mods,
  };
  for (const syn of SYNERGIES.filter((s) => s.when === 'start')) {
    if (syn.check(api as SynergyApi & StartApi)) {
      syn.run(api as SynergyApi & StartApi);
      discover(g, syn.id);
    }
  }
  if (combat.mods.impulseStart) combat.impulse = combat.mods.impulseStart;
  if (g.p.primaryAffinity === 'rayo') combat.impulse = Math.min(3, (combat.impulse ?? 0) + 1);
  for (const e of combat.enemies) planIntent(g, e);
  combat.log.push(enemies.length > 1 ? `¡${enemies.length} enemigos aparecen!` : `¡${enemies[0].name} aparece!`);
}

// =====================================================================
// Estados
// =====================================================================

export function hasStatus(c: Combatant, s: StatusId): boolean {
  return c.statuses.some((x) => x.id === s);
}

function addStatus(combat: CombatState, c: Combatant, id: StatusId, turns: number, power: number): void {
  if (c.hp <= 0) return;
  if (c.role === 'player' && combat.mods[`ward_${id}`]) {
    if (!combat.mods[`wardlog_${id}`]) combat.log.push(`💎 Tu encantamiento te protege: no te afecta ${STATUS_NAMES[id] ?? id}.`);
    combat.mods[`wardlog_${id}`] = 1;
    return;
  }
  if (c.side === 'enemy' && HARD_CONTROL.includes(id)) {
    if (c.affixes?.includes('inmune')) return;
    // Los jefes se sacuden la mitad de los controles (la escarcha acumulada sí les congela).
    if (c.boss && power !== -1 && (combat.turn * 7 + combat.log.length * 13 + c.hp) % 100 < 50) return;
  }
  if (id === 'escarcha') {
    const cur = c.statuses.find((s) => s.id === 'escarcha');
    const stacks = (cur?.stacks ?? 0) + 1;
    if (stacks >= (c.side === 'enemy' && combat.mods.frostCap ? combat.mods.frostCap : 3)) {
      c.statuses = c.statuses.filter((s) => s.id !== 'escarcha');
      if (!(c.side === 'enemy' && c.affixes?.includes('inmune'))) {
        addStatus(combat, c, 'congelado', 1, -1);
        combat.log.push(`🧊 La escarcha congela a ${c.name}.`);
      }
      return;
    }
    if (cur) { cur.stacks = stacks; cur.turns = Math.max(cur.turns, turns); }
    else c.statuses.push({ id, turns, power: 0, stacks: 1 });
    return;
  }
  const cur = c.statuses.find((s) => s.id === id);
  if (cur) {
    cur.turns = Math.max(cur.turns, turns);
    if (id === 'veneno' || id === 'sangrado') {
      cur.stacks = Math.min(5, (cur.stacks ?? 1) + 1);
      cur.power = Math.max(cur.power, power) + Math.round(power * 0.3);
    } else if (id === 'escudo') {
      cur.power += power;
    } else {
      cur.power = Math.max(cur.power, power);
    }
  } else {
    c.statuses.push({ id, turns, power: Math.max(0, power), stacks: 1 });
  }
}

function removeStatus(c: Combatant, id: StatusId): void {
  c.statuses = c.statuses.filter((s) => s.id !== id);
}

// =====================================================================
// Daño
// =====================================================================

// ===== Progresión: maestría, perks, afinidad innata =====
function perks(g: Game): Set<string> {
  return perkIds(totalStats(g.p));
}

export function skillUses(g: Game, id: string): number {
  return g.p.skillUses?.[id] ?? 0;
}

/** Efectos de maestría activos de un ataque (según su camino y la rama elegida). */
export function masteryOf(g: Game, id: string) {
  return sumMastery(activeMastery(id, skillMasteryLevel(skillUses(g, id)), g.p.branches?.[id]));
}

/** Coste real de un ataque (la maestría puede abaratarlo). */
export function skillCost(g: Game, id: string): number {
  const s = SKILLS[id];
  if (!s) return 0;
  return Math.max(0, s.cost - (s.cost > 0 ? masteryOf(g, id).cost : 0));
}

/**
 * Bono de daño ADITIVO del jugador: afinidad, dominio, maestría, arma, equipo, estados, clase…
 * Se suma todo y se limita a +100 % (DMG_CAP). Así nada se multiplica sin control.
 */
function playerBonus(g: Game, combat: CombatState, skill: SkillDef, target: Combatant, attacker: Combatant): number {
  let b = 0;
  const aff = g.p.primaryAffinity;
  b += IDENTITY[aff].dmg;
  if (aff === 'agua' && hasStatus(target, 'mojado')) b += 0.15;
  if (aff === 'viento' && (skill.hits ?? 1) > 1) b += 0.1;
  if (aff === 'hielo' && hasStatus(target, 'congelado')) b += 0.25;
  if (aff === 'luz') b += Math.min(3, target.statuses.filter((s) => NEGATIVE.includes(s.id)).length) * 0.06;
  let dom = 1;
  for (const a of g.p.affinities) if (skill.tags.includes(a)) dom = Math.max(dom, affinityDomainMul(g.p.mastery[a] ?? 0));
  b += dom - 1;
  b += masteryOf(g, skill.id).dmg;
  const w = g.p.equipment.arma;
  if (w && usesWeapon(skill)) b += (weaponExpertise(g.p.weaponKills?.[w.baseId] ?? 0)?.dmg ?? 1) - 1;
  if (skill.tags.includes('fisico') && perks(g).has('brazo_pesado')) b += 0.1;
  for (const e of Object.values(g.p.equipment)) if (e?.tag && skill.tags.includes(e.tag)) b += 0.08;
  if (hasStatus(attacker, 'fortalecido')) b += 0.25;
  if (hasStatus(target, 'marca')) b += 0.25;
  if (hasStatus(target, 'quemadura')) b += 0.05;
  const cp = classPassive(g);
  if (cp === 'arcano' && skill.affinity) b += 0.2;
  if (cp === 'ojo' && hasStatus(target, 'marca')) b += 0.15;
  if (cp === 'combo') b += Math.min(0.5, (combat.mods.combo ?? 0) * 0.1);
  if (cp === 'avatar') b += 0.1;
  const ap = awPassive(g);
  if (ap === 'abismo' && hasStatus(target, 'mojado')) b += 0.3;
  if (ap === 'escarcha_eterna' && hasStatus(target, 'congelado')) b += 0.4;
  if (skill.tags.includes('area') && combat.mods.area) b += combat.mods.area - 1;
  if (g.p.sacrifice) b += 0.15;
  b += (g.p.stardust ?? 0) * (cp === 'estelar' ? 0.12 : 0.06);
  if (hasB(g, 'b_cha_danza') && skill.tags.includes('fisico')) b += 0.12;
  if (hasB(g, 'b_choi_llamas') && (skill.scale === 'mag' || skill.tags.includes('magico'))) b += 0.12;
  if (hasB(g, 'd_gremio_cazadores')) b += 0.15;
  if (hasB(g, 'd_rangos_s') && target.boss) b += 0.25;
  if (hasB(g, 'd_ahjin')) b += 0.1;
  if (hasB(g, 'w_cristal')) b += 0.35;
  if (g.hasTrait('temblor')) b -= 0.1;
  if (g.hasTrait('foco')) b += 0.1;
  if (hasB(g, 'w_hermandad')) b -= 0.1;
  if (hasB(g, 'w_elemental')) {
    const em = elementMul(skillElement(skill.tags), target.element);
    if (em > 1) b += 0.4;
    else if (em < 1) b -= 0.4;
  }
  if (cp === 'llamas_blancas' && (skill.tags.includes('fuego') || skill.tags.includes('rayo'))) b += 0.25;
  if (cp === 'frio_eterno' && hasStatus(target, 'congelado')) b += 0.4;
  if (cp === 'plaga' && hasStatus(target, 'veneno')) b += 0.25;
  if (cp === 'fragmento' && target.tags.some((t) => HOLY_BANE.includes(t))) b += 0.25;
  return Math.min(DMG_CAP, b);
}

/**
 * ¿El ataque se hace con el arma? Ataque básico, escala física y mixtos con la etiqueta «fisico»
 * (Puño ígneo, Lanza de roca, Cuchilla de viento…). Los mixtos sin ella (Garra sombría,
 * Oleada sombría…) son de afinidad pura. Un solo criterio para daño, crítico, efecto y bajas.
 */
export function usesWeapon(skill: SkillDef): boolean {
  return skill.id === 'atacar' || skill.scale === 'atk' || (skill.scale === 'mix' && skill.tags.includes('fisico'));
}

/** Tags y potencia efectivos (prisma, flecha elemental). */
function effectiveSkill(g: Game, skill: SkillDef): SkillDef {
  const passive = classPassive(g);
  if (skill.special === 'prism' || (passive === 'flecha_elemental' && skill.tags.includes('distancia'))) {
    return { ...skill, tags: [...skill.tags, ...g.p.affinities], power: skill.power * (skill.special === 'prism' ? 1 + 0.1 * g.p.affinities.length : 1) };
  }
  return skill;
}

/** Cuenta un uso del ataque; sube maestría y, si toca, evoluciona. */
function trainSkill(g: Game, combat: CombatState, skill: SkillDef): void {
  if (skill.id === 'atacar') return;
  const uses = (g.p.skillUses ??= {});
  const before = uses[skill.id] ?? 0;
  uses[skill.id] = before + 1;
  const lb = skillMasteryLevel(before);
  const la = skillMasteryLevel(before + 1);
  if (la > lb) {
    combat.log.push(`📈 ${skill.name} sube a maestría ${la}.`);
    if (la === 2 && (g.p.branches?.[skill.id] === undefined)) g.push({ type: 'branch', skill: skill.id });
    const evo = EVOLUTIONS[skill.id];
    if (la >= SKILL_MASTERY_USES.length && evo && SKILLS[evo]) {
      const i = g.p.skills.indexOf(skill.id);
      if (i >= 0 && !g.p.skills.includes(evo)) {
        g.p.skills[i] = evo;
        uses[evo] = 0;
        g.resonance(5);
        g.say('EVOLUCIÓN', [`${skill.name} ha evolucionado en «${SKILLS[evo].name}».`, SKILLS[evo].desc], 'epic');
      }
    }
  }
}

/** Cuenta una baja con el arma equipada (dominio de armas). */
function trainWeapon(g: Game, combat: CombatState): void {
  const w = g.p.equipment.arma;
  if (!w || !WEAPON_GROUPS[w.baseId]) return;
  const kills = (g.p.weaponKills ??= {});
  const before = kills[w.baseId] ?? 0;
  kills[w.baseId] = before + 1;
  const t = WEAPON_EXPERTISE.find((x) => before < x.at && before + 1 >= x.at);
  if (t) {
    combat.log.push(`🗡 ${t.title} en ${WEAPON_GROUPS[w.baseId].plural}: tu daño con ellas sube.`);
    // Solo el crítico del arma: la vida y los ajustes del combate se conservan.
    const pl = combat.allies.find((a) => a.role === 'player');
    const prev = WEAPON_EXPERTISE.filter((x) => before >= x.at).pop()?.crit ?? 0;
    if (pl) pl.crit = Math.min(80, pl.crit + t.crit - prev);
  }
}

function awPassive(g: Game): string | undefined {
  return g.p.awakening ? awakeningFor(g.p.awakening.affinity, g.p.awakening.faction).passiveId : undefined;
}

function enemiesWereBoss(combat: CombatState): boolean {
  return combat.enemies.some((e) => e.boss && !e.minion);
}

function hasB(g: Game, id: string): boolean {
  return !!g.p.blessings?.includes(id);
}

function classPassive(g: Game): string | undefined {
  return g.p.classId ? CLASSES[g.p.classId].passive : undefined;
}

/** Aplica daño a un combatiente respetando escudos. Devuelve el daño real. */
function dealDamage(g: Game, combat: CombatState, target: Combatant, amount: number, source?: Combatant, element?: AffinityId, magic = false): number {
  if (target.hp <= 0) return 0; // la transición vivo → muerto ocurre una sola vez
  let dmg = Math.max(1, Math.round(amount));
  if (target.side === 'enemy' && source && source.side === 'ally') {
    const kit = target.kit ? BOSS_KITS[target.kit] : undefined;
    if (kit?.escort && enemyAlive(combat).some((e) => e.minion)) {
      if (!combat.log[combat.log.length - 1]?.includes('protegido')) combat.log.push(`🛡 ${target.name} está protegido por su escolta: acaba antes con ella.`);
      return 0;
    }
    if (kit?.absorb && element === kit.absorb) {
      const v = healUnit(g, target, dmg * 0.5);
      combat.log.push(`🌀 ${target.name} absorbe el ${element} (+${v}).`);
      return 0;
    }
    if (magic && hasStatus(target, 'reflejo')) {
      const back = Math.round(dmg * 0.5);
      source.hp = Math.max(0, source.hp - back);
      combat.log.push(`🪞 ${target.name} refleja la magia: ${back} a ${source.name}.`);
      if (source.hp <= 0) checkDeath(g, combat, source);
      return 0;
    }
    if (target.affixes?.includes('espinoso') && !magic && source.hp > 0) {
      const back = Math.max(1, Math.round(dmg * 0.15));
      source.hp = Math.max(1, source.hp - back);
      combat.log.push(`🌵 Espinas: ${back} a ${source.name}.`);
    }
  }
  if (target.side === 'ally' && classPassive(g) === 'fragmento') dmg = Math.round(dmg * 0.8);
  if (target.role === 'player') {
    if (classPassive(g) === 'coloso') dmg = Math.round(dmg * 0.85);
    if (hasB(g, 'b_thomas_goliat')) dmg = Math.round(dmg * 0.9);
    if (g.hasTrait('fragil')) dmg = Math.round(dmg * 1.12);
    if (g.hasTrait('firme')) dmg = Math.round(dmg * 0.9);
    if (awPassive(g) === 'hierro') dmg = Math.round(dmg * 0.75);
    if (g.p.primaryAffinity === 'tierra') dmg = Math.round(dmg * 0.88);
    if (perks(g).has('piel_acero')) dmg = Math.round(dmg * 0.92);
  }
  if (target.side === 'enemy' && hasStatus(target, 'inmune')) {
    if (!combat.log[combat.log.length - 1]?.includes('inmune')) combat.log.push(`  🔰 ${target.name} es inmune este turno.`);
    return 0;
  }
  if (target.side === 'enemy' && target.tough && source) {
    const cap = Math.round(target.maxHp * target.tough);
    if (dmg > cap) {
      dmg = cap;
      if (!combat.log.some((l) => l.includes('Aguante') && l.includes(target.name))) combat.log.push(`  🧱 Aguante: un solo golpe no puede quitarle a ${target.name} más de un ${Math.round(target.tough * 100)} % de vida.`);
    }
  }
  // Primero el escudo; la fase cambia solo con la vida que de verdad pierde.
  const shield = target.statuses.find((s) => s.id === 'escudo');
  if (shield) {
    const absorbed = Math.min(shield.power, dmg);
    shield.power -= absorbed;
    dmg -= absorbed;
    if (shield.power <= 0) removeStatus(target, 'escudo');
  }
  if (target.side === 'enemy' && target.phase && target.phase < 3) {
    const th = target.phase === 1 ? 0.66 : 0.33;
    const limit = Math.round(target.maxHp * th);
    if (target.hp > limit && target.hp - dmg <= limit) {
      dmg = target.hp - limit;
      target.phase++;
      target.statuses = target.statuses.filter((x) => !NEGATIVE.includes(x.id));
      target.statuses.push({ id: 'inmune', turns: 1, power: 0 });
      target.atk = Math.round(target.atk * 1.08);
      if (target.broken) target.broken = 0;
      target.guard = target.guardMax;
      combat.log.push(`  ⚠ FASE ${target.phase}: ${target.name} se libera de sus males, se vuelve inmune un turno y golpea más fuerte.`);
    }
  }
  target.hp = Math.max(0, target.hp - dmg);
  if (target.role === 'player' && target.hp <= 0 && hasB(g, 'b_jinwoo_sombra') && !combat.mods.jwShadow) {
    combat.mods.jwShadow = 1;
    target.hp = 1;
    combat.log.push('🌑 Sombra protectora: una sombra recibe el golpe por ti.');
  }
  if (target.role === 'player' && target.hp > 0 && target.hp < target.maxHp * 0.3 && hasB(g, 'd_bestias') && !combat.mods.wild) {
    combat.mods.wild = 1;
    target.hp = Math.min(target.maxHp, target.hp + Math.round(target.maxHp * 0.25));
    combat.log.push('🐯 Instinto salvaje: recuperas un 25 % de vida.');
  }
  if (target.role === 'player' && target.hp <= 0 && hasTier(g.p.classId, g.p.level, 'inquebrantable') && !combat.mods.unbreak) {
    combat.mods.unbreak = 1;
    target.hp = 1;
    combat.log.push('🛡 Inquebrantable: aguantas en pie con 1 de vida.');
  }
  if (target.role === 'player' && target.hp > 0 && target.hp < target.maxHp * 0.25 && hasTier(g.p.classId, g.p.level, 'milagro') && !combat.mods.miracle) {
    combat.mods.miracle = 1;
    healUnit(g, target, target.maxHp * 0.4);
    combat.log.push('✨ Milagro: recuperas un 40 % de vida.');
  }
  // Contraataque (postura / espejo de hielo)
  if (target.side === 'ally' && source && source.side === 'enemy' && source.hp > 0 && target.role === 'player' && (combat.mods.counter ?? 0) > 0 && dmg > 0) {
    const back = Math.round(dmg * 0.5 + target.atk * 0.3);
    source.hp = Math.max(0, source.hp - back);
    combat.log.push(`↩ Contraatacas: ${back} a ${source.name}.`);
    if (source.hp <= 0) checkDeath(g, combat, source);
  }
  if (target.role === 'player' && dmg > 0 && classPassive(g) === 'juramento') {
    for (const a of allyAlive(combat)) healUnit(g, a, Math.round(a.maxHp * 0.05));
  }
  if (target.hp <= 0) checkDeath(g, combat, target);
  return dmg;
}

function healUnit(g: Game, c: Combatant, amount: number): number {
  if (c.hp <= 0) return 0;
  const affHeal = g.p.primaryAffinity === 'agua' || g.p.primaryAffinity === 'luz' ? 1.2 : 1;
  const mul = c.side === 'ally' ? (classPassive(g) === 'gracia' ? 1.25 : 1) * (g.run.combat?.mods.heal ?? 1) * affHeal * (hasB(g, 'b_gunhee_fragmento') ? 1.2 : 1) : 1;
  const v = Math.round(amount * mul);
  const before = c.hp;
  c.hp = Math.min(c.maxHp, c.hp + v);
  const healed = c.hp - before;
  const combat = g.run.combat;
  if (combat && c.side === 'ally' && healed > 0 && !combat.finished) {
    if (hasTier(g.p.classId, g.p.level, 'santuario')) addStatus(combat, c, 'escudo', 2, Math.round(healed * 0.2));
    if (combat.mods.healBurn) {
      const e = enemyAlive(combat)[0];
      if (e) addStatus(combat, e, 'quemadura', 2, Math.round(healed * 0.15));
    }
  }
  return healed;
}

function checkDeath(g: Game, combat: CombatState, c: Combatant): void {
  if (c.hp > 0) return;
  if (c.side === 'enemy') {
    if (!combat.fallen.includes(c.refId)) combat.fallen.push(c.refId);
    const burning = hasStatus(c, 'quemadura');
    c.statuses = [];
    // Combustión: lo que arde, al caer, estalla (una vez por criatura; puede encadenarse).
    if (burning) {
      const others = enemyAlive(combat);
      if (others.length) {
        discover(g, 'combustion');
        combat.log.push(`💥 ¡${c.name} estalla en llamas!`);
        for (const e of others) {
          const d = dealDamage(g, combat, e, Math.round(c.maxHp * 0.3));
          combat.log.push(`  🔥 ${d} a ${e.name}${e.hp <= 0 ? ' — derrotado' : ''}`);
        }
      }
    }
    if (c.affixes?.includes('explosivo')) {
      combat.log.push(`💥 ${c.name} estalla al morir.`);
      for (const a of allyAlive(combat)) {
        const d = Math.round(c.maxHp * 0.12);
        a.hp = Math.max(a.role === 'player' ? 1 : 0, a.hp - d);
        combat.log.push(`  ${d} a ${a.name}`);
      }
    }
    for (const b of enemyAlive(combat)) {
      if (b.kit && BOSS_KITS[b.kit]?.enrage) {
        b.atk = Math.round(b.atk * 1.12);
        addStatus(combat, b, 'fortalecido', 2, 0);
        combat.log.push(`😡 ${b.name} se enfurece al ver caer a ${c.name}.`);
      }
    }
    const plc = combat.allies.find((a) => a.role === 'player');
    if (plc && plc.hp > 0 && (combat.mods.stealthKill || hasTier(g.p.classId, g.p.level, 'ejecutor'))) addStatus(combat, plc, 'sigilo', 1, 0);
    if (classPassive(g) === 'almas') for (const a of allyAlive(combat)) healUnit(g, a, Math.round(a.maxHp * 0.08));
    if (classPassive(g) === 'muerte' && !c.boss && g.rng.chance(0.25)) {
      const pl = combat.allies.find((a) => a.role === 'player')!;
      const s: Combatant = {
        ...c, uid: g.uid('s'), side: 'ally', role: 'summon', name: `${c.name} no-muerto`, statuses: [],
        hp: Math.round(c.maxHp * 0.4), maxHp: Math.round(c.maxHp * 0.4), atk: Math.round(Math.max(c.atk * 0.5, pl.mag * 0.4)), summonTurns: 99,
      };
      combat.allies.push(s);
      combat.log.push(`💀 ${c.name} se levanta para luchar a tu lado.`);
    }
  } else if (c.role === 'summon') {
    if (hasTier(g.p.classId, g.p.level, 'pacto')) {
      const plc = combat.allies.find((a) => a.role === 'player');
      if (plc && plc.hp > 0) {
        healUnit(g, plc, plc.maxHp * 0.08);
        g.p.mp = Math.min(g.d.maxMp, g.p.mp + 4);
      }
    }
  } else if (c.role === 'player') {
    if (awPassive(g) === 'alba' && !combat.revived) {
      combat.revived = true;
      c.hp = Math.round(c.maxHp * 0.5);
      combat.log.push('✨ El Alba te devuelve a la vida.');
    } else if (g.countItem('resurreccion') > 0 && combat.context.type !== 'exam') {
      g.consume('resurreccion');
      c.hp = Math.round(c.maxHp * 0.5);
      combat.log.push('🪶 El pergamino de resurrección arde: vuelves a levantarte.');
    }
  }
}

interface HitResult {
  dmg: number;
  crit: boolean;
  miss: boolean;
}

/**
 * Daño antes de crítico, defensa y azar, y probabilidad de crítico. Lo comparten el golpe real
 * y la ficha ⓘ, para que la estimación use exactamente las mismas reglas.
 */
function hitBase(g: Game, combat: CombatState, attacker: Combatant, target: Combatant, skill: SkillDef, powerMul = 1): { dmg: number; critChance: number } {
  const mods = attacker.side === 'ally' ? combat.mods : {};
  const atkV = attacker.atk * (mods.atk ?? 1);
  const magV = attacker.mag * (mods.mag ?? 1);
  let base =
    skill.scale === 'atk' ? atkV
      : skill.scale === 'mag' ? magV
        : ((atkV + magV) / 2) * 1.1;
  // Los ataques de afinidad salen de tu atributo más fuerte: un luchador de fuego también quema.
  if (skill.affinity && attacker.side === 'ally') base = Math.max(base, Math.max(atkV, magV) * 0.95);
  let dmg = base * skill.power * powerMul;
  const tags = skill.tags;
  if (hasStatus(attacker, 'debil')) dmg *= 0.75;
  if (attacker.role === 'player') {
    dmg *= 1 + playerBonus(g, combat, skill, target, attacker);
    if (classPassive(g) === 'runas' && tags.includes('fisico')) dmg += attacker.mag * 0.3 * skill.power;
  } else {
    let b = 0;
    if (hasStatus(attacker, 'fortalecido')) b += 0.25;
    if (hasStatus(target, 'marca')) b += 0.25;
    if (attacker.side === 'ally' && classPassive(g) === 'manada' && attacker.role === 'summon') b += 0.3;
    dmg *= 1 + b;
  }
  // Elementos: debilidad ×1,5, resistencia ×0,6. La luz castiga a no-muertos, demonios y estelares.
  if (attacker.side === 'ally' && target.side === 'enemy') {
    const el = skillElement(tags);
    let em = elementMul(el, target.element);
    if (el === 'luz' && target.tags.some((t) => HOLY_BANE.includes(t))) em = Math.max(em, 1.6);
    dmg *= em;
    if (target.broken) dmg *= 1.5;
    else if (target.kit && BOSS_KITS[target.kit]?.ward) dmg *= 1 - BOSS_KITS[target.kit].ward!.cut;
  }
  if (attacker.side === 'enemy' && target.role === 'player') {
    dmg *= elementMulVsPlayer(attacker.element, g.p.primaryAffinity);
  }
  // Crítico (el del dominio de arma solo cuenta en ataques con arma)
  const wCrit = attacker.role === 'player' && !usesWeapon(skill) ? weaponCritOf(g) : 0;
  let critChance = attacker.crit - wCrit + (tags.includes('critico') ? 15 : 0) + (attacker.role === 'player' ? masteryOf(g, skill.id).crit : 0);
  if (hasStatus(attacker, 'sigilo')) critChance = 100;
  if (attacker.role === 'player' && awPassive(g) === 'resplandor' && hasStatus(target, 'cegado')) critChance = 100;
  if (attacker.role === 'player' && hasTier(g.p.classId, g.p.level, 'primer_disparo') && !combat.mods.firstShot) critChance = 100;
  if (skill.special === 'assassinate' && hasStatus(attacker, 'sigilo')) dmg *= 1.8;
  if (skill.special === 'execute' && target.hp < target.maxHp * 0.35) dmg *= 2;
  return { dmg, critChance };
}

/** ¿Ignora parte de la defensa? */
function pierces(g: Game, attacker: Combatant, skill: SkillDef): number {
  if (attacker.role !== 'player') return 1;
  if (skill.special === 'pierce' || masteryOf(g, skill.id).pierce) return 0.4;
  if (skill.tags.includes('distancia') && hasTier(g.p.classId, g.p.level, 'balistica')) return 0.7;
  return 1;
}

function weaponCritOf(g: Game): number {
  const w = g.p.equipment.arma;
  return w ? (weaponExpertise(g.p.weaponKills?.[w.baseId] ?? 0)?.crit ?? 0) : 0;
}

function computeHit(g: Game, combat: CombatState, attacker: Combatant, target: Combatant, skill: SkillDef, powerMul = 1): HitResult {
  // Fallo por ceguera / evasión
  if (hasStatus(attacker, 'cegado') && g.rng.chance(0.5)) return { dmg: 0, crit: false, miss: true };
  const evasion = hasStatus(target, 'enraizado') ? 0 : target.evasion + (hasStatus(target, 'sigilo') ? 30 : 0);
  if (g.rng.chance(evasion / 100)) {
    if (target.role === 'player' && awPassive(g) === 'vendaval') {
      const back = Math.round(target.atk * 0.6);
      if (attacker.hp > 0) {
        attacker.hp = Math.max(0, attacker.hp - back);
        combat.log.push(`🌪️ Esquivas y contraatacas: ${back}.`);
        if (attacker.hp <= 0) checkDeath(g, combat, attacker);
      }
    }
    return { dmg: 0, crit: false, miss: true };
  }
  const { dmg: pre, critChance } = hitBase(g, combat, attacker, target, skill, powerMul);
  let dmg = pre;
  const crit = g.rng.chance(critChance / 100);
  if (crit) dmg *= (attacker.role === 'player' && perks(g).has('ojo_critico') ? 1.95 : 1.75) + (attacker.role === 'player' && hasB(g, 'b_liu_corte') ? 0.2 : 0);
  if (attacker.role === 'player') combat.mods.firstShot = 1;
  // Defensa
  const def = target.def * (skill.special === 'pierce' ? 0.4 : pierces(g, attacker, skill));
  dmg *= 60 / (60 + def);
  dmg *= 0.9 + g.rng.next() * 0.2;
  return { dmg: Math.max(1, Math.round(dmg)), crit, miss: false };
}

/** Probabilidad de aplicar un estado al ACERTAR (maestría 2 y Mente clara incluidas). */
function statusChanceBonus(g: Game, skillId: string): number {
  return masteryOf(g, skillId).chance + (perks(g).has('mente_clara') ? 0.1 : 0);
}

export interface SkillPreview {
  min: number;
  max: number;
  critMul: number;
  crit: number;
  hits: number;
  /** Probabilidad de acertar contra este objetivo (evasión y ceguera). */
  hitChance: number;
  /** Probabilidad de cada estado al acertar. */
  status: { id: StatusId; chance: number }[];
  targetName: string;
  /** Efecto del elemento contra el objetivo: 'debil' | 'resiste' | ''. */
  element: '' | 'debil' | 'resiste';
}

/**
 * Estimación del daño de un ataque del jugador contra un objetivo. Usa el mismo cálculo que el
 * golpe real (hitBase); deja fuera el azar y las sinergias que dependen de la tirada.
 */
export function skillPreview(g: Game, id: string, targetUid?: string): SkillPreview | null {
  const combat = g.run.combat;
  const raw = SKILLS[id];
  if (!combat || !raw) return null;
  const skill = effectiveSkill(g, raw);
  const pl = combat.allies.find((a) => a.role === 'player');
  const t = enemyAlive(combat).find((e) => e.uid === targetUid) ?? enemyAlive(combat)[0];
  if (!pl || !t) return null;
  const bonus = statusChanceBonus(g, id);
  const status = (raw.apply ?? []).map((a) => ({ id: a.id, chance: Math.round(Math.min(1, a.chance + bonus) * 100) }));
  const evasion = hasStatus(t, 'enraizado') ? 0 : t.evasion + (hasStatus(t, 'sigilo') ? 30 : 0);
  const hitChance = Math.round((1 - evasion / 100) * (hasStatus(pl, 'cegado') ? 0.5 : 1) * 100);
  const el = skillElement(skill.tags);
  const em = elementMul(el, t.element);
  const known = (g.meta.weak[t.refId] ?? []).includes(el as AffinityId) || em < 1;
  const element: SkillPreview['element'] = em > 1 && known ? 'debil' : em < 1 ? 'resiste' : '';
  if (raw.power <= 0) return { min: 0, max: 0, critMul: 1, crit: 0, hits: 0, hitChance, status, targetName: t.name, element };
  const sacrificeMul = raw.special === 'sacrifice' && !combat.allies.some((a) => a.role === 'summon' && a.hp > 0) ? 0.4 : 1;
  let { dmg, critChance } = hitBase(g, combat, pl, t, skill, sacrificeMul);
  const def = t.def * (skill.special === 'pierce' ? 0.4 : pierces(g, pl, skill));
  dmg *= 60 / (60 + def);
  return {
    min: Math.max(1, Math.round(dmg * 0.9)),
    max: Math.max(1, Math.round(dmg * 1.1)),
    critMul: perks(g).has('ojo_critico') ? 1.95 : 1.75,
    crit: Math.round(Math.min(100, Math.max(0, critChance))),
    hits: (raw.hits ?? 1) + masteryOf(g, id).hits,
    hitChance,
    status,
    targetName: t.name,
    element,
  };
}

function discover(g: Game, id: string): void {
  if (g.run.story) return; // en la historia no se descubren sinergias del códice
  if (!g.run.synergiesFound.includes(id)) {
    g.run.synergiesFound.push(id);
    const isNew = !g.meta.codex.synergies.includes(id);
    if (isNew) {
      g.meta.codex.synergies.push(id);
      g.push({ type: 'synergy', id });
      g.resonance(6);
    }
    g.run.combat?.log.push(`✦ Sinergia: ${SYNERGY_BY_ID[id].name}`);
  }
}

function synergyApi(g: Game, combat: CombatState, attacker: Combatant, target: Combatant, skill: SkillDef, dmg: number): SynergyApi & StartApi {
  const api = {
    skill,
    attacker,
    target,
    enemies: enemyAlive(combat),
    allies: allyAlive(combat),
    lastTags: combat.lastTags,
    dmg,
    has: hasStatus,
    apply: (c: Combatant, s: StatusId, t: number, p?: number) => addStatus(combat, c, s, t, p ?? Math.round(attacker.mag * 0.2)),
    remove: removeStatus,
    hurt: (c: Combatant, a: number) => {
      const real = dealDamage(g, combat, c, a, attacker);
      combat.log.push(`  ✦ ${real} a ${c.name}`);
    },
    heal: (c: Combatant, a: number) => {
      healUnit(g, c, a);
    },
    chance: (p: number) => g.rng.chance(p),
    log: (t: string) => combat.log.push(t),
    // Campos de StartApi (no usados en hit/cast)
    classId: g.p.classId,
    affinities: g.p.affinities,
    skills: g.p.skills,
    player: combat.allies[0],
    mods: combat.mods,
  };
  return api;
}

/** Aplica estados de una habilidad a un objetivo. */
function applyStatuses(g: Game, combat: CombatState, attacker: Combatant, target: Combatant, list: StatusApply[] | undefined, chanceBonus = 0): void {
  if (!list) return;
  const bonus = attacker.role === 'player' && target.side === 'enemy' ? chanceBonus + (perks(g).has('mente_clara') ? 0.1 : 0) : 0;
  for (const st of list) {
    if (!g.rng.chance(Math.min(1, st.chance + bonus))) continue;
    let power = Math.round((st.power ?? 0) * Math.max(attacker.atk, attacker.mag));
    if (st.id === 'quemadura' && attacker.role === 'player' && awPassive(g) === 'llamas_eternas') power = Math.round(power * 1.5);
    if (st.id === 'quemadura' && attacker.role === 'player' && g.p.primaryAffinity === 'fuego') power = Math.round(power * 1.5);
    addStatus(combat, target, st.id, st.turns, power);
    if (attacker.role === 'player' && target.side === 'enemy') {
      if (st.id === 'congelado' && awPassive(g) === 'glaciar') addStatus(combat, attacker, 'escudo', 3, Math.round(attacker.mag));
      if (awPassive(g) === 'cielo_abierto' && g.rng.chance(0.4)) {
        const others = enemyAlive(combat).filter((e) => e !== target);
        if (others.length) addStatus(combat, g.rng.pick(others), st.id, st.turns, power);
      }
    }
  }
}

// =====================================================================
// Acciones del jugador
// =====================================================================

export type PlayerAction =
  | { type: 'skill'; id: string; target?: string; boost?: boolean }
  | { type: 'item'; id: string }
  | { type: 'defend' }
  | { type: 'flee' };

/** ¿Puedes dar la orden de Mariscal? (una sombra Mariscal viva, 1 de Impulso y sin recuperación) */
export function marshalReady(combat: CombatState): boolean {
  return combat.allies.some((a) => a.role === 'summon' && a.hp > 0 && a.tags.includes('doble')) && (combat.impulse ?? 0) >= 1 && !(combat.mods.marshalCd ?? 0) && !combat.mods.marshal;
}

/** Orden de Mariscal: gasta 1 de Impulso; tus sombras Mariscal atacan dos veces esta ronda y luego descansan 2. */
export function marshalOrder(g: Game): void {
  const combat = g.run.combat;
  if (!combat || !marshalReady(combat)) return;
  combat.impulse = (combat.impulse ?? 0) - 1;
  combat.mods.marshal = 1;
  combat.mods.marshalCd = 3;
  combat.log.push('👑 Orden de Mariscal: tus sombras de mayor rango atacarán dos veces esta ronda.');
}

export function skillUsable(g: Game, id: string): { ok: boolean; why?: string } {
  const c = g.run.combat!;
  const s = SKILLS[id];
  if (!s) return { ok: false };
  const pl = c.allies[0];
  if (skillCost(g, id) > g.p.mp) return { ok: false, why: 'Maná insuficiente' };
  if ((c.cooldowns[id] ?? 0) > 0) return { ok: false, why: `Recarga ${c.cooldowns[id]}` };
  if (s.special === 'sacrifice' && !c.allies.some((a) => a.role === 'summon' && a.hp > 0) && s.target !== 'all') {
    return { ok: true, why: 'Sin invocación: daño reducido' };
  }
  void pl;
  return { ok: true };
}

function applyDefend(g: Game, combat: CombatState, pl: Combatant): void {
  combat.defending = true;
  const wall = hasTier(g.p.classId, g.p.level, 'muralla');
  addStatus(combat, pl, 'escudo', 1, Math.round((pl.def * 2 + pl.maxHp * 0.08) * (wall ? 1.5 : 1)));
  if (wall) {
    addStatus(combat, pl, 'provocar', 1, 0);
    combat.log.push('🧱 Muralla: provocas a los enemigos.');
  }
  g.p.mp = Math.min(g.d.maxMp, g.p.mp + Math.round(g.d.maxMp * 0.12));
  combat.log.push('Te pones en guardia y recuperas algo de maná.');
  if (classPassive(g) === 'combo') combat.mods.combo = 0;
}

export function playerAct(g: Game, action: PlayerAction): void {
  const combat = g.run.combat;
  if (!combat || combat.finished) return;
  const pl = combat.allies[0];
  combat.log = combat.log.slice(-30);
  combat.log.push(`— Turno ${combat.turn} —`);
  combat.defending = false;
  // La guardia cuenta desde que la eliges, también contra los enemigos más rápidos.
  let guarded = false;
  if (action.type === 'defend' && !hasStatus(pl, 'aturdido')) {
    applyDefend(g, combat, pl);
    guarded = true;
  }
  // Orden por velocidad: los enemigos más rápidos que tú actúan antes.
  const plSpeed = pl.speed ?? pl.agi;
  const early = enemyAlive(combat).filter((e) => (e.speed ?? e.agi) > plSpeed && !e.broken);
  if (early.length) {
    enemiesTurn(g, combat, early);
    if (checkEnd(g, combat)) return;
  }
  if (action.type === 'skill' && action.boost && (combat.impulse ?? 0) > 0) {
    combat.mods.boost = combat.impulse ?? 0;
    combat.impulse = 0;
  }

  const plStunned = hasStatus(pl, 'aturdido') || (hasStatus(pl, 'congelado') && g.rng.chance(0.5)) || (hasStatus(pl, 'paralizado') && g.rng.chance(0.5));
  const wasRooted = hasStatus(pl, 'enraizado');
  consumeControl(pl);
  // Historia: Adri todavía es novato y a veces duda (nunca dos turnos seguidos).
  const doubts = action.type === 'skill' && !!combat.mods.hesitate && !combat.mods.doubted && g.rng.chance(combat.mods.hesitate);
  if (combat.mods.hesitate) combat.mods.doubted = doubts ? 1 : 0;
  if (doubts && !plStunned) {
    combat.log.push('Te bloqueas pensando cuál es la mejor opción. Cuando te decides, ya es tarde.');
  } else if (plStunned) {
    combat.log.push('Estás aturdido y no puedes actuar.');
  } else {
    switch (action.type) {
      case 'skill':
        useSkill(g, combat, pl, SKILLS[action.id], action.target);
        if (perks(g).has('doble_paso') && g.rng.chance(0.1) && enemyAlive(combat).length) {
          combat.log.push('💨 Doble paso: golpeas otra vez.');
          useSkill(g, combat, pl, SKILLS.atacar, action.target, true);
        }
        if (pl.role === 'player' && awPassive(g) === 'trueno_celeste' && g.rng.chance(0.2) && enemyAlive(combat).length) {
          combat.log.push('⚡ ¡Trueno celeste! Actúas otra vez.');
          useSkill(g, combat, pl, SKILLS.atacar, action.target, true);
        }
        break;
      case 'item':
        useCombatItem(g, combat, pl, action.id);
        break;
      case 'defend':
        if (!guarded) applyDefend(g, combat, pl);
        break;
      case 'flee': {
        if (!combat.canFlee) {
          combat.log.push('No hay escapatoria.');
          break;
        }
        const avgAgi = enemyAlive(combat).reduce((s, e) => s + e.agi, 0) / Math.max(1, enemyAlive(combat).length);
        const chance = Math.max(0.15, Math.min(0.85, 0.45 + (pl.agi - avgAgi) / 100));
        if (!wasRooted && g.rng.chance(chance)) {
          combat.finished = 'fled';
          combat.log.push('Consigues huir.');
          syncBack(g, combat);
          return;
        }
        combat.log.push('¡No consigues escapar!');
        break;
      }
    }
  }
  combat.mods.boost = 0;
  if (checkEnd(g, combat)) return;
  alliesTurn(g, combat);
  if (checkEnd(g, combat)) return;
  enemiesTurn(g, combat, enemyAlive(combat).filter((e) => !early.includes(e)));
  endOfRound(g, combat);
  checkEnd(g, combat);
}

/** ¿Actúa este enemigo antes que tú? */
export function actsFirst(combat: CombatState, e: Combatant): boolean {
  const pl = combat.allies.find((a) => a.role === 'player');
  return !!pl && (e.speed ?? e.agi) > (pl.speed ?? pl.agi);
}

/** ¿Se puede usar este objeto ahora? (evita gastarlo sin efecto) */
export function combatItemUsable(combat: CombatState, id: string): boolean {
  if (id === 'bomba_humo') return combat.canFlee;
  if (POTIONS.includes(id)) return (combat.potions ?? 0) < (combat.mods.potionCap ?? POTION_LIMIT);
  return true;
}

function useCombatItem(g: Game, combat: CombatState, pl: Combatant, id: string): void {
  if (!combatItemUsable(combat, id)) {
    combat.log.push(POTIONS.includes(id) ? `Ya has usado ${combat.mods.potionCap ?? POTION_LIMIT} pociones en este combate.` : 'El humo no serviría de nada aquí.');
    return;
  }
  if (!g.consume(id)) return;
  if (POTIONS.includes(id)) combat.potions = (combat.potions ?? 0) + 1;
  const name = CONSUMABLES[id]?.name ?? id;
  switch (id) {
    case 'pocion_s': healUnit(g, pl, pl.maxHp * 0.3); break;
    case 'pocion_m': healUnit(g, pl, pl.maxHp * 0.6); break;
    case 'pocion_l': healUnit(g, pl, pl.maxHp); break;
    case 'eter': g.p.mp = Math.min(g.d.maxMp, g.p.mp + Math.round(g.d.maxMp * 0.5)); break;
    case 'elixir': pl.hp = pl.maxHp; g.p.mp = g.d.maxMp; break;
    case 'antidoto': pl.statuses = pl.statuses.filter((s) => !NEGATIVE.includes(s.id)); break;
    case 'panacea': pl.statuses = pl.statuses.filter((s) => !NEGATIVE.includes(s.id)); healUnit(g, pl, pl.maxHp * 0.25); break;
    case 'eter_m': g.p.mp = g.d.maxMp; break;
    case 'pergamino_fuego':
      for (const e of enemyAlive(combat)) {
        const d = dealDamage(g, combat, e, Math.max(pl.mag, pl.atk) * 1.6, pl);
        addStatus(combat, e, 'quemadura', 2, Math.round(pl.mag * 0.2));
        combat.log.push(`🔥 ${d} a ${e.name}`);
      }
      break;
    case 'bomba_humo':
      if (combat.canFlee) {
        combat.finished = 'fled';
        combat.log.push('💨 Desapareces entre el humo.');
        syncBack(g, combat);
        return;
      }
      combat.log.push('El humo no sirve de nada aquí.');
      break;
  }
  combat.log.push(`Usas ${name}.`);
}

function pickTarget(_g: Game, combat: CombatState, targetUid?: string): Combatant | undefined {
  const alive = enemyAlive(combat);
  return alive.find((e) => e.uid === targetUid) ?? alive.find((e) => hasStatus(e, 'marca')) ?? alive[0];
}

/** El ataque con sus mejoras de maestría aplicadas (golpes, estados, turnos…). */
function masteredSkill(g: Game, skill: SkillDef): SkillDef {
  const m = masteryOf(g, skill.id);
  const hits = (skill.hits ?? 1) + m.hits;
  return {
    ...skill,
    hits: hits > 1 ? hits : skill.hits,
    cooldown: skill.cooldown ? Math.max(0, skill.cooldown - m.cooldown) : skill.cooldown,
    heal: skill.heal ? skill.heal * (1 + m.heal) : skill.heal,
    shield: skill.shield ? skill.shield * (1 + m.shield) : skill.shield,
    apply: [...(skill.apply ?? []).map((a) => ({ ...a, turns: a.turns + m.turns })), ...m.extra],
    self: [...(skill.self ?? []).map((a) => ({ ...a, turns: a.turns + m.turns })), ...m.selfExtra],
  };
}

function useSkill(g: Game, combat: CombatState, user: Combatant, skill: SkillDef, targetUid?: string, free = false): void {
  if (!skill) return;
  if (user.role === 'player') skill = masteredSkill(g, skill);
  const boost = user.role === 'player' && !free ? combat.mods.boost ?? 0 : 0;
  combat.mods.boost = 0;
  if (boost) combat.log.push(`⚡ Impulso ×${boost}.`);
  if (!free) {
    const cost = user.role === 'player' ? skillCost(g, skill.id) : skill.cost;
    if (cost > g.p.mp) {
      combat.log.push('No tienes maná suficiente.');
      return;
    }
    g.p.mp -= cost;
    if (skill.cooldown) combat.cooldowns[skill.id] = skill.cooldown + 1;
    if (user.role === 'player') trainSkill(g, combat, skill);
  }
  combat.log.push(`Usas ${skill.name}.`);
  const target = pickTarget(g, combat, targetUid);
  const passive = classPassive(g);
  if (passive === 'combo') combat.mods.combo = skill.id === 'atacar' ? 0 : (combat.mods.combo ?? 0) + 1;

  // Tags efectivos (prisma, flecha elemental)
  const effSkill = effectiveSkill(g, skill);

  // Sinergias al lanzar
  if (target) {
    for (const syn of SYNERGIES.filter((s) => s.when === 'cast')) {
      const api = synergyApi(g, combat, user, target, effSkill, 0);
      if (syn.check(api)) {
        syn.run(api);
        discover(g, syn.id);
      }
    }
  }

  // Afinidad usada → dominio
  for (const t of effSkill.tags) {
    if (g.p.affinities.includes(t as AffinityId)) g.addMastery(t as AffinityId, effSkill.affinity === t ? 2 : 1);
  }

  // Especiales sin daño
  switch (skill.special) {
    case 'mana':
      g.p.mp = Math.min(g.d.maxMp, g.p.mp + Math.round(g.d.maxMp * 0.4));
      combat.log.push('Recuperas maná.');
      break;
    case 'sobrecarga':
      combat.impulse = Math.min(3, (combat.impulse ?? 0) + 2);
      combat.log.push('⚡ Tus reflejos se disparan: +2 de Impulso.');
      break;
    case 'command':
      combat.mods.command = 1;
      combat.log.push('Tus invocaciones atacarán dos veces.');
      break;
    case 'counter':
      combat.mods.counter = 3;
      break;
    case 'extract':
      extractShadow(g, combat);
      break;
  }

  // Invocación
  if (skill.summon) {
    const ms = user.role === 'player' ? masteryOf(g, skill.id) : undefined;
    const base = SUMMONS[skill.summon]?.count ?? 1;
    const made = makeSummon(g, combat, skill.summon, base + (ms?.summonCount ?? 0) + (boost ? 1 : 0));
    const extraTurns = (ms?.summonTurns ?? 0) + (hasTier(g.p.classId, g.p.level, 'legion_mayor') ? 2 : 0);
    for (const m of made) {
      if (m.summonTurns !== undefined && m.summonTurns < 900) m.summonTurns += extraTurns;
      if (combat.mods.summonShield) addStatus(combat, m, 'escudo', 3, Math.round(m.maxHp * 0.3));
    }
    combat.log.push(`Invocas: ${made.map((m) => m.name).join(', ')}.`);
  }

  // Curación y escudos
  const allies = allyAlive(combat);
  const healTargets = skill.target === 'allies' ? allies : [user];
  if (skill.heal) {
    for (const a of healTargets) {
      const v = healUnit(g, a, (user.mag * skill.heal * 1.6 + a.maxHp * 0.05) * (1 + boost * 0.3));
      if (v) combat.log.push(`💚 ${a.name} +${v}`);
    }
  }
  if (skill.shield) {
    const base = skill.scale === 'atk' ? user.atk : skill.scale === 'mag' ? user.mag : (user.atk + user.mag) / 2;
    for (const a of healTargets) addStatus(combat, a, 'escudo', 3, Math.round(base * skill.shield + user.def));
    combat.log.push(`🛡️ Escudo ${skill.target === 'allies' ? 'para el grupo' : ''}`.trim());
  }
  if (skill.self) for (const a of skill.target === 'allies' ? allies : [user]) applyStatuses(g, combat, user, a, skill.self);
  if (skill.special === 'cleanse') for (const a of allies) a.statuses = a.statuses.filter((s) => !NEGATIVE.includes(s.id));

  // Daño
  if (skill.power > 0) {
    let powerMul = 1 + boost * 0.3;
    if (skill.special === 'sacrifice') {
      const sm = combat.allies.find((a) => a.role === 'summon' && a.hp > 0);
      if (sm) {
        sm.hp = 0;
        combat.log.push(`Sacrificas a ${sm.name}.`);
      } else powerMul *= 0.4;
    }
    const enemies = enemyAlive(combat);
    let targets: Combatant[] = [];
    if (skill.target === 'all') targets = enemies;
    else if (skill.target === 'random' && enemies.length) {
      // Primero un enemigo distinto por salto; solo se repite cuando ya han recibido todos.
      const order = g.rng.shuffle([...enemies]);
      targets = Array.from({ length: skill.hits ?? 1 }, (_, i) => (i < order.length ? order[i] : g.rng.pick(enemies)));
    }
    else if (target) targets = Array.from({ length: skill.hits ?? 1 }, () => target);
    if (skill.target === 'all' && (skill.hits ?? 1) > 1) targets = targets.flatMap((t) => Array.from({ length: skill.hits! }, () => t));
    for (const t of targets) {
      if (t.hp <= 0) continue;
      hitTarget(g, combat, user, t, effSkill, powerMul);
    }
    if (skill.special === 'splash' && target) {
      for (const e of enemyAlive(combat)) {
        if (e === target) continue;
        const d = dealDamage(g, combat, e, Math.max(atkOrMag(user) * skill.power * 0.35 * (60 / (60 + e.def)), 1), user);
        combat.log.push(`💥 Salpica: ${d} a ${e.name}`);
        if (e.hp > 0 && skill.apply && g.rng.chance(0.5)) applyStatuses(g, combat, user, e, skill.apply.slice(0, 1));
      }
    }
    if (skill.special === 'drain_light') healUnit(g, user, user.maxHp * 0.08);
    if (skill.special === 'spread' && target) {
      for (const st of target.statuses.filter((s) => NEGATIVE.includes(s.id))) {
        for (const e of enemyAlive(combat)) if (e !== target) addStatus(combat, e, st.id, st.turns, st.power);
      }
    }
    if (hasStatus(user, 'sigilo') && user.role === 'player' && skill.id !== 'atacar' || hasStatus(user, 'sigilo') && skill.power > 0) {
      removeStatus(user, 'sigilo');
    }
  } else if (skill.apply) {
    // Habilidades sin daño que aplican estados (debuffs a todos)
    const targets = skill.target === 'all' ? enemyAlive(combat) : target ? [target] : [];
    for (const t of targets) applyStatuses(g, combat, user, t, skill.apply);
  }
  combat.lastTags = effSkill.tags;
}

function hitTarget(g: Game, combat: CombatState, user: Combatant, t: Combatant, skill: SkillDef, powerMul: number, chained = false): void {
  const res = computeHit(g, combat, user, t, skill, powerMul);
  if (res.miss) {
    combat.log.push(`${t.name} esquiva.`);
    return;
  }
  let dmg = res.dmg;
  // Sinergias de golpe
  if (user.side === 'ally') {
    for (const syn of SYNERGIES.filter((s) => s.when === 'hit')) {
      const api = synergyApi(g, combat, user, t, skill, dmg);
      api.crit = res.crit;
      if (syn.check(api)) {
        syn.run(api);
        dmg = Math.round(api.dmg);
        discover(g, syn.id);
      }
    }
  }
  const el = skillElement(skill.tags);
  const real = dealDamage(g, combat, t, dmg, user, el, skill.scale === 'mag' || skill.tags.includes('magico'));
  const em = user.side === 'ally' ? elementMul(el, t.element) : 1;
  if (user.role === 'player' && res.crit && hasB(g, 'd_monarca_espada') && !chained) {
    const sh = combat.allies.find((a) => a.role === 'summon' && a.hp > 0);
    if (sh && t.hp > 0) {
      combat.log.push(`🌑 Espada y sombra: ${sh.name} ataca a ${t.name}.`);
      hitTarget(g, combat, sh, t, { ...SKILLS.atacar, tags: ['fisico', 'sombra'] }, 1, true);
    }
  }
  if (user.role === 'player' && res.crit && classPassive(g) === 'colmillos') combat.impulse = Math.min(3, (combat.impulse ?? 0) + 1);
  if (user.side === 'ally' && real > 0) {
    const key = user.role === 'player' ? skill.name : user.name;
    (combat.dmgBy ??= {})[key] = (combat.dmgBy[key] ?? 0) + real;
    if (user.role === 'player' && real > (combat.bestHit?.dmg ?? 0)) combat.bestHit = { skill: skill.name, dmg: real, tags: [res.crit ? 'crítico' : '', em > 1 ? 'eficaz' : '', t.broken ? 'roto' : ''].filter(Boolean) };
  }
  combat.log.push(`${res.crit ? '💥 ' : ''}${real} a ${t.name}${res.crit ? ' (crítico)' : ''}${em > 1 ? ' ¡eficaz!' : em < 1 ? ' (resiste)' : ''}${t.hp <= 0 ? ' — derrotado' : ''}`);
  if (user.role === 'player') {
    if (t.hp <= 0 && usesWeapon(skill)) trainWeapon(g, combat);
    // Efecto del arma en ataques que la usan
    const w = g.p.equipment.arma;
    const fx = w?.effect ? WEAPON_EFFECTS[w.effect] : undefined;
    if (fx && t.hp > 0 && usesWeapon(skill)) {
      const gl = GEM_LV_MUL[w?.effectLv ?? 0] ?? 1;
      applyStatuses(g, combat, user, t, [{ id: fx.status, chance: Math.min(0.9, fx.chance * gl), turns: fx.turns, power: fx.power * gl }]);
    }
    const ap = awPassive(g);
    const steal = extra(g.p, 'robo') / 100 + (ap === 'noche' ? 0.2 : 0) + (skill.special === 'drain' ? 0.5 : 0) + (g.p.primaryAffinity === 'sombra' ? 0.08 : 0);
    if (steal > 0) healUnit(g, user, real * steal);
    if (ap === 'sol_naciente' && skill.tags.includes('fuego')) for (const a of allyAlive(combat)) healUnit(g, a, real * 0.1);
    if (ap === 'tormenta_negra' && res.crit) {
      const others = enemyAlive(combat).filter((e) => e !== t);
      if (others.length) {
        const o = g.rng.pick(others);
        const d2 = dealDamage(g, combat, o, real * 0.5, user);
        combat.log.push(`⚡ El rayo negro salta: ${d2} a ${o.name}`);
      }
    }
    if (ap === 'resplandor' && g.rng.chance(0.3)) addStatus(combat, t, 'cegado', 1, 0);
  }
  if (user.role === 'summon' && classPassive(g) === 'espectral') addStatus(combat, t, 'sangrado', 2, Math.round(user.atk * 0.2));
  if (t.hp > 0) applyStatuses(g, combat, user, t, skill.apply, user.role === 'player' ? masteryOf(g, skill.id).chance : 0);
  if (user.side === 'ally' && t.side === 'enemy') guardHit(g, combat, user, t, skill, res.crit);
  if (user.role === 'player') {
    const m = masteryOf(g, skill.id);
    if (t.hp > 0 && m.stun && g.rng.chance(m.stun)) addStatus(combat, t, 'aturdido', 1, 0);
    if (res.crit && hasTier(g.p.classId, g.p.level, 'filo_letal') && t.hp > 0) addStatus(combat, t, 'sangrado', 2, Math.round(user.atk * 0.2));
    if (res.crit && skill.scale === 'mag' && hasTier(g.p.classId, g.p.level, 'sobrecarga_arcana')) g.p.mp = Math.min(g.d.maxMp, g.p.mp + 3);
    // Rayo: velocidad y parálisis. Un golpe de rayo puede paralizar (15 %).
    if (t.hp > 0 && skill.tags.includes('rayo') && g.p.primaryAffinity === 'rayo' && g.rng.chance(0.15)) addStatus(combat, t, 'paralizado', 1, 0);
    // Hielo: cada golpe de hielo acumula escarcha.
    if (t.hp > 0 && skill.tags.includes('hielo') && g.p.affinities.includes('hielo') && !skill.apply?.some((a) => a.id === 'escarcha')) addStatus(combat, t, 'escarcha', 3, 0);
    if (m.chain && !chained) {
      const others = g.rng.shuffle(enemyAlive(combat).filter((e) => e !== t)).slice(0, m.chain);
      for (const o of others) {
        combat.log.push(`⚡ Salta a ${o.name}.`);
        hitTarget(g, combat, user, o, skill, powerMul * 0.5, true);
      }
    }
  }
}

/** Golpes que bajan la guardia: debilidad elemental, críticos y ataques que rompen. */
function guardHit(g: Game, combat: CombatState, user: Combatant, t: Combatant, skill: SkillDef, crit: boolean): void {
  if (t.hp <= 0 || t.guard === undefined || t.broken) return;
  const el = skillElement(skill.tags);
  const weak = !!el && elementMul(el, t.element) > 1;
  const holy = el === 'luz' && t.tags.some((x) => HOLY_BANE.includes(x));
  let gd = weak || holy ? 1 : crit ? 1 : 0;
  if (skill.tags.includes('romper')) gd += 1;
  if (skill.special === 'nodos') gd += 2;
  if (skill.special === 'cortocircuito') gd += 1;
  if (user.role === 'player' && hasB(g, 'b_thomas_puno') && gd > 0) gd *= 2;
  if (user.role === 'player') {
    gd += masteryOf(g, skill.id).guard;
    if (gd > 0 && skill.tags.includes('tierra')) gd += 1;
    if (gd > 0 && skill.scale === 'mag' && hasTier(g.p.classId, g.p.level, 'archimago')) gd += 1;
  }
  if (weak && el) {
    const known = (g.meta.weak[t.refId] ??= []);
    if (!known.includes(el)) {
      known.push(el);
      combat.log.push(`🔎 Debilidad descubierta: ${t.name} es débil a ${el}.`);
    }
  }
  if (gd <= 0) return;
  t.guard = Math.max(0, t.guard - gd);
  if (t.guard === 0) {
    t.broken = 1;
    combat.log.push(`💥 ¡GUARDIA ROTA! ${t.name} pierde su turno y recibe +50 % de daño.`);
    if (t.kit && BOSS_KITS[t.kit]?.ward) combat.log.push(`🔌 ${BOSS_KITS[t.kit].ward!.off}`);
    if (t.charge) {
      combat.log.push('✖ Interrumpes su ataque cargado.');
      t.charge = undefined;
      planIntent(g, t);
    }
  }
}

function atkOrMag(c: Combatant): number {
  return Math.max(c.atk, c.mag);
}

function totalInt(g: Game): number {
  return g.p.stats.int;
}

function extractShadow(g: Game, combat: CombatState): void {
  const candidates = combat.fallen
    .map((id) => [...ENEMIES, ...BOSSES].find((e) => e.id === id))
    .filter((e): e is EnemyDef => !!e);
  if (!candidates.length) {
    combat.log.push('No hay ningún caído del que extraer una sombra.');
    return;
  }
  const best = candidates.find((e) => e.boss && e.shadow) ?? candidates.find((e) => e.shadow) ?? candidates[0];
  const sid = best.shadow ?? 'sombra_esqueleto';
  if (g.rng.chance(best.boss ? 0.6 : 0.85)) {
    combat.log.push(`«Levántate». La sombra de ${best.name} se alza.`);
    if (g.p.shadows.length < 6 && !g.p.shadows.includes(sid)) {
      g.addShadow(sid);
      g.resonance(5);
      g.say('EXTRACCIÓN DE SOMBRAS', [`La sombra «${SUMMONS[sid].name}» se une a tu ejército de forma permanente.`], 'epic');
    }
    makeSummon(g, combat, sid, 1);
  } else {
    combat.log.push('La extracción falla. La sombra se disipa.');
  }
  combat.fallen = combat.fallen.filter((f) => f !== best.id);
}

// =====================================================================
// IA de aliados y enemigos
// =====================================================================

function alliesTurn(g: Game, combat: CombatState): void {
  const reps = combat.mods.command ? 2 : 1;
  combat.mods.command = 0;
  const marshal = combat.mods.marshal ?? 0;
  combat.mods.marshal = 0;
  if ((combat.mods.marshalCd ?? 0) > 0) combat.mods.marshalCd--;
  for (const a of [...combat.allies]) {
    if (a.role === 'player' || a.hp <= 0) continue;
    if (!enemyAlive(combat).length) return;
    const stunned = hasStatus(a, 'aturdido');
    consumeControl(a);
    if (stunned) continue;
    const times = a.role === 'summon' ? reps * (a.tags.includes('doble') && marshal ? 2 : 1) : 1;
    for (let i = 0; i < times; i++) {
      if (!enemyAlive(combat).length) return;
      if (a.role === 'summon') summonAct(g, combat, a);
      else companionAct(g, combat, a);
    }
  }
}

function summonAct(g: Game, combat: CombatState, s: Combatant): void {
  const def = SUMMONS[s.refId];
  if (def?.healer) {
    const hurtAlly = allyAlive(combat).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
    if (hurtAlly && hurtAlly.hp < hurtAlly.maxHp * 0.8) {
      const v = healUnit(g, hurtAlly, s.atk * def.healer * 2);
      combat.log.push(`${s.name} cura a ${hurtAlly.name} (+${v}).`);
      return;
    }
  }
  const t = pickTarget(g, combat);
  if (!t) return;
  const skill: SkillDef = { ...SKILLS.atacar, tags: ['fisico', ...s.tags] };
  combat.log.push(`${s.name} ataca.`);
  hitTarget(g, combat, s, t, skill, 1);
}

function companionAct(g: Game, combat: CombatState, c: Combatant): void {
  const t = enemyAlive(combat).sort((x, y) => x.hp - y.hp)[0];
  if (!t) return;
  // Postura de apoyo: cura al más herido si alguien lo necesita.
  if (c.tags.includes('postura_apoyo')) {
    const hurt = allyAlive(combat).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
    if (hurt && hurt.hp < hurt.maxHp * 0.6 && g.rng.chance(0.6)) {
      const v = healUnit(g, hurt, c.atk * 1.3);
      combat.log.push(`${c.name} atiende a ${hurt.name} (+${v}).`);
      return;
    }
  }
  const cls = c.refId;
  if (g.rng.chance(0.35)) {
    switch (cls) {
      case 'sanador': {
        const hurtAlly = allyAlive(combat).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
        const v = healUnit(g, hurtAlly, c.atk * 1.8);
        combat.log.push(`${c.name} cura a ${hurtAlly.name} (+${v}).`);
        return;
      }
      case 'guerrero':
        addStatus(combat, c, 'provocar', 2, 0);
        addStatus(combat, c, 'escudo', 2, Math.round(c.atk * 1.5));
        combat.log.push(`${c.name} provoca a los enemigos.`);
        return;
      case 'mago':
        combat.log.push(`${c.name} lanza un hechizo en área.`);
        for (const e of enemyAlive(combat)) hitTarget(g, combat, c, e, { ...SKILLS.atacar, power: 0.7, tags: ['magico'] }, 1);
        return;
      case 'tirador':
        addStatus(combat, t, 'marca', 3, 0);
        combat.log.push(`${c.name} marca a ${t.name}.`);
        return;
      case 'asesino':
        combat.log.push(`${c.name} ataca desde las sombras.`);
        hitTarget(g, combat, c, t, { ...SKILLS.atacar, power: 1.8, tags: ['fisico', 'critico'] }, 1);
        return;
      case 'invocador':
        if (combat.allies.filter((a) => a.role === 'summon').length < 4) {
          const made = makeSummon(g, combat, 'lobo', 1);
          made[0].atk = Math.round(c.atk * 0.6);
          combat.log.push(`${c.name} invoca un lobo.`);
          return;
        }
    }
  }
  combat.log.push(`${c.name} ataca.`);
  hitTarget(g, combat, c, t, { ...SKILLS.atacar, tags: ['fisico'] }, 1);
}

/** IA enemiga: elige la intención según la situación (no al azar). */
function planIntent(g: Game, e: Combatant): void {
  const skills = enemySkills(e);
  const combat = g.run.combat;
  if (e.charge) {
    e.intent = { skill: '_charge', text: `⚠ CARGANDO ${e.charge.text.toUpperCase()} (${e.charge.turns})` };
    return;
  }
  const foes = combat ? allyAlive(combat) : [];
  const friends = combat ? enemyAlive(combat) : [e];
  const pl = foes.find((a) => a.role === 'player');
  const hpPct = e.hp / Math.max(1, e.maxHp);
  const weakest = foes.reduce<Combatant | undefined>((w, a) => (!w || a.hp / a.maxHp < w.hp / w.maxHp ? a : w), undefined);
  // Inteligencia: crece con el rango (los goblins de rango E son torpes; los de rango S, no). Los jefes juegan mejor.
  const rankSmart = [0.3, 0.45, 0.6, 0.72, 0.82, 0.9][Math.min(5, Math.max(0, Math.round((e.level - 1) / 8)))];
  const smart = Math.min(1, rankSmart + (e.boss ? 0.2 : 0));
  const weighted = skills.map((id) => {
    const sk = ENEMY_SKILLS[id] ?? ENEMY_SKILLS.golpe;
    let w = 10;
    if (g.rng.chance(smart)) {
      if (sk.heal) w = hpPct < 0.45 ? 40 : hpPct < 0.7 ? 6 : 0;
      if (sk.shield) w = hasStatus(e, 'escudo') ? 0 : hpPct < 0.6 ? 26 : 8;
      if (sk.special === 'grito') w = friends.length > 1 && !friends.every((f) => hasStatus(f, 'fortalecido')) ? 22 : 2;
      else if (sk.target === 'self' && sk.apply) w = hasStatus(e, sk.apply.id as StatusId) ? 0 : 14;
      if (sk.target === 'all') w = foes.length >= 2 ? 26 : 12;
      if (sk.finisher && weakest && weakest.hp / weakest.maxHp < 0.4) w = 45;
      if (sk.special === 'romper') w = foes.some((a) => hasStatus(a, 'escudo')) ? 40 : 10;
      if (sk.special === 'disipar') w = pl && pl.statuses.some((s) => POSITIVE.includes(s.id)) ? 40 : 3;
      if (sk.special === 'drenar') w = hpPct < 0.6 ? 26 : 10;
      if (sk.special === 'invocar') w = friends.length < 4 ? 20 : 0;
      if (sk.apply && sk.target !== 'self' && pl && hasStatus(pl, sk.apply.id as StatusId)) w *= 0.4;
    } else if (sk.heal && hpPct > 0.7) w = 0;
    return { value: sk.id, weight: w };
  }).filter((x) => x.weight > 0);
  const id = weighted.length ? g.rng.weighted(weighted) : 'golpe';
  const sk = ENEMY_SKILLS[id] ?? ENEMY_SKILLS.golpe;
  e.intent = { skill: sk.id, text: sk.text };
  // Intención detallada: daño aproximado contra ti (o contra todos).
  if (combat && pl && sk.power && !sk.heal && !sk.shield && sk.target !== 'self') {
    const pseudo: SkillDef = { ...SKILLS.atacar, power: sk.power, tags: [] };
    const atkEl = e.element;
    if (sk.element) e.element = sk.element;
    const est = Math.max(1, Math.round(hitBase(g, combat, e, pl, pseudo).dmg * 60 / (60 + pl.def * pierces(g, e, pseudo))));
    e.element = atkEl;
    e.intent.text = `${sk.text} · ⚔ ~${est}${sk.target === 'all' ? ' a todos' : ''}`;
  }
}

const POSITIVE: StatusId[] = ['fortalecido', 'escudo', 'regeneracion', 'sigilo', 'provocar'];

/** Fase 2 de los jefes: por debajo de la mitad de vida se enfurecen una vez. */
function bossPhase(combat: CombatState, e: Combatant): void {
  if (!e.boss || e.hp <= 0 || e.hp > e.maxHp * 0.5 || e.tags.includes('fase2')) return;
  e.tags = [...e.tags, 'fase2'];
  e.atk = Math.round(e.atk * 1.15);
  e.statuses = e.statuses.filter((s) => !NEGATIVE.includes(s.id));
  addStatus(combat, e, 'fortalecido', 2, 0);
  combat.log.push(`⚠ ${e.name} entra en furia: se libera de sus estados y golpea más fuerte.`);
}

/** Mecánicas de jefe al empezar su turno: invocar por umbral de vida, reflejo, cargar el definitivo. Devuelve true si gasta el turno. */
function bossKitTurn(g: Game, combat: CombatState, e: Combatant): boolean {
  const kit = e.kit ? BOSS_KITS[e.kit] : undefined;
  const used = (combat.kitUsed ??= []);
  // Ritual de una sala normal: si no lo cortas a tiempo, golpea a todo tu grupo.
  if (e.charge?.skill === 'ritual') {
    e.charge.turns--;
    if (e.charge.turns > 0) {
      combat.log.push(`🔮 ${e.name} sigue con el ritual (${e.charge.turns}). Mátalo o rompe su guardia.`);
      planIntent(g, e);
      return true;
    }
    e.charge = undefined;
    combat.log.push(`🔮 ¡${e.name} completa el ritual!`);
    for (const t of allyAlive(combat)) {
      let dmg = Math.round(t.maxHp * 0.22);
      if (t.role === 'player' && combat.defending) dmg = Math.round(dmg * 0.4);
      const real = dealDamage(g, combat, t, dmg, e);
      combat.log.push(`  ${real} a ${t.name}${t.hp <= 0 ? ' — cae' : ''}`);
    }
    return true;
  }
  // Fase 2: llega una escolta que sostiene el escudo del jefe mientras viva.
  if (e.boss && (e.phase ?? 0) >= 2 && !used.includes(`${e.uid}:warden`)) {
    used.push(`${e.uid}:warden`);
    const m = spawnMinions(g, combat, '', 1, e);
    if (m[0]) {
      m[0].warden = e.uid;
      m[0].name = `${m[0].name} (escolta)`;
      combat.log.push(`🛡 ${m[0].name} protege a ${e.name}: mientras viva, renueva su escudo.`);
    }
  }
  if (e.boss && combat.enemies.some((w) => w.warden === e.uid && w.hp > 0)) {
    // Renueva (no acumula) un escudo del 6 % de su vida.
    const cap = Math.round(e.maxHp * 0.06);
    const cur = e.statuses.find((x) => x.id === 'escudo');
    if (cur) { cur.power = Math.max(cur.power, cap); cur.turns = Math.max(cur.turns, 2); }
    else e.statuses.push({ id: 'escudo', turns: 2, power: cap });
  }
  // Fase 3: golpe desesperado de dos turnos; romperle la guardia lo cancela y lo deja expuesto.
  if (e.boss && (e.phase ?? 0) >= 3 && kit?.ultimate && !e.charge && !used.includes(`${e.uid}:desp`)) {
    used.push(`${e.uid}:desp`);
    e.charge = { skill: 'ultimate', turns: 2, text: kit.ultimate.name };
    combat.log.push(`⚠ ${e.name} lo apuesta todo a ${kit.ultimate.name}. Rómpele la guardia para cancelarlo o defiéndete.`);
    planIntent(g, e);
    return true;
  }
  if (kit?.summon) {
    kit.summon.at.forEach((at, i) => {
      const key = `${e.uid}:s${i}`;
      if (e.hp <= e.maxHp * at && !used.includes(key)) {
        used.push(key);
        const m = spawnMinions(g, combat, kit.summon!.def, kit.summon!.n, e);
        if (m.length) combat.log.push(`📯 ${e.name} ${kit.summon!.text}: ${m.map((x) => x.name).join(', ')}.`);
      }
    });
  }
  if (e.affixes?.includes('invocador') && e.hp <= e.maxHp * 0.5 && !used.includes(`${e.uid}:inv`)) {
    used.push(`${e.uid}:inv`);
    const m = spawnMinions(g, combat, e.refId, 1, e);
    if (m.length) combat.log.push(`📯 ${e.name} llama refuerzos.`);
  }
  if (e.affixes?.includes('furioso') && e.hp <= e.maxHp * 0.5 && !used.includes(`${e.uid}:fur`)) {
    used.push(`${e.uid}:fur`);
    e.atk = Math.round(e.atk * 1.3);
    combat.log.push(`😡 ${e.name} entra en furia.`);
  }
  if (kit?.reflect && combat.turn % kit.reflect === 0 && !hasStatus(e, 'reflejo')) {
    e.statuses.push({ id: 'reflejo', turns: 1, power: 0 });
    combat.log.push(`🪞 ${e.name} se cubre con un reflejo mágico (devuelve la magia 1 turno).`);
  }
  // Ataque definitivo cargado
  if (e.charge) {
    e.charge.turns--;
    if (e.charge.turns > 0) {
      combat.log.push(`⚠ ${e.name} sigue cargando (${e.charge.turns}).`);
      planIntent(g, e);
      return true;
    }
    const ult = kit?.ultimate;
    e.charge = undefined;
    if (ult) {
      combat.log.push(`☄ ¡${e.name} desata ${ult.name}!`);
      const targets = ult.all ? allyAlive(combat) : [enemyTarget(g, combat, true)];
      for (const t of targets) {
        if (!t || t.hp <= 0) continue;
        const res = computeHit(g, combat, e, t, { ...SKILLS.atacar, power: ult.power, tags: [] });
        if (res.miss) { combat.log.push(`  ${t.name} lo esquiva.`); continue; }
        let dmg = res.dmg;
        if (t.role === 'player' && combat.defending) dmg = Math.round(dmg * 0.4);
        const real = dealDamage(g, combat, t, dmg, e);
        combat.log.push(`  ${real} a ${t.name}${t.hp <= 0 ? ' — cae' : ''}`);
      }
    }
    return true;
  }
  if (kit?.ultimate && combat.turn > 1 && combat.turn % kit.ultimate.every === 0) {
    e.charge = { skill: 'ultimate', turns: kit.ultimate.charge, text: kit.ultimate.name };
    combat.log.push(`⚠ ${e.name} ${kit.ultimate.text}… Rompe su guardia o defiéndete.`);
    planIntent(g, e);
    return true;
  }
  return false;
}

function enemiesTurn(g: Game, combat: CombatState, list: Combatant[]): void {
  for (const e of list) {
    if (e.hp <= 0) continue;
    if (!allyAlive(combat).length) return;
    if (e.broken) {
      e.broken = 0;
      e.guard = e.guardMax;
      combat.log.push(`${e.name} se recupera de la rotura.`);
      if (e.kit && BOSS_KITS[e.kit]?.ward) combat.log.push(`🛡 ${BOSS_KITS[e.kit].ward!.on}`);
      consumeControl(e);
      planIntent(g, e);
      continue;
    }
    const stunned = hasStatus(e, 'aturdido');
    const frozen = hasStatus(e, 'congelado');
    const para = hasStatus(e, 'paralizado');
    consumeControl(e);
    if (stunned) {
      combat.log.push(`${e.name} está aturdido.`);
      planIntent(g, e);
      continue;
    }
    const frozenSkip = awPassive(g) === 'escarcha_eterna' ? 1 : 0.5;
    if (frozen && g.rng.chance(frozenSkip)) {
      combat.log.push(`${e.name} está congelado.`);
      planIntent(g, e);
      continue;
    }
    if (para && g.rng.chance(0.5)) {
      combat.log.push(`${e.name} está paralizado.`);
      planIntent(g, e);
      continue;
    }
    if (e.hp <= 0) continue; // murió por daño reflejado antes de su turno
    bossPhase(combat, e);
    if (bossKitTurn(g, combat, e)) continue;
    enemyAction(g, combat, e);
    // Jefes en fase 2: 30 % de probabilidad de actuar otra vez
    if (e.hp > 0 && e.boss && e.tags.includes('fase2') && allyAlive(combat).length && g.rng.chance(0.2)) {
      planIntent(g, e);
      combat.log.push(`⚡ ${e.name} vuelve a atacar.`);
      enemyAction(g, combat, e);
    }
    planIntent(g, e);
  }
}

function enemyAction(g: Game, combat: CombatState, e: Combatant): void {
  {
    const sk = ENEMY_SKILLS[e.intent?.skill ?? 'golpe'] ?? ENEMY_SKILLS.golpe;
    if (sk.special === 'invocar') {
      const kind = e.hunter?.cls === 'invocador' ? 'lobo_colmillo' : '';
      const m = spawnMinions(g, combat, kind, 1, e);
      combat.log.push(m.length ? `${e.name} invoca: ${m.map((x) => x.name).join(', ')}.` : `${e.name} intenta llamar refuerzos, pero no llega nadie.`);
      return;
    }
    if (sk.special === 'grito') {
      for (const f of enemyAlive(combat)) addStatus(combat, f, 'fortalecido', 2, 0);
      combat.log.push(`${e.name} usa ${sk.name}: sus aliados se fortalecen.`);
      return;
    }
    if (sk.target === 'self') {
      if (sk.heal) {
        const v = healUnit(g, e, e.maxHp * sk.heal);
        combat.log.push(`${e.name} se regenera (+${v}).`);
      }
      if (sk.shield) addStatus(combat, e, 'escudo', 2, Math.round(e.maxHp * sk.shield));
      if (sk.apply) addStatus(combat, e, sk.apply.id as StatusId, sk.apply.turns, 0);
      if (!sk.heal) combat.log.push(`${e.name} usa ${sk.name}.`);
    } else {
      const targets = sk.target === 'all' ? allyAlive(combat) : [enemyTarget(g, combat, sk.finisher)];
      combat.log.push(`${e.name} usa ${sk.name}.`);
      for (const t of targets) {
        if (e.hp <= 0) break; // un contraataque puede haberlo derribado a mitad del área
        if (!t || t.hp <= 0) continue;
        if (sk.special === 'romper' && hasStatus(t, 'escudo')) {
          removeStatus(t, 'escudo');
          combat.log.push(`  🛡💥 Rompe el escudo de ${t.name}.`);
        }
        if (sk.special === 'disipar') {
          const had = t.statuses.filter((s) => POSITIVE.includes(s.id));
          t.statuses = t.statuses.filter((s) => !POSITIVE.includes(s.id));
          if (had.length) combat.log.push(`  ✖ Anula tus mejoras (${had.map((s) => STATUS_NAMES[s.id].toLowerCase()).join(', ')}).`);
        }
        const finisherMul = sk.finisher && t.hp < t.maxHp * 0.4 ? 1.35 : 1;
        const pseudo: SkillDef = { ...SKILLS.atacar, power: sk.power * finisherMul, tags: [] };
        const atkEl = e.element;
        if (sk.element) e.element = sk.element;
        const res = computeHit(g, combat, e, t, pseudo);
        e.element = atkEl;
        if (res.miss) {
          combat.log.push(`  ${t.name} esquiva.`);
          continue;
        }
        let dmg = res.dmg;
        if (t.role === 'player' && combat.defending) dmg = Math.round(dmg * 0.6);
        const real = dealDamage(g, combat, t, dmg, e);
        combat.log.push(`  ${res.crit ? '💥 ' : ''}${real} a ${t.name}${t.hp <= 0 ? ' — cae' : ''}`);
        if (sk.special === 'drenar' && real > 0) healUnit(g, e, real * 0.5);
        if (e.affixes?.includes('vampirico') && real > 0) healUnit(g, e, real * 0.3);
        if (sk.apply && t.hp > 0 && g.rng.chance(sk.apply.chance)) {
          addStatus(combat, t, sk.apply.id as StatusId, sk.apply.turns, Math.round((sk.apply.power ?? 0) * e.atk));
        }
      }
    }
  }
}

/** Objetivo enemigo: respeta la provocación; si no, tiende a rematar al más herido. */
function enemyTarget(g: Game, combat: CombatState, finisher = false): Combatant {
  const alive = allyAlive(combat);
  const taunt = alive.filter((a) => hasStatus(a, 'provocar'));
  if (taunt.length) return g.rng.pick(taunt);
  const visible = alive.filter((a) => !hasStatus(a, 'sigilo'));
  const pool = visible.length ? visible : alive;
  if (g.rng.chance(finisher ? 0.85 : Math.min(0.4, 0.1 + allyAlive(combat).length * 0.08))) {
    return pool.reduce((w, a) => (a.hp / a.maxHp < w.hp / w.maxHp ? a : w));
  }
  return g.rng.weighted(alive.map((a) => ({ value: a, weight: a.role === 'player' ? (hasStatus(a, 'sigilo') ? 1 : 5) : 3 })));
}

function endOfRound(g: Game, combat: CombatState): void {
  // Marea pura
  if (awPassive(g) === 'marea_pura') for (const a of allyAlive(combat)) healUnit(g, a, a.maxHp * 0.05);
  for (const c of [...combat.allies, ...combat.enemies]) {
    if (c.hp <= 0) continue;
    for (const s of [...c.statuses]) {
      if (c.hp <= 0) break; // si un estado lo mata, los demás ya no actúan
      tickStatus(g, combat, c, s);
    }
    if (c.hp <= 0) {
      c.statuses = [];
      continue;
    }
    c.statuses = c.statuses
      .map((s) => {
        if (CONTROL.includes(s.id)) return s; // se descuentan en el turno del afectado
        const keep = s.id === 'quemadura' && c.side === 'enemy' && awPassive(g) === 'llamas_eternas' && s.turns <= 1;
        return { ...s, turns: keep ? 2 : s.turns - 1 };
      })
      .filter((s) => s.turns > 0 && !(s.id === 'escudo' && s.power <= 0));
    if (c.role === 'summon' && c.summonTurns !== undefined) {
      c.summonTurns--;
      if (c.summonTurns <= 0) {
        c.hp = 0;
        combat.log.push(`${c.name} desaparece.`);
      }
    }
  }
  for (const e of enemyAlive(combat)) if (e.affixes?.includes('regenerador')) healUnit(g, e, e.maxHp * 0.06);
  combat.impulse = Math.min(3, (combat.impulse ?? 0) + 1);
  combat.turnDmg = {};
  for (const k of Object.keys(combat.cooldowns)) combat.cooldowns[k] = Math.max(0, combat.cooldowns[k] - 1);
  if (combat.mods.counter) combat.mods.counter--;
  // Regeneración de maná por turno
  const pk = perks(g);
  g.p.mp = Math.min(g.d.maxMp, g.p.mp + Math.round(g.d.maxMp * (pk.has('flujo_mana') ? 0.08 : 0.05)));
  const plc = combat.allies.find((a) => a.role === 'player');
  if (plc && pk.has('regeneracion')) healUnit(g, plc, plc.maxHp * 0.02);
  // Furia: evita combates eternos
  if (combat.turn >= 25) {
    if (combat.turn === 25) combat.log.push('⚠ Los enemigos entran en furia: su ataque crece cada turno.');
    for (const e of enemyAlive(combat)) e.atk = Math.round(e.atk * 1.05);
  }
  // Limpia invocaciones muertas
  combat.allies = combat.allies.filter((a) => a.role === 'player' || a.role === 'companion' || a.hp > 0);
  combat.turn++;
}

function tickStatus(g: Game, combat: CombatState, c: Combatant, s: Status): void {
  const dot = (label: string, n: number) => {
    const real = dealDamage(g, combat, c, Math.max(1, n));
    combat.log.push(`${label} ${real} a ${c.name}`);
  };
  switch (s.id) {
    case 'sangrado': dot('🩸', s.power * (s.stacks ?? 1) * 0.6 + 2); break;
    case 'quemadura':
      dot('🔥', s.power + 2);
      if (c.side === 'enemy' && classPassive(g) === 'llamas_blancas' && c.hp > 0 && g.rng.chance(0.15)) addStatus(combat, c, 'paralizado', 1, 0);
      break;
    case 'veneno': {
      const hp0 = c.hp;
      dot('☠️', s.power * (s.stacks ?? 1) * 0.5 + 2);
      if (c.side === 'enemy' && classPassive(g) === 'plaga') {
        const pl = combat.allies.find((a) => a.role === 'player');
        if (pl && pl.hp > 0) healUnit(g, pl, (hp0 - c.hp) * 0.3);
      }
      break;
    }
    case 'electrizado': dot('⚡', s.power * 0.6 + 1); break;
    case 'regeneracion': {
      const v = healUnit(g, c, s.power + c.maxHp * 0.03);
      if (v) combat.log.push(`💚 ${c.name} +${v}`);
      break;
    }
  }
}

// =====================================================================
// Fin del combate
// =====================================================================

function syncBack(g: Game, combat: CombatState): void {
  const pl = combat.allies.find((a) => a.role === 'player')!;
  g.p.hp = Math.max(0, pl.hp);
  for (const c of g.run.companions) {
    const cc = combat.allies.find((a) => a.uid === c.uid);
    if (cc) c.hp = cc.hp;
  }
}

function checkEnd(g: Game, combat: CombatState): boolean {
  if (combat.finished) return true;
  const pl = combat.allies.find((a) => a.role === 'player')!;
  // Historia: el combate se corta cuando el guion lo pide (no cuenta como derrota).
  if (combat.mods.cutTurn && (combat.turn > combat.mods.cutTurn || pl.hp <= pl.maxHp * 0.35)) {
    combat.mods.cut = 1;
    pl.hp = Math.max(1, pl.hp);
    combat.finished = 'win';
    syncBack(g, combat);
    return true;
  }
  if (pl.hp <= 0) {
    combat.finished = 'lose';
    syncBack(g, combat);
    return true;
  }
  if (!enemyAlive(combat).length) {
    combat.finished = 'win';
    syncBack(g, combat);
    return true;
  }
  return false;
}

/** Tras ver el resultado, el jugador pulsa continuar: se aplican recompensas o la derrota. */
export function finishCombat(g: Game): void {
  const combat = g.run.combat;
  if (!combat || !combat.finished) return;
  const ctx = combat.context;
  if (ctx.type === 'story') { finishStoryFight(g, combat); return; }
  g.run.combat = null;
  g.run.phase = combat.returnPhase === 'combat' ? 'day' : combat.returnPhase;

  // Compañeros caídos: quedan malheridos. Solo mueren si caen dos veces en el mismo portal
  // (o en un portal rojo / el Gran Portal, con suerte), o si eran de paso.
  const dgk = g.run.dungeon?.kind;
  for (const c of [...g.run.companions]) {
    if (c.hp > 0) continue;
    const temp = c.daysLeft === 0 || g.run.portalAllies?.includes(c.uid);
    // Cada caída anterior en la run sube el riesgo de no levantarse (25 % por caída).
    const deadly = g.rng.chance(Math.min(0.9, (c.downs ?? 0) * 0.25 + (dgk === 'rojo' || dgk === 'final' ? 0.3 : 0)));
    if (temp || deadly) {
      g.run.companions = g.run.companions.filter((x) => x !== c);
      g.say('BAJA', [`${c.name} ha caído en combate. Esta vez no se levanta.`], 'bad');
      if (!temp) { g.addStress(18, `Has perdido a ${c.name}`); g.mark(`Muere ${c.name}`); }
      continue;
    }
    c.downs = (c.downs ?? 0) + 1;
    g.addStress(8);
    c.hp = 1;
    c.injured = 3;
    c.loyalty = Math.max(0, c.loyalty - 8);
    g.say('HERIDO GRAVE', [`${c.name} cae malherido. Lo sacas a rastras.`, 'Estará 3 días de baja (o llévalo al hospital de la Asociación).', `⚠ Ha caído ${c.downs} ${c.downs === 1 ? 'vez' : 'veces'}: cada caída sube el riesgo de que la próxima sea la última.`], 'bad');
  }

  {
    const pl = combat.allies.find((a) => a.role === 'player');
    if (combat.finished === 'win' && pl && pl.hp < pl.maxHp * 0.25) g.addStress(5, 'Has estado a punto de morir');
    if (combat.finished === 'win' && enemiesWereBoss(combat)) g.addStress(-6);
    if (combat.finished === 'fled') g.addStress(5);
    const st = g.run.stats;
    if (st && combat.dmgBy) for (const [k, v] of Object.entries(combat.dmgBy)) st.dmgBy[k] = (st.dmgBy[k] ?? 0) + v;
  }
  if (combat.finished === 'fled') {
    g.say('HUIDA', ['Escapas del combate.']);
    return;
  }

  if (combat.finished === 'lose') {
    if (ctx.type === 'exam') {
      g.p.hp = 1;
      g.run.flags.examFail = g.run.day;
      g.say('EXAMEN', ['Has suspendido el examen. Los examinadores te sacan antes de que sea tarde.', 'Podrás repetirlo dentro de 3 días.'], 'bad');
      return;
    }
    if (ctx.type === 'betrayal') {
      g.p.hp = 1;
      g.say('TRAICIÓN', ['Tu antiguo compañero te deja por muerto y huye con parte de tu oro.'], 'bad');
      g.p.gold = Math.round(g.p.gold * 0.6);
      g.run.companions = g.run.companions.filter((c) => c.uid !== ctx.companionUid);
        return;
    }
    if (ctx.type === 'tower' || (combat.returnPhase === 'tower' && !(ctx.type === 'event' && ctx.nonLethal))) {
      g.leaveTower('death');
      return;
    }
    if (ctx.type === 'punishment') {
      g.p.hp = Math.max(1, Math.round(g.d.maxHp * 0.05));
      g.say('ZONA DE CASTIGO', ['Caes inconsciente. El sistema te devuelve a tu habitación, malherido.', 'La zona de castigo no mata… pero duele.'], 'bad');
      g.addTempMod('vit', -2, 3, 'Castigo');
      return;
    }
    if (ctx.type === 'event' && ctx.nonLethal) {
      g.p.hp = Math.max(1, Math.round(g.d.maxHp * 0.1));
      g.say('DERROTA', ['Pierdes el combate, pero sales con vida.'], 'bad');
      const ev = EVENTS.find((e) => e.id === ctx.eventId);
      if (ev?.onLose) g.resolving(() => ev.onLose!(g));
        return;
    }
    g.endRun('lose');
    return;
  }

  // ===== Victoria =====
  let exp = 0;
  let gold = 0;
  let rolls = 0;
  // Portales por encima de tu rango pagan más; repetir portales inferiores, menos (desde el día 12).
  const dgr = ctx.type === 'dungeon' && g.run.dungeon ? rankIndex(g.run.dungeon.rank) - rankIndex(g.p.rank) : 0;
  const over = Math.max(0, dgr);
  const rankMul = over ? 1 + over * 0.2 : dgr < 0 && g.run.day >= 12 ? 0.8 : 1;
  for (const e of combat.enemies) {
    const elite = !!e.affixes || e.name.includes('élite');
    const mul = (e.boss ? 5 : 1) * (elite ? 2 : 1) * (e.minion ? 0.4 : 1) * (e.hunter ? 1.5 : 1) * (1 + (g.run.threat ?? 0) * 0.05) * rankMul;
    exp += (10 + e.level * 4.5) * mul;
    gold += (4 + e.level * 1.8) * mul;
    if (e.boss) rolls += 2 + over;
    else if (elite || e.name === 'Mímico') rolls += 1;
    else if (g.rng.chance(0.25)) rolls += 1;
  }
  g.run.counters.kills += combat.enemies.length;
  g.questProgress('cazar', combat.enemies.length);
  const gotExp = g.gainExp(exp);
  const gotGold = g.gainGold(gold * (hasB(g, 'b_gunhee_presidente') ? 1.15 : 1));
  for (const c of g.run.companions) c.loyalty = Math.min(100, c.loyalty + 2);
  if (g.run.dungeon) {
    g.run.dungeon.gains.exp += gotExp;
    g.run.dungeon.gains.gold += gotGold;
  }
  g.heal(0.08, 0.1);
  // Gemas: las élites y los jefes a veces las sueltan.
  {
    const boss = combat.enemies.some((e) => e.boss && !e.minion);
    const elite = combat.enemies.some((e) => (e.affixes?.length ?? 0) > 0);
    if ((boss && g.rng.chance(0.5)) || (elite && g.rng.chance(0.3))) {
      const gem = g.randomGem(boss && rankIndex(g.p.rank) >= 3 ? 0.25 : 0);
      g.addItem(gem);
      g.say('BOTÍN', [`Encuentras una ${itemName(gem).toLowerCase()}.`, 'Llévala al herrero para encantar tu equipo.'], 'good');
    }
  }
  g.checkFusions();
  g.contractProgress('cazar', combat.enemies.length);
  if (combat.enemies.some((e) => e.hunter)) g.contractProgress('cazadores', 1);
  g.say('VICTORIA', [`+${gotExp} EXP · +${gotGold} de oro`], 'good');
  if (classPassive(g) === 'estelar') g.p.hp = Math.max(1, g.p.hp - Math.round(g.d.maxHp * 0.03));
  // Sombras: ganan experiencia y suben de rango.
  if (g.p.shadows.length) {
    const xp = (g.p.shadowXp ??= {});
    const gain = combat.reward.boss ? 2 : 1;
    for (const sid of new Set(g.p.shadows)) {
      const before = shadowRank(xp[sid] ?? 0);
      xp[sid] = (xp[sid] ?? 0) + gain;
      const after = shadowRank(xp[sid]);
      if (after > before) g.say('SOMBRAS', [`${SUMMONS[sid]?.name ?? sid} asciende a ${SHADOW_RANKS[after].name}.`, after >= 4 ? 'Ahora puedes darle la Orden de Mariscal (1 de Impulso): ataca dos veces esa ronda.' : `+${after * 25} % de vida y ataque.`], 'epic');
    }
  }
  // «¡Levántate!»: extracción de sombras tras un jefe o una élite.
  const canExtract = g.p.classId === 'sombras' || (!!g.flag('sombras_1') && g.p.classId !== 'nigromante');
  if (canExtract && ctx.type !== 'tower') {
    const cap = g.p.classId === 'sombras' ? 6 : 2;
    const strong = combat.enemies.filter((e) => !e.hunter && (e.boss || e.affixes?.length || e.name.includes('élite'))).sort((a, b) => Number(!!b.boss) - Number(!!a.boss) || b.level - a.level)[0];
    const sid = strong ? shadowFor(strong.refId) : null;
    if (strong && sid && (g.p.shadows.length < cap || g.p.shadows.includes(sid))) {
      const base = strong.boss ? 0.3 : 0.45;
      const chance = Math.min(0.85, base + totalInt(g) / 400);
      g.push({ type: 'extract', def: strong.refId, name: strong.name, shadow: sid, tries: g.p.classId === 'sombras' ? 3 : 1, chance });
    }
  }
  const rank = combat.reward.rank;
  if (rolls > 0 && ctx.type !== 'exam') g.giveLoot(rank, Math.min(4 + over, rolls), combat.reward.boss ? 0.5 + over * 0.2 : 0, 'BOTÍN');

  switch (ctx.type) {
    case 'dungeon':
      if (ctx.boss && g.run.dungeon) {
        g.run.dungeon.bossDefeated = true;
        g.run.counters.bosses++;
        if (rankIndex(g.run.dungeon.rank) >= 4 || g.run.dungeon.kind === 'rojo') g.mark(`Derrotas a ${combat.enemies.find((e) => e.boss)?.name ?? 'un jefe'} (portal ${g.run.dungeon.rank})`);
        g.questProgress('jefe', 1);
        g.addItem(makeMaterial(g.uid('i'), 'nucleo', 1));
        g.resonance(3 + rankIndex(rank));
        g.checkMega();
        betrayalCheck(g);
      }
      break;
    case 'exam':
      g.rankUp();
      g.resonance(5);
      g.checkMega();
      break;
    case 'final':
      g.endRun('win');
      break;
    case 'tower':
      if (combat.reward.boss) g.addItem(makeMaterial(g.uid('i'), 'nucleo', 1));
      break;
    case 'event': {
      if (ctx.winFlag) g.setFlag(ctx.winFlag);
      const ev = EVENTS.find((e) => e.id === ctx.eventId);
      if (ev?.onWin) g.resolving(() => ev.onWin!(g));
        break;
    }
    case 'punishment':
      g.say('ZONA DE CASTIGO', ['Has sobrevivido a la zona de castigo.', 'El sistema reconoce tu esfuerzo.'], 'good');
      g.resonance(3);
      break;
    case 'betrayal':
      g.run.companions = g.run.companions.filter((c) => c.uid !== ctx.companionUid);
      g.say('TRAICIÓN', ['Derrotas al traidor. No volverá a darte la espalda.'], 'good');
      g.align(1);
        break;
  }
}

function betrayalCheck(g: Game): void {
  for (const c of g.run.companions) {
    if (c.loyalty < 30 && g.rng.chance(0.35)) {
      g.startEvent('traicion', { uid: c.uid, name: c.name });
      return;
    }
  }
  if (g.run.companions.length && g.rng.chance(0.5)) g.startEvent('repartir_botin');
}
