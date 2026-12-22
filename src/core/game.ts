// Motor principal. Toda la partida vive en RunState (serializable); Game la envuelve
// con la lógica. La UI llama a métodos de Game y después a `commit()` para guardar.
//
// Flujo de pantallas: si hay escenas en `run.queue` se muestra la primera; si no,
// el combate activo; si no, la fase (día / mazmorra / torre / fin).

import { AFFINITIES, AFFINITY_IDS, MASTERY_THRESHOLD, awakeningFor } from '../data/affinities';
import { BASE_CLASSES, CLASSES, CLASS_REQ, HYBRIDS } from '../data/classes';
import { CONSUMABLES, MATERIALS, RARITY_INFO, SHOP_TIERS, shopTier } from '../data/items';
import { SKILLS, skillsInPool } from '../data/skills';
import { weeklyRule } from '../data/weekly';
import type { HunterLook } from '../data/pixel';
import { GEMS, GEM_IDS, gemItemId, parseGem } from '../data/gems';
import { ACHIEVEMENTS } from '../data/achievements';
import { BAD_TRAITS, GOOD_TRAITS, TRAITS, TRAIT_DAYS } from '../data/stress';
import { PACT_MAX_HEAT, pactFromThreat, pactHeat, pactLevel } from '../data/pact';
import { EVOLUTIONS, TAG_EFFECT, WEAPON_EFFECTS, skillMasteryLevel } from '../data/progression';
import type { TestAnswer } from '../data/test-questions';
import { EVENTS, type EventChoice, type EventDef } from '../data/events';
import { Rng } from './rng';
import { write, writeStory } from './save';
import {
  baseAwakeningChance, legacy, playedRuns, startAwakeningChance, streakBonus, TOWER_UNLOCK_RUNS,
  betterWeekly,
} from './meta';
import {
  derived, distribute, expToNext, growthWeights, pointsPerLevel, RANK_EXAM_LEVEL, RANK_STAT_BONUS, rankAt, rankIndex,
  formatStats, totalStats, extra,
} from './player';
import {
  itemName, makeConsumable, makeEquipment, makeMaterial, materialForRank, renameForEffect, randomConsumableId, rollRarity,
  RANK_LEVEL, itemValue, makeUnique, UNIQUES,
} from './loot';

function reward100(g: Game): string {
  return `+${g.gainGold(100 + g.p.level * 10)} de oro`;
}
import {
  RANKS, RARITIES, STAT_KEYS,
  type AffinityId, type BaseClassId, type Companion, type DayOption, type DungeonKind, type Equipment, type Material, type Faction,
  type Contract, type Item, type Meta, type Player, type Rank, type Rarity, type RoomType, type RunState, type Scene, type StatKey,
  type Stats, type Stance,
} from './types';
import { startCombat, startRitual, type EnemySpec } from './combat';
import { THEMES, THEME_BY_ID } from '../data/themes';
import { FUSIONS, FUSION_BY_ID } from '../data/fusions';
import { IDENTITY, LACK_INFO, BEATS } from '../data/elements';
import { classTiers } from '../data/classes';
import { DESTINATIONS, DEST_BY_ID } from '../data/travel';

export const MAX_SKILLS = 6;
export const BAG_SIZE = 16;
export const MAX_COMPANIONS = 2;
export const CLASS_CHANGE_LEVEL = 10;

export interface CreationInput {
  name: string;
  portrait: number;
  look?: HunterLook;
  affinity: AffinityId;
  answers: TestAnswer[];
  secondAffinity?: AffinityId;
  relic?: string;
  /** Semilla fija (tests/simulación). */
  seed?: number;
  /** Grado de Amenaza (0 = normal). */
  threat?: number;
  pact?: string[];
  /** Desafío diario: fecha AAAA-MM-DD (fija la semilla). */
  daily?: string;
  /** Desafío semanal: id de semana («2026-S51»). */
  weekly?: string;
  /** Insignia de logro elegida (id del logro). */
  insignia?: string;
}

/** Niveles de los enemigos por rango del portal: [al empezar la run, al final]. */
export const PORTAL_BANDS: Record<Rank, [number, number]> = {
  E: [2, 9], D: [6, 15], C: [10, 20], B: [15, 26], A: [20, 32], S: [26, 40],
};

/** Grados de Amenaza: cada uno suma al anterior. */
export const THREATS: { name: string; desc: string }[] = [
  { name: 'Normal', desc: 'La experiencia de siempre.' },
  { name: 'Amenaza I', desc: 'Enemigos +1 nivel.' },
  { name: 'Amenaza II', desc: 'Élites con un afijo más.' },
  { name: 'Amenaza III', desc: 'Los jefes empiezan con su escolta.' },
  { name: 'Amenaza IV', desc: 'Curación en descanso reducida.' },
  { name: 'Amenaza V', desc: 'Enemigos +2 niveles.' },
  { name: 'Amenaza VI', desc: 'Cacería garantizada y más agresiva.' },
  { name: 'Amenaza VII', desc: 'Tiendas un 25 % más caras.' },
  { name: 'Amenaza VIII', desc: 'Solo 1 poción por combate.' },
  { name: 'Amenaza IX', desc: 'Enemigos +3 niveles.' },
  { name: 'Amenaza X', desc: 'El Gran Portal se abre el día 30.' },
];

export const RELICS: Record<string, { name: string; desc: string }> = {
  reliquia_fuerza: { name: 'Guantelete del coloso', desc: '+4 FUE, +2 VIT' },
  reliquia_mente: { name: 'Ojo del sabio', desc: '+4 INT, +2 PER' },
  reliquia_viento: { name: 'Botas del vendaval', desc: '+4 AGI, +2 PER' },
  reliquia_oro: { name: 'Bolsa sin fondo', desc: '+400 de oro y +10 % de oro' },
  reliquia_vida: { name: 'Corazón de wyvern', desc: '+5 VIT y 2 pociones' },
};

export class Game {
  run: RunState;
  meta: Meta;
  rng: Rng;
  /** Mientras se resuelve una escena, las nuevas escenas se insertan delante. */
  private insertAt = -1;

  constructor(run: RunState, meta: Meta) {
    this.run = run;
    this.meta = meta;
    this.rng = new Rng(run.seed);
    Game.migrate(run);
  }

  /** Arreglos de guardados antiguos (idempotente). */
  static migrate(run: RunState): void {
    const p = run.player;
    // Sombras sin duplicados (conserva la XP ya ganada).
    if (p?.shadows) p.shadows = [...new Set(p.shadows)];
    // Runs de la Amenaza lineal (v4): se pasan a su Pacto equivalente; la amenaza
    // guardada se conserva para recompensas y nivel del jefe final.
    if (!run.pact && (run.threat ?? 0) > 0) run.pact = pactFromThreat(run.threat ?? 0);
  }

  /**
   * Añade una sombra permanente al ejército (máximo 6, sin repetir).
   * Si ya la tienes, gana 5 de experiencia. Devuelve si se ha unido una nueva.
   */
  addShadow(id: string): boolean {
    const xp = (this.p.shadowXp ??= {});
    if (this.p.shadows.includes(id)) {
      xp[id] = (xp[id] ?? 0) + 5;
      return false;
    }
    if (this.p.shadows.length >= 6) return false;
    this.p.shadows.push(id);
    xp[id] = xp[id] ?? 0;
    return true;
  }

  // ===================================================================
  // Guardado
  // ===================================================================

  /** Guarda run + meta de forma atómica (una run terminada ya no se guarda). */
  commit(): void {
    this.run.seed = this.rng.seed;
    if (this.run.story) { writeStory(this.run); return; }
    write(this.run.phase === 'ended' ? null : this.run, this.meta);
  }

  get p(): Player {
    return this.run.player;
  }

  uid(prefix = 'u'): string {
    this.run.uidCounter++;
    return `${prefix}${this.run.uidCounter}`;
  }

  // ===================================================================
  // Escenas
  // ===================================================================

  push(scene: Scene): void {
    if (this.insertAt >= 0) {
      this.run.queue.splice(this.insertAt, 0, scene);
      this.insertAt++;
    } else {
      this.run.queue.push(scene);
    }
  }

  say(title: string, lines: string[], tone: 'system' | 'good' | 'bad' | 'epic' = 'system'): void {
    this.push({ type: 'message', title, lines, tone });
  }

  /** Ejecuta fn con las escenas nuevas insertadas al principio de la cola. */
  resolving(fn: () => void): void {
    const prev = this.insertAt;
    this.insertAt = 0;
    try {
      fn();
    } finally {
      this.insertAt = prev;
    }
  }

  /** Quita la escena actual de la cola. */
  popScene(): Scene | undefined {
    return this.run.queue.shift();
  }

  /** Se llama tras cada acción: aplica el paso de días pendiente cuando ya no queda nada. */
  /**
   * Se llama tras cada acción. Cuando ya no queda ninguna escena ni combate pendiente:
   * cierra la sala de mazmorra / piso de Torre en curso (exactamente una vez) y aplica
   * el paso de días pendiente.
   */
  settle(): void {
    const r = this.run;
    if (r.flags.classPending && !r.combat && !r.queue.some((q) => q.type === 'classChange')) {
      r.flags.classPending = 0;
      this.queueClassChange();
    }
    for (let guard = 0; guard < 6; guard++) {
      if (r.queue.length > 0 || r.combat) return;
      if (r.phase === 'dungeon' && r.dungeon && r.dungeon.choices.length === 0) {
        this.afterRoom();
        continue;
      }
      if (r.phase === 'tower' && r.tower && r.tower.choices.length === 0) {
        this.afterTowerFloor();
        continue;
      }
      const pending = r.flags.pendingDays ?? 0;
      if (r.phase === 'day' && pending > 0) {
        r.flags.pendingDays = 0;
        this.advanceDays(pending);
        continue;
      }
      return;
    }
  }

  // ===================================================================
  // Creación
  // ===================================================================

  /**
   * Crea una run nueva. No modifica el meta recibido: trabaja sobre una copia (que
   * consume el legado) y esa copia solo se guarda al confirmar «Comenzar».
   */
  static create(metaIn: Meta, input: CreationInput): Game {
    const meta: Meta = structuredClone(metaIn);
    const dailySeed = input.daily ? [...input.daily].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) : undefined;
    const weeklySeed = input.weekly ? [...input.weekly].reduce((h, ch) => (h * 37 + ch.charCodeAt(0)) >>> 0, 13) : undefined;
    const rng = new Rng(input.seed ?? dailySeed ?? weeklySeed ?? Rng.newSeed());
    const lg = legacy(meta.legacyFloor);

    const stats: Stats = { fue: 6, agi: 6, int: 6, vit: 6, per: 6 };
    const inclination = Object.fromEntries(BASE_CLASSES.map((c) => [c, 0])) as Record<BaseClassId, number>;
    let mana = 0;
    let alignment = 0;
    const flags: Record<string, number> = {};
    for (const a of input.answers) {
      for (const k of STAT_KEYS) stats[k] += a.stats?.[k] ?? 0;
      for (const c of BASE_CLASSES) inclination[c] += a.incl?.[c] ?? 0;
      mana += a.mana ?? 0;
      alignment += a.align ?? 0;
      if (a.flag) flags[a.flag] = (flags[a.flag] ?? 0) + 1;
    }
    // Un poco de azar en los stats iniciales.
    for (const k of STAT_KEYS) stats[k] += rng.int(0, 2);

    const rankW = [45, 30, 15, 7, 2.5, 0.5];
    const rank = rng.weighted(
      RANKS.map((r, i) => ({ value: r, weight: rankW[i] * Math.pow(1 + mana * 0.06, i) * (lg.rankBoost ? Math.pow(1.3, i) : 1) })),
    );
    const bonus = distribute({ fue: 1, agi: 1, int: 1, vit: 1, per: 1 }, RANK_STAT_BONUS[rankIndex(rank)], () => rng.next());
    for (const k of STAT_KEYS) stats[k] += bonus[k] ?? 0;

    const affinities: AffinityId[] = [input.affinity];
    if (lg.secondAffinity && input.secondAffinity && input.secondAffinity !== input.affinity) {
      affinities.push(input.secondAffinity);
    }

    const player: Player = {
      name: input.name.trim() || 'Cazador',
      portrait: input.portrait,
      look: input.look,
      level: 1,
      exp: 0,
      rank,
      stats,
      tempMods: [],
      hp: 1,
      mp: 1,
      classId: null,
      inclination,
      affinities,
      primaryAffinity: input.affinity,
      mastery: {},
      awakening: null,
      skills: ['atacar', 'golpe_fuerte', firstAffinitySkill(input.affinity)],
      equipment: {},
      bag: [],
      gold: 100,
      consumableSlots: 6 + (lg.extraSlot ? 1 : 0),
      shadows: [],
    };
    if (affinities[1]) player.skills.push(firstAffinitySkill(affinities[1]));

    const run: RunState = {
      id: `run-${Date.now()}`,
      seed: rng.seed,
      day: 1,
      maxDays: RUN_DAYS,
      player,
      companions: [],
      alignment: Math.round(alignment / 2),
      resonance: 0,
      flags,
      phase: 'day',
      dayOptions: [],
      usedToday: [],
      quest: null,
      dungeon: null,
      combat: null,
      tower: null,
      queue: [],
      counters: { kills: 0, portals: 0, bosses: 0, questsDone: 0, days0: 0 },
      synergiesFound: [],
      charactersMet: [],
      legacyFloor: meta.legacyFloor,
      uidCounter: 0,
      buffs: {},
      masteryRolled: [],
      megaChecks: 0,
      threat: 0,
      pact: input.pact ?? pactFromThreat(Math.max(0, Math.min(meta.threatMax ?? 0, input.threat ?? 0))),
      daily: input.daily,
      fatigue: 0,
      travel: null,
      contracts: [],
      guildRep: 0,
      hunt: null,
      nemesis: null,
      uniques: [],
      portalAllies: [],
    };
    run.threat = pactHeat(run.pact);
    if (pactLevel(run.pact, 'reloj')) run.maxDays = 30;
    if (input.weekly) {
      const rule = weeklyRule(input.weekly);
      run.weekly = { week: input.weekly, rule: rule.id };
      (player.blessings ??= []).push(`w_${rule.id}`);
      if (rule.id === 'veloz') {
        run.maxDays = Math.min(run.maxDays, 32);
        for (const k of STAT_KEYS) player.stats[k] += 3;
      }
      if (rule.id === 'sombras') run.flags.sombras_1 = 1;
    }
    run.timeline = [{ day: 1, text: 'Despiertas como cazador de rango E.' }];
    const ins = input.insignia && meta.achievements?.includes(input.insignia) ? input.insignia : undefined;
    if (ins) (player.blessings ??= []).push(`i_${ins}`);
    if (ins === 'victoria') for (const k of STAT_KEYS) player.stats[k] += 1;
    if (ins === 'sombras') run.flags.sombras_1 = 1;
    if (ins === 'rico') player.gold += 300;
    run.stats = { dmgBy: {}, startedAt: Date.now() };
    const g = new Game(run, meta);

    // Equipo inicial
    const top = g.topInclination();
    const weapon = makeEquipment(g.rng, g.uid('i'), 1, 'comun', { slot: 'arma', prefer: top });
    const armor = makeEquipment(g.rng, g.uid('i'), 1, 'comun', { slot: 'armadura', prefer: top });
    player.equipment.arma = weapon;
    player.equipment.armadura = armor;
    g.addItem(makeConsumable(g.uid('i'), 'pocion_s', 3), true);
    g.addItem(makeConsumable(g.uid('i'), 'eter', 1), true);

    // Legado de la Torre
    if (meta.legacyFloor > 0) {
      const gained: string[] = [];
      if (lg.rareItem) {
        const it = makeEquipment(g.rng, g.uid('i'), 3, 'raro', { prefer: top });
        g.addItem(it, true);
        gained.push(itemName(it));
      }
      if (lg.mythic) {
        const it = makeEquipment(g.rng, g.uid('i'), 8, 'mitico', { prefer: top });
        g.addItem(it, true);
        gained.push(itemName(it));
      }
      if (input.relic) g.applyRelic(input.relic);
      g.say('LEGADO DE LA TORRE', [
        `Tu último ascenso llegó al piso ${meta.legacyFloor}.`,
        ...(gained.length ? [`Recibes: ${gained.join(', ')}.`] : []),
      ], 'epic');
    }

    if (ins === 'oculta') g.setFlag(`${g.rng.pick(['llamas_blancas', 'frio_eterno', 'colmillos', 'plaga', 'fragmento', 'estelar', 'coloso'])}_1`);
    if (ins === 'fusiones') {
      const unknown = FUSIONS.filter((f) => !meta.recipes.includes(f.id));
      if (unknown.length) meta.recipes.push(g.rng.pick(unknown).id);
    }
    if (ins === 'duo') for (const c of g.rng.sample(['cha-hae-in', 'choi-jong-in', 'baek-yoon-ho', 'yoo-jin-ho', 'go-gun-hee', 'liu-zhigang', 'thomas-andre', 'woo-jin-chul'], 3)) g.bond(c, 15);
    if (ins === 'semanal') g.addItem(makeConsumable(g.uid('i'), 'pocion_m', 1), true);
    if (ins === 'forja') g.addItem(makeMaterial(g.uid('i'), 'nucleo', 1), true);
    g.fullHeal();

    // Tirada de despertar al elegir afinidad
    let chance = startAwakeningChance(meta, input.affinity);
    const rolls = lg.mythic ? 2 : 1;
    for (let i = 0; i < rolls && !player.awakening; i++) {
      if (chance > 0 && g.rng.chance(chance)) g.awaken(input.affinity, false, true);
      chance = startAwakeningChance(meta, input.affinity);
    }
    meta.legacyFloor = 0; // el legado solo dura una run (ya copiado en run.legacyFloor)

    g.setupStory();
    g.prepareServices(0.35);
    g.newDayOptions();
    g.maybeNewQuest();
    return g;
  }

  /** Decide la historia de la run: si habrá Cacería (y de quién) y quién será tu némesis. */
  setupStory(): void {
    const r = this.run;
    const huntChance = this.pact('caceria') ? 1 : 0.55;
    if (this.rng.chance(huntChance)) {
      // Te caza la facción contraria a la tuya (si no has despertado, una al azar).
      const by: Faction = this.p.awakening ? (this.p.awakening.faction === 'monarca' ? 'fragmento' : 'monarca') : this.rng.chance(0.5) ? 'monarca' : 'fragmento';
      const lords = by === 'monarca'
        ? ['el Monarca de las Bestias', 'el Monarca de la Plaga', 'el Rey de los Demonios', 'el Monarca de la Escarcha', 'el Monarca de los Gigantes', 'el Monarca de la Destrucción', 'el Monarca de la Transfiguración']
        : ['el Gobernante de la Luz', 'el Gobernante del Juicio', 'el Gobernante de las Estrellas', 'Itarim'];
      const rivalAff = this.rng.pick(AFFINITY_IDS);
      r.hunt = { by, stage: 0, wins: 0, lord: this.rng.pick(lords), rivalName: '', rivalAff, last: 0 };
    }
    const names = ['Baek Do-Hyun', 'Kim Seo-Jun', 'Park Ha-Eun', 'Yoon Tae-Min', 'Han Ji-Woo', 'Oh Min-Jae', 'Lim Soo-Ah', 'Jang Woo-Seok'];
    const cls = this.rng.pick(BASE_CLASSES);
    r.nemesis = {
      name: this.rng.pick(names), cls, aff: this.rng.pick(AFFINITY_IDS), rank: this.p.rank,
      trust: 0, met: 0, revealed: false, defeated: false, last: 0,
    };
    // Si hay Cacería, a veces el otro cazador es quien acaba siendo el rival.
    if (r.hunt && this.rng.chance(0.45)) {
      r.hunt.rivalName = r.nemesis.name;
      r.hunt.rivalAff = r.nemesis.aff;
    } else if (r.hunt) {
      r.hunt.rivalName = r.hunt.by === 'monarca' ? 'el Heraldo del Monarca' : 'el Heraldo de la Luz';
    }
  }

  applyRelic(id: string): void {
    const s = this.p.stats;
    if (id === 'reliquia_fuerza') { s.fue += 4; s.vit += 2; }
    if (id === 'reliquia_mente') { s.int += 4; s.per += 2; }
    if (id === 'reliquia_viento') { s.agi += 4; s.per += 2; }
    if (id === 'reliquia_oro') { this.p.gold += 400; this.run.buffs.oro_reliquia = 999; }
    if (id === 'reliquia_vida') { s.vit += 5; this.addItem(makeConsumable(this.uid('i'), 'pocion_m', 2), true); }
  }

  /** Clase base a la que favorece el botín (la actual, su primera madre, o la inclinación). */
  preferredClass(): BaseClassId {
    const id = this.p.classId;
    if (id && BASE_CLASSES.includes(id as BaseClassId)) return id as BaseClassId;
    if (id && CLASSES[id].parents?.length) return CLASSES[id].parents![0];
    return this.topInclination();
  }

  topInclination(): BaseClassId {
    return BASE_CLASSES.reduce((a, b) => (this.p.inclination[b] > this.p.inclination[a] ? b : a));
  }

  // ===================================================================
  // Personaje
  // ===================================================================

  get d() {
    return derived(this.p);
  }

  fullHeal(): void {
    const d = this.d;
    this.p.hp = d.maxHp;
    this.p.mp = d.maxMp;
  }

  heal(frac: number, mpFrac = 0): void {
    const d = this.d;
    this.p.hp = Math.min(d.maxHp, Math.round(this.p.hp + d.maxHp * frac));
    this.p.mp = Math.min(d.maxMp, Math.round(this.p.mp + d.maxMp * mpFrac));
  }

  /** Daño fuera de combate. Nunca mata: deja al menos 1. */
  /** Daño fuera de combate (nunca mata). Devuelve el daño REAL sufrido. */
  hurt(frac: number): number {
    const dmg = Math.round(this.d.maxHp * frac);
    const before = this.p.hp;
    this.p.hp = Math.max(1, this.p.hp - dmg);
    return before - this.p.hp;
  }

  clampHp(): void {
    const d = this.d;
    this.p.hp = Math.min(this.p.hp, d.maxHp);
    this.p.mp = Math.min(this.p.mp, d.maxMp);
  }

  addStats(s: Partial<Stats>): void {
    for (const k of STAT_KEYS) this.p.stats[k] = Math.max(1, this.p.stats[k] + (s[k] ?? 0));
  }

  addTempMod(stat: StatKey, amount: number, days: number, reason: string): void {
    this.p.tempMods.push({ stat, amount, days, reason });
    this.clampHp();
  }

  gainGold(n: number): number {
    const bonus = (1 + extra(this.p, 'oro') / 100 + (this.run.buffs.oro_reliquia ? 0.1 : 0) + (this.p.blessings?.includes('i_calor') ? 0.1 : 0)) * (this.p.blessings?.includes('w_avaricia') ? 2 : 1);
    const v = Math.round(n * bonus);
    this.p.gold += v;
    this.questProgress('oro', v);
    return v;
  }

  gainExp(n: number): number {
    const v = Math.round(n * (1 + extra(this.p, 'exp') / 100));
    this.p.exp += v;
    this.processLevels();
    return v;
  }

  /** Sube los niveles pendientes. Se para en el nivel 10 hasta elegir clase (el EXP se conserva). */
  processLevels(): void {
    while (this.p.exp >= expToNext(this.p.level)) {
      if (this.p.level >= CLASS_CHANGE_LEVEL && !this.p.classId) break;
      this.p.exp -= expToNext(this.p.level);
      this.levelUp();
    }
  }

  private levelUp(): void {
    const p = this.p;
    p.level++;
    const gained = distribute(growthWeights(p), pointsPerLevel(p), () => this.rng.next());
    this.addStats(gained);
    this.heal(0.3, 0.3);
    const options = this.skillOptions(3);
    this.push({ type: 'levelup', level: p.level, options });
    for (const k of Object.keys(this.run.flags)) if (k.startsWith('fusion_no_')) delete this.run.flags[k];
    // Los compañeros crecen contigo (sin pasarte).
    for (const c of this.run.companions) if (c.level < p.level + 2 && c.daysLeft === null) this.levelCompanion(c);
    for (const t of classTiers(p.classId)) {
      if (t.level === p.level) this.say('PASIVA DE CLASE', [`Nivel ${p.level}: has desbloqueado «${t.name}».`, t.text], 'epic');
    }
    this.say('SUBIDA DE NIVEL', [`Nivel ${p.level}.`, formatStats(gained)], 'good');
    // La elección se prepara al terminar la acción (settle), con todos sus efectos aplicados.
    if (p.level === CLASS_CHANGE_LEVEL && !p.classId) this.run.flags.classPending = 1;
    if (p.level === RANK_EXAM_LEVEL[rankAt(rankIndex(p.rank) + 1)] && p.rank !== 'S') {
      this.say('SISTEMA', [`Cumples los requisitos para el examen de reevaluación a rango ${rankAt(rankIndex(p.rank) + 1)}.`, 'Aparecerá entre tus opciones del día.']);
    }
  }

  skillPools(): { pool: string; weight: number }[] {
    const pools: { pool: string; weight: number }[] = [{ pool: 'generic', weight: this.p.classId ? 0.4 : 2 }];
    for (const a of this.p.affinities) pools.push({ pool: a, weight: 1.6 });
    if (this.p.classId) for (const c of CLASSES[this.p.classId].pools) pools.push({ pool: c, weight: 3 });
    return pools;
  }

  skillOptions(n: number): string[] {
    const learned = new Set(this.p.skills);
    // No repetir lo que ya se ofrece en otras subidas pendientes
    for (const q of this.run.queue) if (q.type === 'levelup') for (const o of q.options) learned.add(o);
    // Un ataque evolucionado y su versión base son la misma línea: no se vuelve a ofrecer la base.
    for (const [base, evo] of Object.entries(EVOLUTIONS)) if (learned.has(evo)) learned.add(base);
    const cands: { value: string; weight: number }[] = [];
    for (const { pool, weight } of this.skillPools()) {
      for (const s of skillsInPool(pool)) {
        if (learned.has(s.id) || s.exclusive || (s.minLevel ?? 0) > this.p.level) continue;
        if (cands.some((c) => c.value === s.id)) continue;
        cands.push({ value: s.id, weight });
      }
    }
    const out: string[] = [];
    while (out.length < n && cands.length) {
      const id = this.rng.weighted(cands);
      out.push(id);
      cands.splice(cands.findIndex((c) => c.value === id), 1);
    }
    // Si los conjuntos propios se agotan, completar con cualquier habilidad aprendible.
    if (out.length < n) {
      const rest = Object.values(SKILLS).filter((s) => !learned.has(s.id) && !out.includes(s.id) && !s.exclusive && s.pool !== 'awakening' && (s.minLevel ?? 0) <= this.p.level && (s.pool === 'generic' || s.pool in AFFINITIES));
      out.push(...this.rng.sample(rest, n - out.length).map((s) => s.id));
    }
    return out;
  }

  /** Habilidades sin contar el ataque básico (las que ocupan hueco). */
  slotSkills(): string[] {
    return this.p.skills.filter((s) => s !== 'atacar');
  }

  /** Aprende una habilidad. Si hay que sustituir, `replace` indica cuál. */
  learnSkill(id: string, replace?: string): boolean {
    const p = this.p;
    if (p.skills.includes(id)) return false;
    if (EVOLUTIONS[id] && p.skills.includes(EVOLUTIONS[id])) return false;
    const count = p.skills.filter((s) => s !== 'atacar').length;
    if (count >= MAX_SKILLS) {
      if (!replace || replace === 'atacar') return false;
      p.skills = p.skills.filter((s) => s !== replace);
    }
    p.skills.push(id);
    return true;
  }

  skillsFull(): boolean {
    return this.p.skills.filter((s) => s !== 'atacar').length >= MAX_SKILLS;
  }

  /**
   * Concede una habilidad (clase, despertar, evento). Respeta los 6 huecos: si estás lleno,
   * te deja elegir cuál olvidar (o renunciar a la nueva).
   */
  grantSkill(id: string): void {
    if (this.p.skills.includes(id)) return;
    if (!this.skillsFull()) {
      this.p.skills.push(id);
      return;
    }
    this.push({ type: 'levelup', level: this.p.level, options: [id], title: 'NUEVA HABILIDAD', grant: true });
  }

  // ===================================================================
  // Fusión de ataques
  // ===================================================================

  /** Recetas que se pueden fusionar ahora. Con receta conocida basta con tener los dos ataques. */
  availableFusions(): string[] {
    const has = (id: string) => this.p.skills.includes(id);
    const lvl = (id: string) => skillMasteryLevel(this.p.skillUses?.[id] ?? 0);
    const out = FUSIONS.filter((f) => has(f.a) && has(f.b) && !has(f.result) &&
      (this.meta.recipes.includes(f.id) || lvl(f.a) >= 1 || lvl(f.b) >= 1)).map((f) => f.id);
    // «Arte»: dos ataques de la misma afinidad con maestría 3 siempre se pueden fundir.
    for (const aff of AFFINITY_IDS) {
      const res = `fu_arte_${aff}`;
      if (has(res)) continue;
      const pair = this.p.skills.filter((id) => SKILLS[id]?.affinity === aff && SKILLS[id].pool !== 'fusion' && SKILLS[id].pool !== 'awakening' && lvl(id) >= 3);
      if (pair.length < 2) continue;
      const id = `arte_${aff}`;
      FUSION_BY_ID[id] = { id, a: pair[0], b: pair[1], result: res, hint: `Dos técnicas de ${aff} dominadas.` };
      out.push(id);
    }
    return out;
  }

  /** Ofrece las fusiones disponibles que no se hayan rechazado desde la última subida de nivel. */
  checkFusions(): void {
    for (const id of this.availableFusions()) {
      if (this.flag(`fusion_no_${id}`) || this.run.queue.some((q) => q.type === 'fusion' && q.recipe === id)) continue;
      this.push({ type: 'fusion', recipe: id });
    }
  }

  fuseSkills(recipe: string): boolean {
    const f = FUSION_BY_ID[recipe];
    if (!f || !this.p.skills.includes(f.a) || !this.p.skills.includes(f.b)) return false;
    const i = this.p.skills.indexOf(f.a);
    this.p.skills[i] = f.result;
    this.p.skills = this.p.skills.filter((s) => s !== f.b);
    const uses = (this.p.skillUses ??= {});
    uses[f.result] = 0;
    if (!this.meta.recipes.includes(f.id) && !f.id.startsWith('arte_')) this.meta.recipes.push(f.id);
    this.resonance(6);
    this.say('FUSIÓN DE ATAQUES', [`${SKILLS[f.a].name} + ${SKILLS[f.b].name} → «${SKILLS[f.result].name}».`, SKILLS[f.result].desc, 'Has liberado un hueco. La receta queda en el Códice.'], 'epic');
    return true;
  }

  refuseFusion(recipe: string): void {
    this.setFlag(`fusion_no_${recipe}`);
  }

  /** Elige la rama de mejora de nivel 2 de un ataque. */
  chooseBranch(skill: string, branch: number): void {
    (this.p.branches ??= {})[skill] = branch;
  }

  // ===================================================================
  // Clases
  // ===================================================================

  classScores(): { id: BaseClassId; score: number; eligible: boolean }[] {
    const s = totalStats(this.p);
    return BASE_CLASSES.map((c) => {
      const req = CLASS_REQ[c];
      const statBest = Math.max(...req.stats.map((k) => s[k]));
      const score = this.p.inclination[c] + (statBest - req.min) * 0.8;
      return { id: c, score, eligible: statBest >= req.min && this.p.inclination[c] >= 5 };
    }).sort((a, b) => b.score - a.score);
  }

  queueClassChange(): void {
    const scores = this.classScores();
    const lg = legacy(this.run.legacyFloor);
    let eligible = scores.filter((s) => s.eligible).map((s) => s.id);
    if (eligible.length === 0) eligible = [scores[0].id];
    const max = 3 + (lg.extraClass ? 1 : 0);
    const options = eligible.slice(0, max);
    // Legado piso 60: si optas a pocas clases, se añade la siguiente más afín.
    if (lg.extraClass) {
      const extraCls = scores.find((x) => !options.includes(x.id));
      if (extraCls && options.length < max) options.push(extraCls.id);
    }
    // Fusión de clases: muy rara, solo si optas a 2 o más. Tope total del 3 %
    // (incluida la legendaria, que es 1/8 de ese presupuesto y exige 3 caminos).
    let fusion: string | undefined;
    if (eligible.length >= 2) {
      const per = totalStats(this.p).per;
      const chance = Math.min(0.03, 0.012 + 0.004 * (eligible.length - 2) + per / 4000 + lg.fusionBonus + this.run.resonance / 6000);
      const roll = this.rng.next();
      if (eligible.length >= 3 && roll < chance / 8) {
        fusion = 'avatar';
      } else if (roll < chance) {
        const pairs = HYBRIDS.filter((h) => h.parents.every((x) => eligible.includes(x)));
        if (pairs.length) fusion = this.rng.pick(pairs).id;
      }
    }
    const lack = LACK_INFO[IDENTITY[this.p.primaryAffinity].lacks];
    this.push({ type: 'classChange', options, fusion, recommended: options.filter((o) => lack.classes.includes(o)), advice: `Tu afinidad ${AFFINITIES[this.p.primaryAffinity].name}: fuerte en ${IDENTITY[this.p.primaryAffinity].strong}; débil porque ${lack.text}.` });
  }

  setClass(id: string): void {
    const cls = CLASSES[id];
    this.mark(`Clase: ${cls.name}`);
    // Clase oculta = sacrificio: pierdes el despertar (y sus ataques) a cambio de su bendición.
    if (cls.kind === 'oculta' && this.p.awakening) {
      const aw = awakeningFor(this.p.awakening.affinity, this.p.awakening.faction);
      this.p.skills = this.p.skills.filter((s) => !aw.skills.includes(s));
      this.p.awakening = null;
      this.p.sacrifice = id;
      this.addStats({ fue: 3, agi: 3, int: 3, vit: 3, per: 3 });
      this.say('SACRIFICIO', [`Renuncias a ser ${aw.title}.`, `A cambio, la clase ${cls.name} te bendice: +3 a todo y +15 % de daño permanente.`], 'epic');
    } else if (cls.kind === 'oculta') {
      this.p.sacrifice = id;
    }
    this.p.classId = id;
    for (const s of cls.grants) this.grantSkill(s);
    if (!this.meta.codex.classes.includes(id)) this.meta.codex.classes.push(id);
    this.fullHeal();
    this.processLevels(); // niveles que esperaban a la elección de clase
  }

  // ===================================================================
  // Afinidades y despertares
  // ===================================================================

  addAffinity(a: AffinityId): boolean {
    if (this.p.affinities.includes(a)) return false;
    this.p.affinities.push(a);
    this.grantSkill(firstAffinitySkill(a));
    this.say('NUEVA AFINIDAD', [`Has despertado la afinidad ${AFFINITIES[a].icon} ${AFFINITIES[a].name}.`, 'Nuevas combinaciones podrían estar a tu alcance…'], 'epic');
    this.resonance(5);
    return true;
  }

  randomNewAffinity(): AffinityId | null {
    const left = AFFINITY_IDS.filter((a) => !this.p.affinities.includes(a));
    return left.length ? this.rng.pick(left) : null;
  }

  addMastery(a: AffinityId, n: number): void {
    if (!this.p.affinities.includes(a)) return;
    const before = this.p.mastery[a] ?? 0;
    this.p.mastery[a] = before + n;
    if (before < MASTERY_THRESHOLD && before + n >= MASTERY_THRESHOLD && !this.run.masteryRolled.includes(a)) {
      this.run.masteryRolled.push(a);
      this.say('DOMINIO', [`Has dominado la afinidad ${AFFINITIES[a].name}.`]);
      if (!this.p.awakening) {
        const wins = this.meta.winsByAffinity[a] ?? 0;
        const chance = baseAwakeningChance(wins) + streakBonus(this.meta.winStreak) + Math.min(0.05, this.run.resonance / 2000) +
          legacy(this.run.legacyFloor).awakeningBonus;
        if (chance > 0 && this.rng.chance(chance)) this.awaken(a, false);
      }
    }
  }

  resonance(n: number): void {
    this.run.resonance = Math.max(0, this.run.resonance + n);
  }

  /** Comprueba el mega despertar (tras jefes y eventos muy buenos). */
  checkMega(): void {
    if (this.p.awakening || this.run.resonance < 140) return;
    this.run.megaChecks++;
    const chance = 0.025 + Math.min(0.035, (this.run.resonance - 140) / 3000);
    if (this.rng.chance(chance)) this.awaken(this.p.primaryAffinity, true);
  }

  factionRoll(): Faction {
    const a = this.meta.alignment + this.run.alignment * 0.5;
    const pMonarca = Math.max(0.15, Math.min(0.85, 0.5 + a / 120));
    return this.rng.chance(pMonarca) ? 'monarca' : 'fragmento';
  }

  awaken(affinity: AffinityId, mega: boolean, atStart = false): void {
    // Una clase oculta ya ha ocupado el lugar del despertar.
    if (this.p.classId && CLASSES[this.p.classId].kind === 'oculta') {
      this.resonance(10);
      this.addStats({ fue: 1, agi: 1, int: 1, vit: 1, per: 1 });
      this.say('SISTEMA', ['Tu afinidad intenta despertar, pero el poder de tu clase oculta lo absorbe.', '+1 a todo.']);
      return;
    }
    const faction = this.factionRoll();
    const def = awakeningFor(affinity, faction);
    this.p.awakening = { affinity, faction, mega };
    for (const s of def.skills) this.grantSkill(s);
    if (mega && this.p.rank !== 'S') this.rankUp();
    this.fullHeal();
    this.syncPlayerCombatant();
    this.push({ type: 'awakening', affinity, faction, mega });
    if (atStart) this.run.flags.awakenedAtStart = 1;
  }

  rankUp(): void {
    const i = rankIndex(this.p.rank);
    if (i >= RANKS.length - 1) return;
    this.p.rank = rankAt(i + 1);
    this.mark(`Asciendes a rango ${this.p.rank}`);
    const pts = RANK_STAT_BONUS[i + 1] - RANK_STAT_BONUS[i];
    const gained = distribute(growthWeights(this.p), pts, () => this.rng.next());
    this.addStats(gained);
    this.syncPlayerCombatant();
    this.say('RANGO', [`Tu rango ha subido a ${this.p.rank}.`, formatStats(gained)], 'epic');
  }

  /** Si hay combate, aplica al combatiente los atributos y la vida actuales de la ficha. */
  syncPlayerCombatant(): void {
    const pl = this.run.combat?.allies.find((a) => a.role === 'player');
    if (!pl) return;
    const d = this.d;
    const lost = pl.maxHp - pl.hp;
    pl.maxHp = d.maxHp;
    pl.atk = d.atk;
    pl.mag = d.mag;
    pl.def = d.def;
    pl.agi = d.agi;
    pl.crit = d.crit;
    pl.evasion = d.evasion;
    // La ficha manda: si se curó (despertar), el combatiente también; si no, conserva el daño.
    pl.hp = this.p.hp >= d.maxHp ? d.maxHp : Math.max(1, Math.min(d.maxHp, d.maxHp - lost));
    this.p.hp = pl.hp;
  }

  // ===================================================================
  // Alineación, flags
  // ===================================================================

  align(n: number): void {
    this.run.alignment += n;
  }

  flag(k: string): number {
    return this.run.flags[k] ?? 0;
  }

  setFlag(k: string, v = 1): void {
    this.run.flags[k] = v;
  }

  incFlag(k: string, n = 1): void {
    this.run.flags[k] = (this.run.flags[k] ?? 0) + n;
  }

  meetCharacter(id: string): void {
    this.bond(id, 15);
    if (!this.run.charactersMet.includes(id)) this.run.charactersMet.push(id);
    if (!this.meta.codex.characters.includes(id)) this.meta.codex.characters.push(id);
  }

  // ===================================================================
  // Inventario
  // ===================================================================

  consumableStacks(): number {
    return this.p.bag.filter((i) => i.kind === 'consumible').length;
  }

  /** Añade un objeto. Si no cabe, se vende automáticamente. */
  addItem(it: Item, silent = false): boolean {
    const bag = this.p.bag;
    if (it.kind === 'consumible' || it.kind === 'material') {
      const same = bag.find((b) => b.kind === it.kind && b.id === it.id);
      if (same && (same.kind === 'consumible' || same.kind === 'material')) {
        same.qty += it.qty;
        return true;
      }
      if (it.kind === 'consumible' && this.consumableStacks() >= this.p.consumableSlots) {
        const v = itemValue(it);
        this.p.gold += v;
        if (!silent) this.say('INVENTARIO', [`No te caben más consumibles. Vendes ${itemName(it)} por ${v} de oro.`]);
        return false;
      }
      bag.push(it);
      return true;
    }
    const equips = bag.filter((b) => b.kind === 'equipo').length;
    if (equips >= BAG_SIZE) {
      const v = itemValue(it);
      this.p.gold += v;
      if (!silent) this.say('INVENTARIO', [`La bolsa está llena. Vendes ${itemName(it)} por ${v} de oro.`]);
      return false;
    }
    bag.push(it);
    return true;
  }

  countItem(id: string): number {
    const it = this.p.bag.find((b) => (b.kind === 'consumible' || b.kind === 'material') && b.id === id);
    return it && (it.kind === 'consumible' || it.kind === 'material') ? it.qty : 0;
  }

  consume(id: string, n = 1): boolean {
    const it = this.p.bag.find((b) => (b.kind === 'consumible' || b.kind === 'material') && b.id === id);
    if (!it || (it.kind !== 'consumible' && it.kind !== 'material') || it.qty < n) return false;
    it.qty -= n;
    if (it.qty <= 0) this.p.bag = this.p.bag.filter((b) => b !== it);
    return true;
  }

  removeItem(uid: string): Item | undefined {
    const it = this.p.bag.find((b) => b.uid === uid);
    if (it) this.p.bag = this.p.bag.filter((b) => b !== it);
    return it;
  }

  equip(uid: string, slot?: 'acc1' | 'acc2'): void {
    const it = this.p.bag.find((b) => b.uid === uid);
    if (!it || it.kind !== 'equipo') return;
    const target = it.slot === 'accesorio' ? (slot ?? (this.p.equipment.acc1 ? 'acc2' : 'acc1')) : it.slot;
    const prev = this.p.equipment[target];
    this.removeItem(uid);
    this.p.equipment[target] = it;
    if (prev) this.p.bag.push(prev);
    this.clampHp();
  }

  unequip(slot: 'arma' | 'armadura' | 'acc1' | 'acc2'): void {
    const it = this.p.equipment[slot];
    if (!it) return;
    if (this.p.bag.filter((b) => b.kind === 'equipo').length >= BAG_SIZE) return;
    delete this.p.equipment[slot];
    this.p.bag.push(it);
    this.clampHp();
  }

  /** Usa un consumible fuera de combate. Devuelve el texto del efecto o null. */
  useFieldItem(id: string): string | null {
    const def = CONSUMABLES[id];
    if (!def || this.countItem(id) === 0) return null;
    let text = '';
    switch (id) {
      case 'pocion_s': this.heal(0.3); text = 'Recuperas un 30 % de vida.'; break;
      case 'pocion_m': this.heal(0.6); text = 'Recuperas un 60 % de vida.'; break;
      case 'pocion_l': this.heal(1); text = 'Recuperas toda la vida.'; break;
      case 'eter': this.heal(0, 0.5); text = 'Recuperas maná.'; break;
      case 'eter_m': this.heal(0, 1); text = 'Recuperas todo el maná.'; break;
      case 'tonico_m': this.run.buffs.tonico = 2; text = 'Tus dos próximos entrenamientos darán el doble de experiencia.'; break;
      case 'elixir': this.fullHeal(); text = 'Vida y maná al máximo.'; break;
      case 'tonico': this.run.buffs.tonico = 1; text = 'Tu próximo entrenamiento dará el doble de experiencia.'; break;
      case 'piedra_despertar': this.addStats({ fue: 1, agi: 1, int: 1, vit: 1, per: 1 }); text = '+1 a todos tus stats.'; break;
      case 'runa_afinidad': {
        const a = this.randomNewAffinity();
        if (!a) return 'Ya dominas todas las afinidades.';
        this.consume(id);
        this.addAffinity(a);
        return `La runa se rompe…`;
      }
      case 'piedra_retorno': {
        if (!this.run.dungeon || this.run.dungeon.kind === 'rojo' || this.run.dungeon.kind === 'final') return null;
        this.consume(id);
        this.exitDungeon(false, 'Usas la piedra de retorno y sales del portal con lo que llevas.');
        return 'Has salido del portal.';
      }
      default: return null;
    }
    this.consume(id);
    return text;
  }

  // ===================================================================
  // Días
  // ===================================================================

  advanceDays(n: number): void {
    for (let i = 0; i < n; i++) {
      if (this.run.day >= this.run.maxDays) break;
      this.run.day++;
      this.dailyTick();
    }
    this.storyTick();
    this.run.usedToday = [];
    this.run.guildRecruits = undefined;
    this.prepareServices(0.35);
    this.newDayOptions();
    this.maybeNewQuest();
    if (this.run.day >= this.run.maxDays) {
      this.say('ALERTA DEL SISTEMA', [`Día ${this.run.maxDays}. El Gran Portal se ha abierto sobre la ciudad.`, 'No hay vuelta atrás.'], 'bad');
    }
  }

  private dailyTick(): void {
    const p = this.p;
    p.tempMods = p.tempMods.map((m) => ({ ...m, days: m.days - 1 })).filter((m) => m.days > 0);
    for (const k of Object.keys(this.run.buffs)) {
      if (k === 'tonico') continue; // carga: dura hasta el próximo entrenamiento
      this.run.buffs[k]--;
      if (this.run.buffs[k] <= 0) delete this.run.buffs[k];
    }
    this.heal(0.1, 0.2);
    // Compañeros: salario y días restantes
    for (const c of [...this.run.companions]) {
      if (c.daysLeft !== null) {
        c.daysLeft--;
        if (c.daysLeft <= 0) {
          this.run.companions = this.run.companions.filter((x) => x !== c);
          this.say('GREMIO', [`${c.name} se despide: su tiempo contigo ha terminado.`]);
          continue;
        }
      }
      if (c.wage > 0) {
        if (p.gold >= c.wage) p.gold -= c.wage;
        else {
          c.loyalty -= 15;
          this.say('GREMIO', [`No puedes pagar a ${c.name}. Su lealtad baja.`], 'bad');
        }
      }
      c.hp = Math.min(c.maxHp, c.hp + Math.round(c.maxHp * 0.25));
      if (c.characterId) this.bond(c.characterId, 3);
      if (c.injured) {
        c.injured--;
        if (c.injured <= 0) {
          c.injured = 0;
          c.hp = Math.max(c.hp, Math.round(c.maxHp * 0.6));
          this.say('GRUPO', [`${c.name} se ha recuperado de sus heridas y vuelve a luchar.`], 'good');
        }
      }
    }
    // Estrés: baja un poco cada día; los rasgos caducan.
    this.run.stress = Math.max(0, (this.run.stress ?? 0) - 4);
    if (this.p.traits?.length) {
      for (const t of [...this.p.traits]) {
        if (this.run.day >= Number(this.run.flags[`trait_${t}`] ?? 0)) {
          this.p.traits = this.p.traits.filter((x) => x !== t);
          this.say('ESTRÉS', [`${TRAITS[t]?.good ? 'Se desvanece' : 'Se te pasa'}: ${TRAITS[t]?.name ?? t}.`], 'system');
        }
      }
    }
    // Fatiga del sistema: muchos días seguidos sin descansar pasan factura.
    this.run.fatigue = (this.run.fatigue ?? 0) + 1;
    if ((this.run.fatigue ?? 0) === 6) this.say('FATIGA', ['Llevas muchos días sin descansar. Tu cuerpo lo nota.', 'Descansa en casa para recuperarte.'], 'bad');
    if ((this.run.fatigue ?? 0) >= 6) this.addTempMod(this.rng.pick(STAT_KEYS), -1, 1, 'Fatiga');
    // Viaje
    const tr = this.run.travel;
    if (tr) {
      tr.daysLeft--;
      if (tr.daysLeft <= 0) this.endTravel(false);
    }
    // Encargos del gremio vencidos
    for (const c of [...(this.run.contracts ?? [])]) {
      if (this.run.day > c.deadline) {
        this.run.contracts = this.run.contracts!.filter((x) => x !== c);
        this.failContract(c);
      }
    }
    // Misión diaria vencida
    const q = this.run.quest;
    if (q && !q.done && this.run.day > q.deadline) {
      this.run.quest = null;
      this.punish(q.text);
    }
  }

  newDayOptions(): void {
    const r = this.run;
    const opts: DayOption[] = [];
    if (r.day >= r.maxDays) {
      r.dayOptions = [{ id: 'final', action: 'final', label: 'Entrar en el Gran Portal', desc: 'El jefe final te espera. Prepárate bien antes de entrar.', cost: 0 }];
      return;
    }
    if (r.travel) {
      r.dayOptions = this.travelOptions();
      return;
    }
    opts.push({ id: 'home', action: 'home', label: 'Quedarse en casa', desc: `Recuperas vida y maná. Sin experiencia.${(r.fatigue ?? 0) >= 4 ? ' Quita la fatiga.' : ''}`, cost: 1 });

    // Entrenamientos (2 distintos). Con Ímpetu, el primero del día no gasta el día.
    const trainings = this.rng.sample(TRAININGS, 2);
    for (const t of trainings) {
      opts.push({ id: `train_${t.id}`, action: 'train', label: t.label, desc: t.desc, cost: 1, payload: { train: t.id } });
    }
    this.applyImpetus(opts);

    // Portal (casi siempre hay uno; a veces dos)
    // Días 1-3: siempre hay al menos un portal normal de tu rango o inferior (arranque seguro).
    const early = r.day <= 3;
    let nPortals = this.rng.chance(0.25) ? 2 : this.rng.chance(0.85) ? 1 : 0;
    if (early) nPortals = Math.max(1, nPortals);
    for (let i = 0; i < nPortals; i++) opts.push(this.portalOption(i, early && i === 0));

    // Examen de rango
    const next = rankIndex(this.p.rank) + 1;
    const failDay = this.flag('examFail');
    if (next < RANKS.length && this.p.level >= RANK_EXAM_LEVEL[rankAt(next)] && (!failDay || r.day >= failDay + 3)) {
      opts.push({ id: 'exam', action: 'exam', label: `Examen de reevaluación (rango ${rankAt(next)})`, desc: 'La Asociación mide tu poder. Si ganas, subes de rango. Si suspendes, no podrás repetir hasta dentro de 3 días.', cost: 0 });
    }

    // Gremio
    if (this.rng.chance(0.7)) {
      opts.push({ id: 'guild', action: 'guild', label: 'Visitar el gremio', desc: 'Reclutar compañeros o aceptar encargos. Solo gastas el día si haces un trabajo.', cost: 0 });
    }

    // Invitaciones de viaje (a partir del día 6, una a la vez)
    if (r.day >= 6 && r.day <= r.maxDays - 6 && this.rng.chance(0.3)) {
      const ok = DESTINATIONS.filter((d) => d.id !== 'jeju' && rankIndex(this.p.rank) >= rankIndex(d.minRank) && !this.flag(`viaje_${d.id}`));
      if (ok.length) {
        const d = this.rng.pick(ok);
        opts.push({ id: `travel_${d.id}`, action: 'travel', label: `${d.icon} Viajar a ${d.name}`, desc: `${d.desc} Te recibe ${d.host}. ${d.stay + 1} días fuera.`, cost: 1, payload: { dest: d.id } });
      }
    }

    // Eventos de ciudad
    const cityEvents = this.availableEvents('city');
    const nEvents = this.rng.chance(0.5) ? 2 : 1;
    for (const ev of this.pickEvents(cityEvents, nEvents)) {
      opts.push({ id: `ev_${ev.id}`, action: 'event', label: ev.option ?? ev.title, desc: ev.optionDesc ?? '', cost: ev.cost ?? 1, payload: { event: ev.id } });
    }

    // Misiones ocultas (siempre que se cumplan)
    for (const ev of this.availableEvents('hidden')) {
      opts.push({ id: `ev_${ev.id}`, action: 'event', label: ev.option ?? ev.title, desc: ev.optionDesc ?? '', cost: ev.cost ?? 1, payload: { event: ev.id } });
    }

    r.dayOptions = opts;
  }

  // ===================================================================
  // Historia de la run: Cacería, némesis
  // ===================================================================

  /** Cada nuevo día: la Cacería escala y el otro cazador reaparece. */
  storyTick(): void {
    const r = this.run;
    if (r.phase !== 'day' || r.combat || r.day >= r.maxDays) return;
    const h = r.hunt;
    if (h && h.stage < 3 && r.day >= 7 && r.day - h.last >= (h.stage === 0 ? 4 : 5) && !r.travel) {
      const chance = this.pact('caceria') ? 0.6 : 0.35;
      const due = r.day >= this.huntDue();
      // Cada paso se fuerza una sola vez: a quien huye no le llueven encuentros.
      const step = `${h.stage}-${h.wins}`;
      if (h.stage === 2 ? due : (due && h.forced !== step) || this.rng.chance(chance)) {
        if (due) h.forced = step;
        h.last = r.day;
        this.startEvent(h.stage === 0 ? 'hunt_horda' : h.stage === 1 ? 'hunt_subdito' : 'hunt_rival');
        return;
      }
    }
    const n = r.nemesis;
    // Si el otro cazador será el rival de la Cacería, tras el mal presentimiento ya no vuelve hasta entonces.
    const waiting = !!n && n.met >= 3 && !!h && h.stage < 3 && h.rivalName === n.name;
    if (n && !n.defeated && !waiting && !r.travel && r.day >= 4 && r.day - n.last >= 6 && this.rng.chance(0.25)) {
      n.last = r.day;
      this.startEvent(n.met === 0 ? 'nem_encuentro' : n.met === 1 ? 'nem_portal' : 'nem_decision');
    }
  }

  /**
   * Día en que el siguiente paso de la Cacería llega seguro: hordas, súbdito y rival
   * caben antes del final aunque la suerte no acompañe (proporcional a la duración).
   */
  huntDue(): number {
    const h = this.run.hunt!;
    const day = h.stage === 0 ? (h.wins === 0 ? 10 : 15) : h.stage === 1 ? 20 : 24;
    return Math.round((day * this.run.maxDays) / 35);
  }

  /** Nombre del cazador némesis (para textos). */
  nemesisName(): string {
    return this.run.nemesis?.name ?? 'el otro cazador';
  }

  /** Grupo de la Cacería según la fase. */
  huntSpecs(stage: number): EnemySpec[] {
    const h = this.run.hunt!;
    const rank = this.p.rank;
    const mon = h.by === 'monarca';
    if (stage === 0) {
      const pool = mon ? ['espectro_cripta', 'bestia_colmillo', 'hormiga_alada', 'esqueleto', 'lobo_infernal'] : ['soldado_luz', 'engendro_estelar', 'grifo'];
      return Array.from({ length: 3 }, () => ({ def: this.rng.pick(pool), level: this.p.level, rank }));
    }
    if (stage === 1) {
      const sub = mon ? this.rng.pick(['jefe_espectral', 'jefe_reina_plaga', 'jefe_lobo', 'jefe_hielo']) : this.rng.pick(['jefe_heraldo', 'heraldo_itarim']);
      return [{ def: sub, level: this.p.level + 2, rank, boss: true, story: true }, { def: mon ? 'espectro_demoniaco' : 'soldado_luz', level: this.p.level, rank, minion: true }];
    }
    return [{ def: 'cazador', level: this.p.level + 4, rank: rankAt(rankIndex(rank) + 1), boss: true, story: true, kit: 'rival', name: h.rivalName, hunter: { cls: this.run.nemesis?.cls ?? 'guerrero', aff: h.rivalAff } }, { def: '', level: this.p.level + 1, rank, minion: true }];
  }

  /** Un intento de «¡Levántate!» sobre la escena de extracción en cabeza. */
  tryExtract(): void {
    const sc = this.run.queue[0];
    if (!sc || sc.type !== 'extract' || sc.tries <= 0) return;
    sc.tries--;
    if (this.rng.chance(sc.chance)) {
      sc.last = 'ok';
      sc.tries = 0;
      if (this.addShadow(sc.shadow)) this.resonance(5);
    } else sc.last = 'fail';
  }

  /** Estrés del cazador: sube con el peligro; a 100, crisis (o virtud). */
  addStress(n: number, reason?: string): void {
    const r = this.run;
    if (n > 0 && this.p.blessings?.includes('i_virtud')) n = Math.round(n * 0.75);
    const before = r.stress ?? 0;
    r.stress = Math.max(0, Math.min(100, before + n));
    if (n > 0 && before < 70 && r.stress >= 70) this.say('ESTRÉS', [`${reason ? `${reason}. ` : ''}Te tiemblan las manos. Estrés ${r.stress}/100.`, 'Descansa en casa antes de que se rompa algo.'], 'bad');
    if (r.stress < 100) return;
    r.stress = 50;
    const p = this.p;
    const traits = (p.traits ??= []);
    const virtue = this.rng.chance(0.25);
    const pool = (virtue ? GOOD_TRAITS : BAD_TRAITS).filter((t) => !traits.includes(t));
    if (!pool.length) return;
    const t = this.rng.pick(pool);
    traits.push(t);
    r.flags[`trait_${t}`] = r.day + TRAIT_DAYS;
    this.mark(`${virtue ? 'Virtud' : 'Crisis'}: ${TRAITS[t].name}`);
    this.say(virtue ? '¡VIRTUD!' : 'CRISIS', virtue
      ? ['El miedo te atraviesa… y te endurece.', `🌟 ${TRAITS[t].name}: ${TRAITS[t].desc}`, `Dura ${TRAIT_DAYS} días.`]
      : ['La presión puede contigo.', `💢 ${TRAITS[t].name}: ${TRAITS[t].desc}`, `Dura ${TRAIT_DAYS} días (o descansa en casa para acortarlo).`], virtue ? 'epic' : 'bad');
  }

  hasTrait(t: string): boolean {
    return !!this.p.traits?.includes(t);
  }

  /** Rango de un modificador del Pacto de castigo (0 = no firmado). */
  pact(id: string): number {
    return pactLevel(this.run.pact, id);
  }

  /** Relación con un personaje (0–100). */
  bond(id: string, n: number): void {
    const b = (this.run.bonds ??= {});
    b[id] = Math.max(0, Math.min(100, (b[id] ?? 0) + n));
  }

  bondOf(id: string): number {
    return this.run.bonds?.[id] ?? 0;
  }

  addBlessing(id: string): void {
    const bl = (this.p.blessings ??= []);
    if (!bl.includes(id)) bl.push(id);
  }

  /** Apunta un momento clave en la cronología de la run. */
  mark(text: string): void {
    (this.run.timeline ??= []).push({ day: this.run.day, text });
  }

  /** Gasta días desde un evento (trabajos del gremio, misiones). */
  spendDays(n: number): void {
    this.run.flags.pendingDays = (this.run.flags.pendingDays ?? 0) + n;
  }

  /** Da un objeto único (una sola vez por run). */
  giveUniqueReward(id: string): void {
    const got = (this.run.uniques ??= []);
    if (got.includes(id)) {
      this.say('BOTÍN', [reward100(this)], 'good');
      return;
    }
    got.push(id);
    const it = makeUnique(this.rng, this.uid('i'), id, this.p.level);
    this.addItem(it);
    this.resonance(10);
    this.say('OBJETO ÚNICO', [`Obtienes: ${it.name}.`, UNIQUES[id].desc], 'epic');
  }

  // ===================================================================
  // Viajes
  // ===================================================================

  startTravel(dest: string): void {
    const d = DEST_BY_ID[dest];
    if (!d) return;
    this.setFlag(`viaje_${d.id}`);
    this.run.travel = { dest: d.id, daysLeft: d.stay + 1, total: d.stay + 1 };
    this.say('VIAJE', [`Viajas a ${d.name}. Te recibe ${d.host}.`, `Pasarás ${d.stay} días allí: sus portales son más duros, pero el botín es mejor.`], 'epic');
    this.contractProgress('viaje', 1);
    if (this.rng.chance(0.7)) this.startEvent(`tr_${d.id}`);
  }

  endTravel(early: boolean): void {
    const tr = this.run.travel;
    if (!tr) return;
    const d = DEST_BY_ID[tr.dest];
    this.run.travel = null;
    this.say('VUELTA A CASA', [early ? `Vuelves antes de tiempo de ${d.name}.` : `Tu estancia en ${d.name} ha terminado. Vuelves a Corea.`]);
  }

  travelOptions(): DayOption[] {
    const tr = this.run.travel!;
    const d = DEST_BY_ID[tr.dest];
    const opts: DayOption[] = [
      { id: 'home', action: 'home', label: 'Descansar en el hotel', desc: 'Recuperas vida y maná.', cost: 1 },
    ];
    const t = this.rng.pick(TRAININGS);
    opts.push({ id: `train_${t.id}`, action: 'train', label: `${t.label} (${d.name})`, desc: t.desc, cost: 1, payload: { train: t.id } });
    this.applyImpetus(opts);
    const ri = this.portalBaseRank();
    for (let i = 0; i < 2; i++) {
      const rank = rankAt(ri + (i === 1 ? 1 : 0));
      const theme = this.pickTheme(rank, d.id);
      const th = THEME_BY_ID[theme];
      const kind: DungeonKind = this.rng.chance(0.2) ? 'rojo' : this.rng.chance(0.2) ? 'larga' : 'normal';
      opts.push({
        id: `portal_${i}`, action: 'portal',
        label: `${th.icon} ${th.name} · ${PORTAL_INFO[kind].name.toLowerCase()} · rango ${rank}`,
        desc: `${AFFINITIES[th.element].icon} ${AFFINITIES[th.element].name}. ${this.elementAdvice(th.element)} Portal local: más duro, mejor botín.`,
        cost: 1, payload: { rank, kind, element: th.element, theme, local: d.id },
      });
    }
    const evs = this.availableEvents('city').filter((e) => e.id.startsWith(`tr_${d.id}`) || e.id.startsWith('tr_any'));
    for (const ev of this.pickEvents(evs, 1)) {
      opts.push({ id: `ev_${ev.id}`, action: 'event', label: ev.option ?? ev.title, desc: ev.optionDesc ?? '', cost: ev.cost ?? 1, payload: { event: ev.id } });
    }
    opts.push({ id: 'return', action: 'return', label: 'Volver antes a Corea', desc: `Te quedan ${tr.daysLeft} días aquí.`, cost: 1 });
    return opts;
  }

  // ===================================================================
  // Encargos del gremio (con plazo)
  // ===================================================================

  /** Ofertas de encargos del día (no se guardan hasta aceptarse). */
  contractOffers(): Contract[] {
    const d = this.run.day;
    const ri = rankIndex(this.p.rank);
    const rank = rankAt(ri);
    const theme = this.pickTheme(rank);
    const gold = (n: number) => Math.round(n * (1 + ri * 0.5));
    const list: Contract[] = [
      { id: this.uid('k'), kind: 'portal', text: `Cerrar 2 portales de rango ${rank} o superior en 5 días.`, goal: 2, progress: 0, deadline: d + 5, param: rank, reward: { gold: gold(180), rep: 10, item: 'raro' } },
      { id: this.uid('k'), kind: 'cazar', text: `Abatir ${12 + ri * 2} monstruos en 4 días.`, goal: 12 + ri * 2, progress: 0, deadline: d + 4, reward: { gold: gold(150), rep: 8 } },
      { id: this.uid('k'), kind: 'tematico', text: `Limpiar un portal «${THEME_BY_ID[theme].name}» en 6 días.`, goal: 1, progress: 0, deadline: d + 6, param: theme, reward: { gold: gold(220), rep: 12, item: 'epico' } },
      { id: this.uid('k'), kind: 'rojo', text: 'Sobrevivir a un portal rojo en 8 días.', goal: 1, progress: 0, deadline: d + 8, reward: { gold: gold(320), rep: 15, item: 'epico' } },
      { id: this.uid('k'), kind: 'cazadores', text: 'Detener a 2 grupos de cazadores criminales en 7 días.', goal: 2, progress: 0, deadline: d + 7, reward: { gold: gold(260), rep: 14, item: 'raro' } },
    ];
    return this.rng.sample(list, 2);
  }

  acceptContract(c: Contract): boolean {
    const list = (this.run.contracts ??= []);
    if (list.length >= 2) return false;
    list.push(c);
    return true;
  }

  contractProgress(kind: string, n: number, param?: string): void {
    for (const c of [...(this.run.contracts ?? [])]) {
      if (c.kind !== kind) continue;
      if (kind === 'portal' && c.param && param && rankIndex(param as Rank) < rankIndex(c.param as Rank)) continue;
      if (kind === 'tematico' && c.param !== param) continue;
      c.progress += n;
      if (c.progress >= c.goal) {
        this.run.contracts = this.run.contracts!.filter((x) => x !== c);
        this.run.guildRep = (this.run.guildRep ?? 0) + c.reward.rep;
        const lines = ['Encargo cumplido.', `+${this.gainGold(c.reward.gold)} de oro · +${c.reward.rep} de reputación con el gremio`];
        if (c.reward.item) {
          const it = makeEquipment(this.rng, this.uid('i'), this.p.level + 1, c.reward.item, { prefer: this.topInclination() });
          this.addItem(it);
          lines.push(`Recompensa: ${itemName(it)}`);
        }
        for (const co of this.run.companions) co.loyalty = Math.min(100, co.loyalty + 5);
        this.say('GREMIO', lines, 'good');
      }
    }
  }

  /** Fallar un encargo: multa, reputación, lealtad y un golpe a tu ánimo (stats temporales). */
  failContract(c: Contract): void {
    const fine = Math.min(this.p.gold, Math.round(c.reward.gold * 0.5));
    this.p.gold -= fine;
    this.run.guildRep = (this.run.guildRep ?? 0) - Math.round(c.reward.rep * 1.5);
    for (const co of this.run.companions) co.loyalty = Math.max(0, co.loyalty - 12);
    const k = this.rng.pick(STAT_KEYS);
    this.addTempMod(k, -2, 4, 'Deshonra');
    this.say('ENCARGO FALLIDO', [`No has cumplido: «${c.text}»`, `Multa de ${fine} de oro, −${Math.round(c.reward.rep * 1.5)} de reputación y tus compañeros pierden confianza.`, `−2 ${k.toUpperCase()} durante 4 días.`], 'bad');
  }

  /** Rango de portal acorde a ti: tu rango, pero sin pasarte de lo que tu nivel aguanta. */
  portalBaseRank(): number {
    let byLevel = 0;
    for (let i = 1; i < RANKS.length; i++) if (this.p.level >= RANK_EXAM_LEVEL[RANKS[i]] - 2) byLevel = i;
    return Math.min(rankIndex(this.p.rank), byLevel);
  }

  private portalOption(i: number, safe = false): DayOption {
    const ri = this.portalBaseRank();
    const kind = safe ? 'normal' : this.rng.weighted<DungeonKind>([
      { value: 'normal', weight: 64 }, { value: 'larga', weight: 9 }, { value: 'rojo', weight: 7 },
      { value: 'doble', weight: 6 + (this.flag('sistema') ? 4 : 0) }, { value: 'inestable', weight: 7 }, { value: 'elemental', weight: 7 },
    ]);
    // El rango superior sale al azar (algo más a menudo que antes). Un portal rojo puede
    // subir un rango más, aunque ya fuera superior: hasta dos por encima del tuyo.
    let offset = safe ? this.rng.weighted([{ value: -1, weight: 30 }, { value: 0, weight: 70 }]) : this.rng.weighted([
      { value: -1, weight: 18 }, { value: 0, weight: 52 }, { value: 1, weight: 25 }, { value: 2, weight: 5 },
    ]);
    if (kind === 'rojo' && offset < 2 && this.rng.chance(0.4)) offset++;
    const rank = rankAt(ri + offset);
    const theme = this.pickTheme(rank);
    const element = kind === 'elemental' ? this.rng.pick(AFFINITY_IDS) : THEME_BY_ID[theme].element;
    const info = PORTAL_INFO[kind];
    const th = THEME_BY_ID[theme];
    return {
      id: `portal_${i}`,
      action: 'portal',
      label: `${th.icon} ${th.name} · ${info.name.toLowerCase()} · rango ${rank}`,
      desc: `${AFFINITIES[element].icon} ${AFFINITIES[element].name}. ${this.elementAdvice(element)} ${info.desc}${overText(rankIndex(rank) - rankIndex(this.p.rank))}`,
      cost: 1,
      payload: { rank, kind, element, theme },
    };
  }

  /** Temática de portal que encaja con el rango (en casa o en el destino del viaje). */
  pickTheme(rank: Rank, local?: string): string {
    const ri = rankIndex(rank);
    const pool = THEMES.filter((t) => (local ? t.local === local || DEST_BY_ID[local]?.themes.includes(t.id) : !t.local) &&
      rankIndex(t.minRank) <= ri && ri <= rankIndex(t.maxRank));
    const any = THEMES.filter((t) => (local ? t.local === local || DEST_BY_ID[local]?.themes.includes(t.id) : !t.local));
    return this.rng.pick(pool.length ? pool : any.length ? any : THEMES).id;
  }

  /** Cómo te va una afinidad enemiga según la tuya. */
  elementAdvice(enemy: AffinityId): string {
    const mine = this.p.affinities;
    if (mine.some((a) => BEATS[a] === enemy)) return '✅ Tu afinidad les vence.';
    if (BEATS[enemy] === this.p.primaryAffinity) return '⚠ Su afinidad vence a la tuya.';
    if (mine.includes(enemy)) return '➖ Resisten tu afinidad.';
    return '';
  }

  availableEvents(context: EventDef['context']): EventDef[] {
    return EVENTS.filter((e) => {
      if (e.context !== context) return false;
      if (e.once && this.flag(`ev_done_${e.id}`)) return false;
      if (e.minDay && this.run.day < e.minDay) return false;
      if (e.minRank && rankIndex(this.p.rank) < rankIndex(e.minRank)) return false;
      if (e.maxRank && rankIndex(this.p.rank) > rankIndex(e.maxRank)) return false;
      if (e.character && this.run.charactersMet.includes(e.character) && !e.repeatable) return false;
      try {
        return e.condition ? e.condition(this) : true;
      } catch {
        return false;
      }
    });
  }

  pickEvents(list: EventDef[], n: number): EventDef[] {
    const out: EventDef[] = [];
    const pool = [...list];
    const perBonus = totalStats(this.p).per / 100;
    while (out.length < n && pool.length) {
      const ev = this.rng.weighted(pool.map((e) => ({ value: e, weight: (e.weight ?? 1) * (e.rare ? 1 + perBonus : 1) })));
      out.push(ev);
      pool.splice(pool.indexOf(ev), 1);
    }
    return out;
  }

  /** ¿Tiene Ímpetu disponible hoy? (nivel 8 o VIT 16: un entrenamiento extra al día) */
  hasImpetus(): boolean {
    return (this.p.level >= IMPETUS_LEVEL || totalStats(this.p).vit >= IMPETUS_VIT) && !this.run.usedToday.includes('impetu');
  }

  /** Recalcula el coste vigente de los entrenamientos (equipo o nivel pueden haber cambiado). */
  refreshImpetus(): void {
    this.applyImpetus(this.run.dayOptions);
  }

  private applyImpetus(opts: DayOption[]): void {
    const can = this.hasImpetus();
    for (const o of opts) {
      if (o.action !== 'train') continue;
      const t = TRAININGS.find((x) => x.id === o.payload?.train);
      o.cost = can ? 0 : 1;
      o.desc = can ? `⚡ Ímpetu: no gasta el día (−40 % EXP). ${t?.desc ?? ''}` : t?.desc ?? o.desc;
      if (o.payload) o.payload.impetu = can ? 1 : 0;
    }
  }

  /** El jugador elige una opción del día. */
  chooseDayOption(optId: string): void {
    const opt = this.run.dayOptions.find((o) => o.id === optId);
    if (!opt) return;
    // El coste se valida al elegir, no cuando se generaron las opciones del día.
    if (opt.action === 'train') this.applyImpetus([opt]);
    this.run.dayOptions = this.run.dayOptions.filter((o) => o.id !== optId);
    if (opt.action === 'train' && opt.payload?.impetu) {
      this.run.usedToday.push('impetu');
      this.applyImpetus(this.run.dayOptions);
    }
    if (opt.cost === 0) this.run.counters.days0++;
    this.run.flags.pendingDays = (this.run.flags.pendingDays ?? 0) + opt.cost;
    switch (opt.action) {
      case 'home': return this.doHome();
      case 'train': return this.doTrain(String(opt.payload!.train ?? opt.payload!.stat), !!opt.payload!.impetu);
      case 'portal':
        return this.enterDungeon(opt.payload!.rank as Rank, opt.payload!.kind as DungeonKind, opt.payload!.element as AffinityId | undefined, opt.payload!.theme as string | undefined, opt.payload!.local as string | undefined);
      case 'travel': return this.startTravel(String(opt.payload!.dest));
      case 'return': return this.endTravel(true);
      case 'exam': return this.startExam();
      case 'guild': return this.startEvent('guild');
      case 'event': return this.startEvent(opt.payload!.event as string);
      case 'final': return this.enterDungeon(rankAt(Math.max(rankIndex(this.p.rank), this.portalBaseRank() + 1)), 'final');
    }
  }

  private doHome(): void {
    this.fullHeal();
    this.run.fatigue = 0;
    this.run.stress = Math.max(0, (this.run.stress ?? 0) - 30);
    for (const t of this.p.traits ?? []) if (!TRAITS[t]?.good) this.run.flags[`trait_${t}`] = Math.min(Number(this.run.flags[`trait_${t}`] ?? 0), this.run.day + 2);
    for (const c of this.run.companions) {
      c.hp = c.maxHp;
      c.loyalty = Math.min(100, c.loyalty + 3);
    }
    const lines = ['Descansas en casa. Vida y maná al máximo.'];
    this.say('DESCANSO', lines, 'good');
    const evs = this.availableEvents('home');
    if (evs.length && this.rng.chance(0.5)) this.startEvent(this.pickEvents(evs, 1)[0].id);
  }

  private doTrain(id: string, impetus = false): void {
    // (compatibilidad: guardados antiguos llevaban el stat en vez del id)
    const t = TRAININGS.find((x) => x.id === id) ?? TRAININGS.find((x) => x.stat === id)!;
    const tonic = this.run.buffs.tonico ? 2 : 1;
    if ((this.run.buffs.tonico ?? 0) > 1) this.run.buffs.tonico--;
    else delete this.run.buffs.tonico;
    // Primero inclinación y atributos; después el EXP (la subida a nivel 10 los tiene en cuenta)
    for (const [c, n] of Object.entries(t.incl)) this.p.inclination[c as BaseClassId] += n;
    const gains: Partial<Stats> = {};
    const lines: string[] = [];
    if (t.stat === 'afinidad') {
      gains.int = 1;
      this.addMastery(this.p.primaryAffinity, 10);
      for (const a of this.p.affinities) if (a !== this.p.primaryAffinity) this.addMastery(a, 5);
      lines.push(`Meditas sobre tu afinidad ${AFFINITIES[this.p.primaryAffinity].name}.`);
      if (this.rng.chance(0.04)) {
        const a = this.randomNewAffinity();
        if (a) this.addAffinity(a);
      }
    } else {
      const k = t.stat as StatKey;
      gains[k] = this.rng.chance(0.3) ? 2 : 1;
    }
    this.addStats(gains);
    const exp = this.gainExp((30 + this.p.level * 8) * tonic * (1 + rankIndex(this.p.rank) * 0.05) * (impetus ? 0.6 : 1));
    lines.unshift(t.done);
    lines.push(`+${exp} EXP · ${formatStats(gains)}`);
    this.say('ENTRENAMIENTO', lines, 'good');
    this.questProgress('entrenar', 1);
    // Lesión
    if (this.rng.chance(0.06)) {
      const k = this.rng.pick(STAT_KEYS);
      this.addTempMod(k, -2, 3, 'Lesión');
      this.say('LESIÓN', [`Te has excedido. −2 ${k.toUpperCase()} durante 3 días.`], 'bad');
      if (this.rng.chance(0.25)) {
        this.run.flags.pendingDays = (this.run.flags.pendingDays ?? 0) + 1;
        this.say('LESIÓN', ['La lesión es seria: pierdes un día más recuperándote.'], 'bad');
      }
    } else if (this.rng.chance(0.18)) {
      const evs = this.availableEvents('training');
      if (evs.length) this.startEvent(this.pickEvents(evs, 1)[0].id);
    }
  }

  private startExam(): void {
    const to = rankAt(rankIndex(this.p.rank) + 1);
    this.say('EXAMEN', [`La Asociación de Cazadores te somete al examen de rango ${to}.`, 'Derrota al guardián de la evaluación.']);
    startCombat(this, [{ def: 'examinador', level: Math.max(this.p.level, RANK_LEVEL[to][0]) + 1, rank: to, boss: true }], { type: 'exam', toRank: to }, false);
  }

  // ===================================================================
  // Misiones diarias del sistema
  // ===================================================================

  maybeNewQuest(): void {
    if (this.run.quest && !this.run.quest.done) return;
    if (this.run.day >= this.run.maxDays - 1) return;
    if (!this.rng.chance(this.run.day === 1 ? 1 : 0.45)) return;
    const d = this.run.day;
    const lvl = this.p.level;
    const options = [
      { id: 'entrenar', text: 'Entrenamiento diario: entrena hoy o mañana.', deadline: d + 1, goal: 1, reward: 'stats' },
      { id: 'entrenar', text: 'Disciplina: entrena 2 veces en 3 días.', deadline: d + 3, goal: 2, reward: 'stats' },
      { id: 'cazar', text: `Cacería: derrota a ${4 + Math.floor(lvl / 4)} monstruos en 3 días.`, deadline: d + 3, goal: 4 + Math.floor(lvl / 4), reward: 'exp' },
      { id: 'portal', text: 'Limpieza: supera un portal en 3 días.', deadline: d + 3, goal: 1, reward: 'item' },
      { id: 'jefe', text: 'Caza mayor: derrota a un jefe en 4 días.', deadline: d + 4, goal: 1, reward: 'item' },
      { id: 'oro', text: `Ahorro: consigue ${150 + lvl * 25} de oro en 4 días.`, deadline: d + 4, goal: 150 + lvl * 25, reward: 'stats' },
    ];
    const q = this.rng.pick(options);
    this.run.quest = { ...q, progress: 0, done: false };
    this.say('MISIÓN DIARIA', [q.text, 'Si no la cumples, habrá una penalización.'], 'system');
  }

  questProgress(id: string, n: number): void {
    const q = this.run.quest;
    if (!q || q.done || q.id !== id) return;
    q.progress += n;
    if (q.progress >= q.goal) {
      q.done = true;
      this.run.counters.questsDone++;
      this.resonance(4);
      const lines = ['Misión completada.'];
      if (q.reward === 'stats') {
        const g = distribute(growthWeights(this.p), 3, () => this.rng.next());
        this.addStats(g);
        lines.push(`Recompensa: ${formatStats(g)}`);
      } else if (q.reward === 'exp') {
        lines.push(`Recompensa: +${this.gainExp(60 + this.p.level * 15)} EXP`);
      } else {
        const it = makeEquipment(this.rng, this.uid('i'), this.p.level, rollRarity(this.rng, this.p.rank, 0.6), { prefer: this.topInclination() });
        this.addItem(it);
        lines.push(`Recompensa: ${itemName(it)}`);
      }
      this.say('MISIÓN DIARIA', lines, 'good');
    }
  }

  private punish(text: string): void {
    this.say('PENALIZACIÓN', [`No has cumplido la misión: «${text}»`, 'El sistema te envía a la zona de castigo.'], 'bad');
    if (this.rng.chance(0.6)) {
      const n = 2 + Math.floor(this.p.level / 12);
      startCombat(
        this,
        Array.from({ length: Math.min(3, n) }, () => ({ def: 'cienpies', level: this.p.level + 1, rank: this.p.rank })),
        { type: 'punishment' },
        false,
      );
    } else {
      const k = this.rng.pick(STAT_KEYS);
      this.addTempMod(k, -3, 3, 'Castigo del sistema');
      this.say('PENALIZACIÓN', [`−3 ${k.toUpperCase()} durante 3 días.`], 'bad');
    }
  }

  // ===================================================================
  // Mazmorras
  // ===================================================================

  enterDungeon(rank: Rank, kind: DungeonKind, element?: AffinityId, theme?: string, local?: string): void {
    const rooms: Record<DungeonKind, [number, number]> = {
      normal: [5, 7], larga: [9, 12], rojo: [6, 8], doble: [5, 6], inestable: [7, 8], elemental: [5, 6], final: [4, 4],
    };
    const total = this.rng.int(...rooms[kind]);
    const over = rankIndex(rank) - rankIndex(this.p.rank);
    if (over > 0 || kind === 'rojo' || kind === 'final') this.addStress(6 * Math.max(1, over) + (kind === 'rojo' ? 6 : 0), 'Un portal peligroso');
    this.run.dungeon = {
      rank,
      kind,
      element,
      totalRooms: total,
      room: 0,
      choices: [],
      closesAt: kind === 'inestable' ? this.rng.int(3, 5) : undefined,
      bossDefeated: false,
      gains: { exp: 0, gold: 0, items: 0 },
      theme: kind === 'final' ? undefined : theme ?? this.pickTheme(rank),
      local,
    };
    this.run.phase = 'dungeon';
    this.run.portalAllies = [];
    this.refillAhead();
    this.run.dungeon.choices = this.roomChoices();
    const info = PORTAL_INFO[kind];
    const lines = [info.enter.replace('{rank}', rank)];
    if (kind === 'inestable') lines.push('El portal se cerrará pronto. Quizá no llegues al jefe.');
    if (kind === 'rojo') lines.push('No podrás salir hasta derrotar al jefe.');
    if (kind === 'larga' || kind === 'rojo' || kind === 'doble') lines.push('El tiempo se detiene dentro: todo contará como un solo día.');
    const th = this.run.dungeon.theme ? THEME_BY_ID[this.run.dungeon.theme] : undefined;
    if (th) lines.push(`${th.icon} ${th.name}: ${th.desc}`);
    this.say(kind === 'final' ? 'GRAN PORTAL' : 'PORTAL', lines, kind === 'rojo' || kind === 'final' ? 'bad' : 'system');
  }

  /** Mapa visible: guarda las dos tandas de salas siguientes. */
  refillAhead(): void {
    const dg = this.run.dungeon!;
    dg.ahead = [this.rollRooms(dg.room + 1), this.rollRooms(dg.room + 2)];
  }

  roomChoices(): RoomType[] {
    const dg = this.run.dungeon!;
    if (!dg.ahead?.length) return this.rollRooms(dg.room);
    const next = dg.ahead.shift()!;
    dg.ahead.push(this.rollRooms(dg.room + 2));
    return dg.room >= dg.totalRooms - 1 ? ['jefe'] : next.filter((t) => t !== 'jefe').length ? next.filter((t) => t !== 'jefe') : this.rollRooms(dg.room);
  }

  /** Salas que ofrece la posición `room` (0 = la primera). */
  rollRooms(room: number): RoomType[] {
    const dg = this.run.dungeon!;
    if (room >= dg.totalRooms - 1) return ['jefe'];
    if (room >= dg.totalRooms) return [];
    const n = this.rng.chance(0.35) ? 3 : 2;
    const pool: { value: RoomType; weight: number }[] = [
      { value: 'combate', weight: 40 },
      { value: 'elite', weight: room > 0 ? 12 : 0 },
      { value: 'cofre', weight: 13 },
      { value: 'evento', weight: 18 },
      { value: 'trampa', weight: 8 },
      { value: 'descanso', weight: dg.kind === 'final' ? 25 : 8 },
      { value: 'secreta', weight: 4 + (dg.kind === 'doble' ? 4 : 0) },
    ];
    const out: RoomType[] = [];
    while (out.length < n) {
      const t = this.rng.weighted(pool);
      if (!out.includes(t)) out.push(t);
    }
    if (!out.includes('combate') && !out.includes('elite') && this.rng.chance(0.5)) out[0] = 'combate';
    return out;
  }

  canEnterSecret(): boolean {
    const dg = this.run.dungeon;
    if (!dg) return false;
    return this.countItem('llave') > 0 || totalStats(this.p).per >= 18 + rankIndex(dg.rank) * 6;
  }

  /**
   * Nivel de un enemigo: lo decide el RANGO DEL PORTAL y el día de la run (no tu nivel).
   * Un cazador de rango C en un portal E lo tiene fácil; uno E en un portal C, no.
   */
  enemyLevel(rank: Rank, bonus = 0): number {
    const [lo, hi] = PORTAL_BANDS[rank];
    const t = Math.min(1, (this.run.day - 1) / Math.max(1, this.run.maxDays - 1));
    const threatLv = this.pact('nivel');
    const local = this.run.dungeon?.local ? DEST_BY_ID[this.run.dungeon.local]?.levelBonus ?? 0 : 0;
    const lv = lo + (hi - lo) * t + this.rng.int(-1, 1) + bonus + threatLv + local;
    return Math.max(1, Math.round(lv));
  }

  /** Nivel del jefe: nunca muy por debajo de ti (no se convierte en un trámite). */
  bossLevel(rank: Rank): number {
    return Math.max(this.enemyLevel(rank, 2), this.p.level - 2);
  }

  enemyGroup(rank: Rank, n: number, elite = false): EnemySpec[] {
    const theme = this.run.dungeon?.theme;
    const th = this.pact('afijos');
    return Array.from({ length: n }, () => {
      const spec: EnemySpec = { def: '', level: this.enemyLevel(rank, elite ? 1 : 0), rank, elite, theme };
      if (elite && th) spec.affixes = this.rng.sample(['blindado', 'veloz', 'vampirico', 'explosivo', 'regenerador', 'inmune', 'invocador', 'espinoso', 'furioso'], rankIndex(rank) >= 3 ? 3 : 2);
      return spec;
    });
  }

  enterRoom(type: RoomType): void {
    const dg = this.run.dungeon!;
    dg.room++;
    dg.choices = []; // la sala queda pendiente hasta que se resuelva todo (settle)
    const rank = dg.rank;
    switch (type) {
      case 'combate': {
        const big = this.p.level >= 8 ? 1 : 0.3;
        const n = this.rng.weighted([{ value: 1, weight: 40 }, { value: 2, weight: 45 }, { value: 3, weight: 20 * big }]);
        // Desde el día 15, en portales C o más: 1 de cada 4 salas trae un ritual que cortar.
        const ritual = rankIndex(rank) >= 2 && this.run.day >= 15 && this.rng.chance(0.25);
        startCombat(this, this.enemyGroup(rank, ritual ? Math.max(2, n) : n), { type: 'dungeon', boss: false }, true);
        if (ritual) startRitual(this);
        break;
      }
      case 'elite':
        startCombat(this, this.enemyGroup(rank, this.rng.chance(0.4) ? 2 : 1, true), { type: 'dungeon', boss: false }, true);
        break;
      case 'jefe': {
        if (dg.kind === 'final') {
          const lvl = Math.max(25 + (this.run.threat ?? 0) * 2, this.p.level + 3);
          startCombat(this, [{ def: 'gran_portal', level: lvl, rank: 'S', boss: true }, { def: '', level: lvl - 4, rank: 'A', elite: true }], { type: 'final' }, false);
          const c = this.run.combat;
          if (c && this.flag('jinwoo_2')) {
            const boss = c.enemies[0];
            boss.hp = Math.round(boss.maxHp * 0.7);
            c.log.push('🌑 Tu sombra se mueve sola. Sung Jin-Woo sale de ella y parte el portal en dos: el jefe pierde un 30 % de vida.');
          }
        } else {
          const extra = this.pact('escolta') ? this.enemyGroup(rank, rankIndex(rank) >= 3 ? 2 : 1) : rankIndex(rank) >= 3 && this.rng.chance(0.5) ? this.enemyGroup(rank, 1) : [];
          startCombat(this, [{ def: '', level: this.bossLevel(rank), rank, boss: true, theme: dg.theme }, ...extra], { type: 'dungeon', boss: true }, false);
        }
        break;
      }
      case 'cofre': {
        if (this.rng.chance(0.13)) {
          this.say('¡MÍMICO!', ['El cofre tenía dientes.'], 'bad');
          startCombat(this, [{ def: 'slime', level: this.enemyLevel(rank, 1), rank, elite: true, mimic: true }], { type: 'dungeon', boss: false }, true);
        } else {
          this.giveLoot(rank, this.rng.int(1, 2), 0.2, 'COFRE');
          if (this.rng.chance(0.25)) {
            const gem = this.randomGem(rankIndex(rank) >= 3 ? 0.2 : 0);
            this.addItem(gem);
            this.say('COFRE', [`Entre el botín brilla una ${itemName(gem).toLowerCase()}.`], 'good');
          }
        }
        break;
      }
      case 'evento': {
        const evs = this.availableEvents('dungeon');
        if (evs.length) this.startEvent(this.pickEvents(evs, 1)[0].id);
        else this.giveLoot(rank, 1, 0, 'HALLAZGO');
        break;
      }
      case 'trampa': {
        const per = totalStats(this.p).per;
        const dodge = per / (per + 25 + rankIndex(rank) * 8);
        if (this.rng.chance(dodge)) {
          this.say('TRAMPA', ['Detectas una trampa a tiempo y la desactivas.', 'Detrás había algo escondido.'], 'good');
          this.giveLoot(rank, 1, 0.1, 'TRAMPA');
        } else {
          const dmg = this.hurt(0.12 + rankIndex(rank) * 0.02);
          this.say('TRAMPA', [`Caes en una trampa. −${dmg} de vida.`], 'bad');
        }
        break;
      }
      case 'descanso':
        this.heal(this.pact('descanso') ? 0.22 : 0.35, 0.5);
        for (const c of this.run.companions) c.hp = Math.min(c.maxHp, c.hp + Math.round(c.maxHp * 0.35));
        this.say('ZONA SEGURA', ['Encuentras un rincón tranquilo. Recuperas fuerzas.'], 'good');
        break;
      case 'secreta': {
        if (this.countItem('llave') > 0 && totalStats(this.p).per < 18 + rankIndex(rank) * 6) this.consume('llave');
        this.resonance(5);
        this.say('SALA SECRETA', ['Una sala que nadie había visto antes.'], 'epic');
        this.giveLoot(rank, 2, 0.9, 'SALA SECRETA');
        break;
      }
    }
  }

  /** Cierra la sala actual. Solo la llama settle(), cuando no queda nada pendiente. */
  afterRoom(): void {
    const dg = this.run.dungeon;
    if (!dg || this.run.combat || this.run.queue.length) return;
    if (dg.bossDefeated) {
      if (dg.kind === 'final') {
        this.exitDungeon(true);
        return;
      }
      if (dg.kind === 'doble' && !dg.hidden) {
        this.startEvent('portal_doble');
        return;
      }
      this.exitDungeon(true);
      return;
    }
    if (dg.kind === 'rojo' && !dg.extended && dg.room === dg.totalRooms - 2 && this.rng.chance(0.55)) {
      dg.extended = 3;
      dg.totalRooms += 3;
      this.refillAhead();
      this.startEvent('d_rojo_historia');
      return;
    }
    if (dg.closesAt && dg.room >= dg.closesAt) {
      this.exitDungeon(false, 'El portal inestable empieza a colapsar. Sales justo a tiempo, sin llegar al jefe.');
      return;
    }
    dg.choices = this.roomChoices();
  }

  canRetreat(): boolean {
    const dg = this.run.dungeon;
    return !!dg && dg.kind !== 'rojo' && dg.kind !== 'final';
  }

  exitDungeon(cleared: boolean, text?: string): void {
    const dg = this.run.dungeon;
    if (!dg) return;
    const lines: string[] = [];
    if (text) lines.push(text);
    if (cleared) {
      lines.push(`Portal de rango ${dg.rank} superado.`);
      this.run.counters.portals++;
      this.questProgress('portal', 1);
      this.contractProgress('portal', 1, dg.rank);
      if (dg.theme) this.contractProgress('tematico', 1, dg.theme);
      if (dg.kind === 'rojo') this.contractProgress('rojo', 1);
      if (dg.kind === 'elemental' && dg.element) {
        this.addMastery(dg.element, 12);
        if (!this.p.affinities.includes(dg.element) && this.rng.chance(0.35)) this.addAffinity(dg.element);
      }
    }
    lines.push(`Botín de la incursión: +${dg.gains.exp} EXP, +${dg.gains.gold} de oro, ${dg.gains.items} objetos.`);
    this.say('SALIDA DEL PORTAL', lines, cleared ? 'good' : 'system');
    this.run.dungeon = null;
    this.run.phase = 'day';
    this.run.portalAllies = [];
    // Los compañeros de un solo portal se despiden al salir
    for (const c of [...this.run.companions]) {
      if (c.daysLeft === 0) this.run.companions = this.run.companions.filter((x) => x !== c);
    }
    // Los compañeros con poca lealtad pueden irse al salir
    for (const c of [...this.run.companions]) {
      if (c.loyalty < 15 && this.rng.chance(0.5)) {
        this.run.companions = this.run.companions.filter((x) => x !== c);
        this.say('GREMIO', [`${c.name} se marcha sin despedirse. Su lealtad estaba por los suelos.`], 'bad');
      }
    }
  }

  giveLoot(rank: Rank, n: number, bonus: number, title: string): Item[] {
    const items: Item[] = [];
    const per = totalStats(this.p).per;
    const b = bonus + per / 250 + legacy(this.run.legacyFloor).lootBonus;
    for (let i = 0; i < n; i++) {
      const r = this.rng.next();
      let it: Item;
      if (r < 0.5) {
        const lvl = Math.max(1, Math.round((RANK_LEVEL[rank][0] + RANK_LEVEL[rank][1]) / 2 + this.rng.int(-2, 2)));
        it = makeEquipment(this.rng, this.uid('i'), lvl, rollRarity(this.rng, rank, b), { prefer: this.preferredClass() });
      } else if (r < 0.82) {
        it = makeConsumable(this.uid('i'), randomConsumableId(this.rng, rank));
      } else {
        it = makeMaterial(this.uid('i'), materialForRank(rank), this.rng.int(1, 3));
      }
      items.push(it);
    }
    const gold = this.gainGold(this.rng.int(8, 20) * (1 + rankIndex(rank)) * n);
    for (const it of items) this.addItem(it);
    if (this.run.dungeon) {
      this.run.dungeon.gains.items += items.length;
      this.run.dungeon.gains.gold += gold;
    }
    this.push({ type: 'loot', title, items });
    if (items.some((i) => i.kind === 'equipo' && (i.rarity === 'legendario' || i.rarity === 'mitico'))) this.resonance(8);
    return items;
  }

  // ===================================================================
  // Eventos
  // ===================================================================

  startEvent(id: string, vars?: Record<string, string | number>): void {
    const ev = EVENTS.find((e) => e.id === id);
    if (!ev) {
      console.error(`Evento desconocido: ${id}`);
      return;
    }
    if (ev.character) this.meetCharacter(ev.character);
    const v = { ...(vars ?? {}) };
    if (ev.setup) ev.setup(this, v);
    this.push({ type: 'event', eventId: id, vars: v });
  }

  /** Resuelve la opción elegida de la escena de evento que está en cabeza de la cola. */
  resolveEvent(choiceIndex: number): void {
    const scene = this.run.queue[0];
    if (!scene || scene.type !== 'event') return;
    const ev = EVENTS.find((e) => e.id === scene.eventId)!;
    const vars = scene.vars ?? {};
    const choices = this.eventChoices(ev, vars);
    const choice = choices[choiceIndex];
    if (!choice || (choice.enabled && !choice.enabled(this, vars))) return;
    this.popScene();
    if (ev.once) this.setFlag(`ev_done_${ev.id}`);
    this.resolving(() => {
      const lines = choice.run(this, vars);
      if (lines && lines.length) this.say(ev.title.toUpperCase(), lines, choice.tone ?? 'system');
    });
  }

  eventChoices(ev: EventDef, vars: Record<string, string | number>): EventChoice[] {
    const list = typeof ev.choices === 'function' ? ev.choices(this, vars) : ev.choices;
    const visible = list.filter((c) => !c.visible || c.visible(this, vars));
    // Nunca dejar una escena sin salida: si nada está disponible, se puede seguir.
    if (!visible.some((c) => !c.enabled || c.enabled(this, vars))) {
      visible.push({ label: 'Seguir adelante', run: () => [] });
    }
    return visible;
  }

  // ===================================================================
  // Compañeros
  // ===================================================================

  makeCompanion(cls: BaseClassId, rank: Rank, level: number, name: string, opts: Partial<Companion> = {}): Companion {
    const ri = rankIndex(rank);
    const maxHp = Math.round((50 + level * 13) * (1 + ri * 0.12));
    return {
      uid: this.uid('c'),
      name,
      classId: cls,
      rank,
      level,
      hp: maxHp,
      maxHp,
      atk: Math.round((6 + level * 2.4) * (1 + ri * 0.12)),
      loyalty: 60,
      daysLeft: null,
      wage: Math.round(5 + level * 1.5 + ri * 6),
      ...opts,
    };
  }

  /** Sube un nivel a un compañero (vida y ataque según su rango). */
  levelCompanion(c: Companion): void {
    const ref = this.makeCompanion(c.classId, c.rank, c.level + 1, c.name);
    const ratio = c.hp / Math.max(1, c.maxHp);
    c.level++;
    c.maxHp = ref.maxHp;
    c.atk = ref.atk;
    c.hp = Math.round(c.maxHp * ratio);
  }

  /** Coste del hospital de la Asociación para curar a un compañero herido. */
  hospitalCost(c: Companion): number {
    return 40 + c.level * 12 + rankIndex(c.rank) * 30;
  }

  hospital(uid: string): boolean {
    const c = this.run.companions.find((x) => x.uid === uid);
    if (!c) return false;
    const cost = this.hospitalCost(c);
    if (this.p.gold < cost || (!c.injured && c.hp >= c.maxHp)) return false;
    this.p.gold -= cost;
    c.injured = 0;
    c.hp = c.maxHp;
    c.loyalty = Math.min(100, c.loyalty + 5);
    this.say('HOSPITAL', [`Los sanadores de la Asociación atienden a ${c.name}. Vuelve como nuevo.`, `−${cost} de oro · +5 de lealtad`], 'good');
    return true;
  }

  /** Da una poción de la mochila a un compañero (fuera de combate). */
  potionCompanion(uid: string): boolean {
    const c = this.run.companions.find((x) => x.uid === uid);
    const id = ['pocion_s', 'pocion_m', 'pocion_l'].find((x) => this.countItem(x) > 0);
    if (!c || !id || c.hp >= c.maxHp || c.injured) return false;
    this.consume(id);
    const pct = id === 'pocion_s' ? 0.35 : id === 'pocion_m' ? 0.6 : 1;
    c.hp = Math.min(c.maxHp, c.hp + Math.round(c.maxHp * pct));
    c.loyalty = Math.min(100, c.loyalty + 2);
    return true;
  }

  setStance(uid: string, stance: Stance): void {
    const c = this.run.companions.find((x) => x.uid === uid);
    if (c) c.stance = stance;
  }

  recruit(c: Companion): boolean {
    if (this.run.companions.length >= MAX_COMPANIONS) return false;
    this.run.companions.push(c);
    return true;
  }

  // ===================================================================
  // Herrero, tienda, mercader
  // ===================================================================

  /** Multiplicador de precios del herrero (Inflación del Pacto y bendición de riqueza). */
  smithMul(): number {
    return (this.pact('precios') ? 1.25 : 1) * (this.p.blessings?.includes('b_yoo_riqueza') ? 0.85 : 1);
  }

  /** Forja: núcleo de jefe + esencias → arma con técnica propia de tu afinidad. */
  forgeCost(): { gold: number; mats: [string, number][] } {
    return { gold: Math.round((250 + this.p.level * 18) * this.smithMul()), mats: [['nucleo', 1], ['esencia_c', 3], ['esencia_e', 2]] };
  }

  forge(): string {
    const cost = this.forgeCost();
    if (this.p.gold < cost.gold) return 'No tienes oro suficiente.';
    for (const [m, n] of cost.mats) if (this.countItem(m) < n) return 'Te faltan materiales.';
    this.p.gold -= cost.gold;
    for (const [m, n] of cost.mats) for (let i = 0; i < n; i++) this.consume(m);
    const aff = this.p.primaryAffinity;
    const rarity = this.p.level >= 25 ? 'legendario' : 'epico';
    const w = makeEquipment(this.rng, this.uid('i'), this.p.level + 2, rarity, { slot: 'arma', prefer: this.p.classId && CLASSES[this.p.classId].kind === 'base' ? this.p.classId as BaseClassId : null });
    w.tag = aff;
    w.effect = TAG_EFFECT[aff];
    w.skill = `wf_${aff}`;
    w.name = `${w.name} forjado`;
    w.value = Math.round(w.value * 1.4);
    if (!this.addItem(w)) return 'No te cabe en la mochila.';
    this.mark(`Forjas ${w.name}`);
    // En la Torre la run ya se liquidó: lo que hagas allí también cuenta para los logros.
    if (this.run.tower) this.checkAchievements('win');
    return `Forjas ${w.name}: lleva la técnica «${SKILLS[w.skill].name}».`;
  }

  /**
   * Materiales que vende el herrero a cambio de oro (otra salida para el oro y para no
   * depender solo del botín). Mejores con los días y el rango; el núcleo, uno al día.
   */
  smithMaterials(): { id: string; price: number; left: boolean }[] {
    const t = shopTier(this.run.day);
    const ri = rankIndex(this.p.rank);
    const dayMul = 1 + Math.max(0, this.run.day - 1) * 0.012;
    const ids = ['esencia_e'];
    if (t >= 1 || ri >= 2) ids.push('esencia_c');
    if (t >= 2 || ri >= 4) ids.push('esencia_a');
    if (this.run.day >= 10) ids.push('nucleo');
    return ids.map((id) => ({
      id,
      price: Math.round(MATERIALS[id].price * (id === 'nucleo' ? 4 : 3) * dayMul * this.smithMul()),
      left: id !== 'nucleo' || !this.run.usedToday.includes('nucleo_buy'),
    }));
  }

  buyMaterial(id: string): string {
    const m = this.smithMaterials().find((x) => x.id === id);
    if (!m) return 'El herrero no tiene eso hoy.';
    if (!m.left) return 'Hoy ya no le quedan núcleos.';
    if (this.p.gold < m.price) return 'No tienes oro suficiente.';
    this.p.gold -= m.price;
    if (id === 'nucleo') this.run.usedToday.push('nucleo_buy');
    this.addItem(makeMaterial(this.uid('i'), id, 1), true);
    return `Compras ${MATERIALS[id].name.toLowerCase()} por ${m.price} de oro.`;
  }

  /** Coste de encantar con una gema. */
  enchantCost(e: Equipment): number {
    return Math.round((60 + this.p.level * 6 + e.plus * 10) * this.smithMul());
  }

  /** Gemas que tienes (id de material → cantidad). */
  gemsOwned(): { id: string; effect: string; lv: number; qty: number }[] {
    const out: { id: string; effect: string; lv: number; qty: number }[] = [];
    for (const it of this.p.bag) {
      if (it.kind !== 'material') continue;
      const gm = parseGem(it.id);
      if (gm) out.push({ id: it.id, ...gm, qty: it.qty });
    }
    return out;
  }

  /** Encanta: arma → efecto al golpear (+ afinidad); armadura/accesorio → protección. Sustituye al anterior. */
  enchant(e: Equipment, gemId: string): string {
    const gm = parseGem(gemId);
    if (!gm) return 'Esa gema no sirve.';
    if (this.countItem(gemId) < 1) return 'No tienes esa gema.';
    const cost = this.enchantCost(e);
    if (this.p.gold < cost) return 'No tienes oro suficiente.';
    this.p.gold -= cost;
    this.consume(gemId);
    const def = GEMS[gm.effect];
    if (e.slot === 'arma') {
      const old = e.effect;
      e.effect = def.effect;
      e.effectLv = gm.lv;
      if (def.affinity) e.tag = def.affinity;
      renameForEffect(e, old);
      return `${itemName(e)}: ahora ${WEAPON_EFFECTS[def.effect].label.toLowerCase()}${gm.lv > 1 ? ' (pulida)' : ''}${def.affinity ? ` y es afín a ${AFFINITIES[def.affinity].name}` : ''}.`;
    }
    e.ward = gm.effect;
    return `${itemName(e)}: te protege de ${def.ward.map((s) => s).join(' y ')}.`;
  }

  polishCost(): number {
    return Math.round((80 + this.p.level * 4) * this.smithMul());
  }

  /** Pule tres gemas iguales en una pulida. */
  polishGem(effect: string): string {
    const id = gemItemId(effect);
    if (this.countItem(id) < 3) return 'Necesitas tres gemas iguales.';
    const cost = this.polishCost();
    if (this.p.gold < cost) return 'No tienes oro suficiente.';
    this.p.gold -= cost;
    for (let i = 0; i < 3; i++) this.consume(id);
    this.addItem(makeMaterial(this.uid('i'), gemItemId(effect, true), 1));
    return `Pules una ${GEMS[effect].name.toLowerCase()} pulida.`;
  }

  /** Una gema al azar (botín de élites, jefes y cofres). */
  randomGem(polishedChance = 0): Material {
    return makeMaterial(this.uid('i'), gemItemId(this.rng.pick(GEM_IDS), this.rng.chance(polishedChance)), 1);
  }

  /** Habilidades usables en combate: las tuyas y la técnica del arma forjada. */
  combatSkills(): string[] {
    const ws = this.p.equipment.arma?.skill;
    return ws && !this.p.skills.includes(ws) ? [...this.p.skills, ws] : this.p.skills;
  }

  upgradeCost(e: Equipment): { gold: number; mats: [string, number][] } {
    const rm = RARITIES.indexOf(e.rarity) + 1;
    const gold = Math.round(30 * Math.pow(e.plus + 1, 1.6) * (0.7 + rm * 0.3) * this.smithMul());
    const tier = e.plus < 3 ? 'esencia_e' : e.plus < 6 ? 'esencia_c' : 'esencia_a';
    const mats: [string, number][] = [[tier, 1 + (e.plus % 3)]];
    if (e.plus >= 7) mats.push(['nucleo', 1]);
    return { gold, mats };
  }

  upgradeChance(e: Equipment): number {
    const table = [1, 1, 1, 1, 1, 0.8, 0.65, 0.5, 0.38, 0.25]; // sin fallos hasta +5
    const bonus = this.run.smithToday?.bonus ?? 0;
    return Math.min(1, (table[e.plus] ?? 0) + bonus);
  }

  smith(): { scam: boolean; bonus: number } {
    if (!this.run.smithToday) {
      const r = this.rng.next();
      this.run.smithToday = r < 0.1 ? { scam: true, bonus: 0.1 } : r < 0.3 ? { scam: false, bonus: 0.1 } : { scam: false, bonus: 0 };
    }
    return this.run.smithToday;
  }

  /** Mejora un objeto. Devuelve el texto del resultado. */
  upgrade(e: Equipment): string {
    if (e.plus >= 10) return 'Ya está al máximo.';
    const cost = this.upgradeCost(e);
    if (this.p.gold < cost.gold) return 'No tienes oro suficiente.';
    for (const [m, n] of cost.mats) if (this.countItem(m) < n) return 'Te faltan materiales.';
    this.p.gold -= cost.gold;
    for (const [m, n] of cost.mats) this.consume(m, n);
    const sm = this.smith();
    if (sm.scam) {
      this.run.flags.smithScammed = 1;
      return 'El herrero golpea el metal con mucha ceremonia… pero el objeto no ha cambiado. Te ha estafado.';
    }
    if (this.rng.chance(this.upgradeChance(e))) {
      e.plus++;
      if (e.plus >= 8) this.resonance(4);
      this.clampHp();
      return `¡Éxito! ${itemName(e)}.`;
    }
    if (e.plus >= 8 && this.rng.chance(0.4)) {
      e.plus--;
      return `La mejora falla y el objeto se degrada a +${e.plus}.`;
    }
    return 'La mejora ha fallado. Pierdes los materiales.';
  }

  reforgeCost(e: Equipment): number {
    return Math.round((60 + e.value * 0.6) * this.smithMul());
  }

  reforge(e: Equipment): string {
    const cost = this.reforgeCost(e);
    if (this.p.gold < cost) return 'No tienes oro suficiente.';
    this.p.gold -= cost;
    if (this.smith().scam) return 'El herrero te cobra y te devuelve el objeto tal cual. Estafa.';
    const lvl = Math.max(1, Math.round((e.value / (RARITY_MULS[e.rarity] * RARITY_MULS[e.rarity]) - 10) / 4));
    const fresh = makeEquipment(this.rng, e.uid, lvl, e.rarity, { slot: e.slot });
    e.bonus = fresh.bonus;
    e.extras = fresh.extras;
    e.cursed = false;
    e.name = e.name.replace(/ \(maldit[oa]\)/, '');
    // Si cambia la afinidad de un arma con efecto, el efecto (y su nombre) siguen a la nueva afinidad.
    const oldFx = e.effect;
    if (e.effectLv) {
      // Encantada: la gema manda, conserva su efecto y su afinidad.
    } else {
      if (e.slot === 'arma' && e.effect && fresh.tag && fresh.tag !== e.tag) e.effect = TAG_EFFECT[fresh.tag];
      e.tag = fresh.tag;
    }
    if (e.effect !== oldFx) renameForEffect(e, oldFx);
    this.clampHp();
    return `Reforjado: ${describeBonus(e)}`;
  }

  fuseCost(a: Equipment, b: Equipment): number {
    return Math.round((80 + (a.value + b.value) * 0.4) * this.smithMul());
  }

  /** Dónde está equipado un objeto (o null si está en la mochila). */
  equippedSlot(uid: string): keyof Player['equipment'] | null {
    for (const [k, v] of Object.entries(this.p.equipment) as [keyof Player['equipment'], Equipment | undefined][]) if (v?.uid === uid) return k;
    return null;
  }

  fuse(a: Equipment, b: Equipment): string {
    if (a.slot !== b.slot) return 'Solo puedes fusionar objetos del mismo tipo.';
    if (a.uid === b.uid) return 'Elige dos objetos distintos.';
    const cost = this.fuseCost(a, b);
    if (this.p.gold < cost) return 'No tienes oro suficiente.';
    this.p.gold -= cost;
    // Si alguno estaba equipado, el resultado ocupa su hueco.
    const wornSlot = this.equippedSlot(a.uid) ?? this.equippedSlot(b.uid);
    for (const e of [a, b]) {
      const sl = this.equippedSlot(e.uid);
      if (sl) delete this.p.equipment[sl];
      else this.removeItem(e.uid);
    }
    const ri = Math.max(RARITIES.indexOf(a.rarity), RARITIES.indexOf(b.rarity));
    const up = this.rng.chance(0.35) ? 1 : 0;
    const rarity = RARITIES[Math.min(RARITIES.length - 1, ri + up)];
    const lvl = Math.max(1, Math.round(this.p.level * 0.9 + 2));
    const it = makeEquipment(this.rng, this.uid('i'), lvl, rarity, { slot: a.slot, baseId: this.rng.pick([a.baseId, b.baseId]) });
    it.plus = Math.floor(Math.max(a.plus, b.plus) / 2);
    // Herencia: el objeto nuevo puede quedarse con rasgos de los dos que se funden.
    const inherited: string[] = [];
    const parents = [a, b];
    // Una gema pasa entera (efecto, nivel y afinidad) y manda sobre lo demás.
    const gemSrc = it.slot === 'arma' ? parents.filter((p) => p.effectLv && p.effect) : [];
    const gemP = gemSrc.length ? this.rng.pick(gemSrc) : null;
    if (gemP) {
      const oldFx = it.effect;
      it.effect = gemP.effect;
      it.effectLv = gemP.effectLv;
      const aff = GEMS[gemP.effect!]?.affinity;
      if (aff) it.tag = aff;
      else if (gemP.tag) it.tag = gemP.tag;
      renameForEffect(it, oldFx);
      inherited.push(`${GEMS[gemP.effect!]?.name.toLowerCase() ?? 'gema'}${(gemP.effectLv ?? 1) > 1 ? ' pulida' : ''}`);
    }
    const tagSrc = parents.filter((p) => p.tag);
    if (!gemP && tagSrc.length && this.rng.chance(0.7)) {
      it.tag = this.rng.pick(tagSrc).tag;
      inherited.push(`afinidad ${AFFINITIES[it.tag as AffinityId]?.name ?? it.tag}`);
    }
    const fxSrc = parents.filter((p) => p.effect);
    if (!gemP && it.slot === 'arma' && fxSrc.length && this.rng.chance(0.7)) {
      const oldFx = it.effect;
      it.effect = this.rng.pick(fxSrc).effect;
      renameForEffect(it, oldFx); // el nombre describe el efecto definitivo
      inherited.push(WEAPON_EFFECTS[it.effect!].label.toLowerCase());
    }
    for (const p of parents) {
      for (const [k, v] of Object.entries(p.extras) as [keyof Equipment['extras'], number][]) {
        if (this.rng.chance(0.4) && v > (it.extras[k] ?? 0)) {
          it.extras[k] = v;
          inherited.push(`+${v} % ${EXTRA_NAMES[k] ?? k}`);
        }
      }
      for (const [k, v] of Object.entries(p.bonus) as [StatKey, number][]) {
        if (v > 0 && this.rng.chance(0.3) && v > (it.bonus[k] ?? 0)) {
          it.bonus[k] = v;
          inherited.push(`+${v} ${k.toUpperCase()}`);
        }
      }
    }
    // La protección de gema y la técnica de forja también se heredan.
    const wardSrc = parents.find((p) => p.ward);
    if (wardSrc && it.slot !== 'arma') it.ward = wardSrc.ward;
    const skSrc = parents.find((p) => p.skill);
    if (skSrc && it.slot === 'arma') it.skill = skSrc.skill;
    if (wornSlot) this.p.equipment[wornSlot] = it;
    else this.addItem(it);
    if (up) this.resonance(3);
    return `Resultado: ${itemName(it)} (${RARITY_INFO[rarity].name})${wornSlot ? ', equipado' : ''}.${inherited.length ? ` Hereda: ${inherited.join(', ')}.` : ''}`;
  }

  shopStock(): Item[] {
    if (!this.run.shopStock) {
      // Cada línea vende su versión del tramo de días y la siguiente (más cara) si la hay.
      const t = shopTier(this.run.day);
      const ids = new Set<string>();
      for (const line of SHOP_TIERS) {
        ids.add(line[t]);
        if (line[t + 1] && line[t + 1] !== line[t]) ids.add(line[t + 1]);
      }
      for (const id of ['bomba_humo', 'llave', 'piedra_retorno']) ids.add(id);
      const ri = rankIndex(this.p.rank);
      if (t >= 2 || ri >= 3) ids.add('elixir');
      if ((t >= 1 || ri >= 2) && this.rng.chance(0.3)) ids.add('pergamino_fuego');
      const stock: Item[] = [...ids].map((id) => makeConsumable(this.uid('s'), id, 1));
      stock.push(makeMaterial(this.uid('s'), t >= 2 ? 'esencia_c' : 'esencia_e', 1));
      if (ri >= 1 || t >= 1) stock.push(makeMaterial(this.uid('s'), gemItemId(this.rng.pick(GEM_IDS)), 1));
      if (t >= 1 || ri >= 2) stock.push(makeMaterial(this.uid('s'), t >= 2 ? 'esencia_a' : 'esencia_c', 1));
      for (let i = 0; i < 2; i++) {
        stock.push(makeEquipment(this.rng, this.uid('s'), this.p.level, this.rng.chance(0.25) ? 'raro' : 'comun', { prefer: this.topInclination() }));
      }
      this.run.shopStock = stock;
    }
    return this.run.shopStock;
  }

  /**
   * Oferta del día: un objeto especial que cambia cada día. Lo que sale depende de la
   * suerte (tu PER sube la probabilidad de lo bueno) y sale un 15 % más barato de lo normal.
   */
  dailyOffer(): NonNullable<RunState['dailyOffer']> {
    const cur = this.run.dailyOffer;
    if (cur && cur.day === this.run.day) return cur;
    const luck = Math.min(1.5, totalStats(this.p).per / 60);
    const t = shopTier(this.run.day);
    const bestPot = SHOP_TIERS[0][t];
    const lv = this.p.level;
    const pool: { w: number; good: number; tag: string; make: () => Item }[] = [
      { w: 10, good: 0, tag: 'Lote de pociones', make: () => makeConsumable(this.uid('o'), bestPot, 3) },
      { w: 8, good: 0, tag: 'Lote de éter', make: () => makeConsumable(this.uid('o'), SHOP_TIERS[1][t], 3) },
      { w: 7, good: 0, tag: 'Material de forja', make: () => makeMaterial(this.uid('o'), t >= 2 ? 'esencia_a' : t >= 1 ? 'esencia_c' : 'esencia_e', 4) },
      { w: 6, good: 1, tag: 'Tónicos', make: () => makeConsumable(this.uid('o'), 'tonico_m', 2) },
      { w: 6, good: 1, tag: 'Gema pulida', make: () => makeMaterial(this.uid('o'), gemItemId(this.rng.pick(GEM_IDS), true), 1) },
      { w: 5, good: 1, tag: 'Núcleo de jefe', make: () => makeMaterial(this.uid('o'), 'nucleo', 1) },
      { w: 5, good: 1, tag: 'Equipo épico', make: () => makeEquipment(this.rng, this.uid('o'), lv + 2, 'epico', { prefer: this.topInclination() }) },
      { w: 3, good: 2, tag: 'Elixires', make: () => makeConsumable(this.uid('o'), 'elixir', 2) },
      { w: 3, good: 2, tag: 'Piedra del despertar', make: () => makeConsumable(this.uid('o'), 'piedra_despertar', 1) },
      { w: 2, good: 2, tag: 'Pergamino de resurrección', make: () => makeConsumable(this.uid('o'), 'resurreccion', 1) },
      { w: 1.5, good: 3, tag: 'Equipo legendario', make: () => makeEquipment(this.rng, this.uid('o'), lv + 3, 'legendario', { prefer: this.topInclination() }) },
      { w: 0.8, good: 3, tag: 'Runa elemental', make: () => makeConsumable(this.uid('o'), 'runa_afinidad', 1) },
    ];
    const pick = this.rng.weighted(pool.map((p) => ({ value: p, weight: p.w * (1 + p.good * luck * 0.6) })));
    const item = pick.make();
    const qty = item.kind === 'equipo' ? 1 : item.qty;
    const one = item.kind === 'equipo' ? item : { ...item, qty: 1 };
    const offer = { day: this.run.day, item, price: Math.round(this.priceOf(one) * qty * 0.85), tag: pick.tag };
    this.run.dailyOffer = offer;
    return offer;
  }

  offerPrice(): number {
    return this.dailyOffer().price;
  }

  buyOffer(): string {
    const o = this.dailyOffer();
    if (o.sold) return 'La oferta de hoy ya está vendida.';
    if (this.p.gold < o.price) return 'No tienes oro suficiente.';
    if (!this.canAdd(o.item)) return 'No te cabe: haz hueco primero.';
    this.p.gold -= o.price;
    o.sold = true;
    this.addItem({ ...o.item, uid: this.uid('i') } as Item);
    return `Compras la oferta del día: ${itemName(o.item)}${o.item.kind !== 'equipo' && o.item.qty > 1 ? ` ×${o.item.qty}` : ''} por ${o.price} de oro.`;
  }

  priceOf(it: Item): number {
    // Los precios suben con el rango y con los días (hasta ~+40 % el día 35).
    const m = (1.3 + rankIndex(this.p.rank) * 0.08) * (1 + Math.max(0, this.run.day - 1) * 0.012) * (this.pact('precios') ? 1.25 : 1) * (this.p.blessings?.includes('w_avaricia') ? 2 : 1) * (this.p.blessings?.includes('b_yoo_riqueza') ? 0.85 : 1);
    if (it.kind === 'consumible') return Math.round(CONSUMABLES[it.id].price * m);
    if (it.kind === 'equipo') return Math.round(it.value * 2.6 * m);
    return Math.round(itemValue(it) * 2 * m);
  }

  buy(it: Item): string {
    const price = this.priceOf(it);
    if (this.p.gold < price) return 'No tienes oro suficiente.';
    if (!this.canAdd(it)) return it.kind === 'equipo' ? 'La bolsa está llena.' : 'No te quedan huecos de consumibles.';
    this.p.gold -= price;
    if (it.kind === 'equipo') {
      this.run.shopStock = this.run.shopStock?.filter((s) => s !== it);
      this.addItem(it);
    } else if (it.kind === 'material') {
      this.addItem(makeMaterial(this.uid('i'), it.id, 1));
    } else {
      this.addItem({ ...it, uid: this.uid('i') });
    }
    return `Compras ${itemName(it)} por ${price} de oro.`;
  }

  sell(uid: string): string {
    const it = this.p.bag.find((b) => b.uid === uid);
    if (!it) return '';
    let v = itemValue(it);
    if (it.kind === 'consumible' && it.qty > 1) {
      v = Math.round(v / it.qty);
      it.qty--;
    } else {
      this.removeItem(uid);
    }
    this.p.gold += v;
    // Desguace: el equipo vendido deja un material de mejora de su nivel.
    if (it.kind === 'equipo') {
      const ri = RARITIES.indexOf(it.rarity);
      const lvl = Math.max(1, Math.round(it.value / 12));
      const mat = lvl >= 26 || ri >= 4 ? 'esencia_a' : lvl >= 12 || ri >= 2 ? 'esencia_c' : 'esencia_e';
      const n = 1 + (ri >= 3 ? 1 : 0) + (it.plus >= 3 ? 1 : 0);
      this.addItem(makeMaterial(this.uid('i'), mat, n), true);
      if (ri >= 5 || it.plus >= 7) this.addItem(makeMaterial(this.uid('i'), 'nucleo', 1), true);
      return `Vendes ${itemName(it)} por ${v} de oro y lo desguazas: +${n} ${mat.replace('_', ' ').replace('esencia', 'esencia')}.`;
    }
    return `Vendes ${itemName(it)} por ${v} de oro.`;
  }

  /**
   * Genera (y deja guardadas) las existencias del día: tienda, humor del herrero y,
   * con cierta probabilidad, el mercader. Así abrir una tienda no consume azar.
   */
  prepareServices(merchantChance: number): void {
    this.run.shopStock = undefined;
    this.run.merchantStock = undefined;
    this.run.smithToday = undefined;
    this.shopStock();
    this.dailyOffer();
    this.smith();
    this.run.merchantHere = this.rng.chance(merchantChance);
    if (this.run.merchantHere) this.merchantStock();
  }

  merchantStock(): NonNullable<RunState['merchantStock']> {
    if (!this.run.merchantStock) {
      const stock: NonNullable<RunState['merchantStock']> = [];
      const lvl = this.p.level + 2;
      for (let i = 0; i < 3; i++) {
        const fake = this.rng.chance(0.32);
        if (this.rng.chance(0.3)) {
          const id = this.rng.pick(['runa_afinidad', 'piedra_despertar', 'resurreccion', 'elixir', 'pocion_l']);
          const def = CONSUMABLES[id];
          stock.push({ id: this.uid('o'), item: makeConsumable(this.uid('m'), id), claimed: def.rarity, fake, price: Math.round(def.price * (0.7 + this.rng.next() * 0.5)), notice: this.rng.next() });
        } else {
          const claimed = rollRarity(this.rng, rankAt(rankIndex(this.p.rank) + 1), 0.8);
          const real: Rarity = fake ? RARITIES[Math.max(0, RARITIES.indexOf(claimed) - this.rng.int(1, 2))] : claimed;
          const item = makeEquipment(this.rng, this.uid('m'), lvl, real, { prefer: this.topInclination(), cursed: fake && this.rng.chance(0.4) });
          if (fake) {
            const shown = makeEquipment(this.rng, this.uid('x'), lvl, claimed, { slot: item.slot });
            item.name = shown.name;
          }
          stock.push({ id: this.uid('o'), item, claimed, fake, price: Math.round(RARITY_MULS[claimed] * RARITY_MULS[claimed] * (25 + lvl * 7)), notice: this.rng.next() });
        }
      }
      this.run.merchantStock = stock;
    }
    return this.run.merchantStock;
  }

  /** ¿Detecta el jugador que una oferta es falsa? (estable por oferta) */
  detectsFake(offerId: string): boolean {
    const offer = this.run.merchantStock?.find((o) => o.id === offerId);
    if (!offer?.fake) return false;
    const per = totalStats(this.p).per;
    const need = 16 + rankIndex(this.p.rank) * 4;
    return per >= need && (offer.notice ?? 0) < 0.8;
  }

  /** ¿Cabe este objeto? (misma regla para tienda, mercader y eventos) */
  canAdd(it: Item): boolean {
    if (it.kind === 'equipo') return this.p.bag.filter((b) => b.kind === 'equipo').length < BAG_SIZE;
    if (it.kind === 'consumible') return this.countItem(it.id) > 0 || this.consumableStacks() < this.p.consumableSlots;
    return true;
  }

  buyFromMerchant(offerId: string): string {
    const offer = this.merchantStock().find((o) => o.id === offerId);
    if (!offer) return '';
    if (this.p.gold < offer.price) return 'No tienes oro suficiente.';
    if (!this.canAdd(offer.item)) return 'No te cabe: haz hueco en el inventario primero.';
    this.p.gold -= offer.price;
    this.run.merchantStock = this.merchantStock().filter((o) => o !== offer);
    if (offer.item.kind === 'consumible') {
      if (offer.fake) {
        this.align(0);
        return `Abres ${itemName(offer.item)}… está vacío. El mercader ya no está. Te ha estafado.`;
      }
      this.addItem({ ...offer.item, uid: this.uid('i') });
      return `Compras ${itemName(offer.item)}.`;
    }
    this.addItem(offer.item);
    if (offer.fake) {
      return `Al examinarlo con calma te das cuenta: ${itemName(offer.item)} es ${RARITY_INFO[(offer.item as Equipment).rarity].name.toLowerCase()}${(offer.item as Equipment).cursed ? ' y está maldito' : ''}. Te han estafado.`;
    }
    return `Compras ${itemName(offer.item)}. Parece auténtico.`;
  }

  // ===================================================================
  // Fin de la run y Torre
  // ===================================================================

  endRun(result: 'win' | 'lose'): void {
    const r = this.run;
    const m = this.meta;
    // Idempotente: una run ya liquidada no vuelve a contar (p. ej. morir en la Torre tras ganar).
    if (r.result) {
      if (r.tower) this.leaveTower(result === 'lose' ? 'death' : 'retreat');
      else r.phase = 'ended';
      return;
    }
    r.result = result;
    m.runsFinished++;
    if (r.flags.abandoned) m.abandons = (m.abandons ?? 0) + 1;
    if (result === 'win') {
      m.wins++;
      m.winsByAffinity[this.p.primaryAffinity] = (m.winsByAffinity[this.p.primaryAffinity] ?? 0) + 1;
      m.winStreak++;
      m.alignment = Math.max(-100, Math.min(100, m.alignment + r.alignment));
    } else {
      m.winStreak = 0;
    }
    for (const s of r.synergiesFound) if (!m.codex.synergies.includes(s)) m.codex.synergies.push(s);
    m.history.unshift({
      date: new Date().toISOString(),
      name: this.p.name,
      classId: this.p.classId,
      affinity: this.p.primaryAffinity,
      awakening: this.p.awakening ? awakeningFor(this.p.awakening.affinity, this.p.awakening.faction).title : null,
      rank: this.p.rank,
      level: this.p.level,
      day: r.day,
      result,
    });
    m.history = m.history.slice(0, 30);
    // Eco: tu personaje puede aparecer en runs futuras.
    m.echoes = [{ name: this.p.name, classId: this.p.classId, affinity: this.p.primaryAffinity, level: this.p.level, rank: this.p.rank, result }, ...(m.echoes ?? [])].slice(0, 8);
    if (result === 'win' && (r.threat ?? 0) >= (m.threatMax ?? 0) && (m.threatMax ?? 0) < PACT_MAX_HEAT) {
      m.threatMax = Math.min(PACT_MAX_HEAT, (r.threat ?? 0) + 2);
      this.say('PACTO DE CASTIGO', [`Has vencido con ${r.threat ?? 0} de calor.`, `Ahora puedes firmar pactos de hasta ${m.threatMax} de calor.`], 'epic');
    }
    if (r.daily) {
      const prev = m.daily;
      const better = !prev || prev.date !== r.daily || (result === 'win' && prev.result !== 'win') || (result === prev.result && r.day > prev.day);
      if (better) m.daily = { date: r.daily, result, day: r.day, level: this.p.level };
    }
    if (r.weekly) {
      const prev = m.weekly;
      const rec = { week: r.weekly.week, result, day: r.day, level: this.p.level };
      if (betterWeekly(prev, rec)) m.weekly = rec;
    }
    this.mark(result === 'win' ? 'Sobrevives al Gran Portal.' : `Caes en el día ${r.day}.`);
    this.checkAchievements(result);
    const unlockedNow = !m.towerUnlocked && playedRuns(m) >= TOWER_UNLOCK_RUNS;
    if (unlockedNow) m.towerUnlocked = true;
    r.dungeon = null;
    r.combat = null;
    if (unlockedNow) {
      this.say('SISTEMA', [`Has terminado ${TOWER_UNLOCK_RUNS} runs.`, 'Se ha desbloqueado la TORRE: 100 pisos para los que ganen el Gran Portal.'], 'epic');
    }
    if (result === 'win' && m.towerUnlocked) {
      this.startEvent('torre_oferta');
      r.phase = 'day';
    } else {
      r.phase = 'ended';
    }
  }

  /** Abandono voluntario: en la Torre es una retirada; antes del final cuenta como derrota. */
  abandon(): void {
    if (this.run.phase === 'ended') return;
    this.run.combat = null;
    this.run.queue = [];
    if (this.run.tower) {
      this.leaveTower('retreat');
      return;
    }
    if (this.run.result) {
      this.run.phase = 'ended';
      return;
    }
    this.run.flags.abandoned = 1;
    this.endRun('lose');
  }

  enterTower(): void {
    this.fullHeal();
    this.run.tower = { floor: 0, choices: [], rest: false };
    this.run.phase = 'tower';
    this.run.tower.choices = this.towerChoices();
    this.say('TORRE', ['Las puertas de la Torre se abren.', 'Cada 10 pisos encontrarás un guardián y un descanso.'], 'epic');
  }

  towerChoices(): RoomType[] {
    const t = this.run.tower!;
    const next = t.floor + 1;
    if (isTowerMilestone(next)) return ['jefe'];
    const pool: { value: RoomType; weight: number }[] = [
      { value: 'combate', weight: 50 }, { value: 'elite', weight: 15 }, { value: 'evento', weight: 15 }, { value: 'cofre', weight: 12 }, { value: 'trampa', weight: 8 },
    ];
    const out: RoomType[] = [];
    while (out.length < 2) {
      const r = this.rng.weighted(pool);
      if (!out.includes(r)) out.push(r);
    }
    return out;
  }

  towerRank(floor: number): Rank {
    return rankAt(Math.min(5, Math.floor(floor / 15)));
  }

  /** La Torre escala con el piso y también con tu nivel: siempre aprieta. */
  towerLevel(floor: number): number {
    return Math.max(Math.round(10 + floor * 0.8), this.p.level + Math.floor(floor / 8));
  }

  /** Vida extra de los enemigos de la Torre: crece más despacio desde el piso 26 (el reto lo ponen las condiciones). */
  towerMul(floor: number): number {
    return floor <= 25 ? 1 + floor / 90 : 1 + 25 / 90 + (floor - 25) / 115;
  }

  /** Condición del tramo de 10 pisos actual (desde el piso 21). */
  towerCondition(): (typeof TOWER_CONDITIONS)[number] | null {
    const id = this.run.tower?.cond;
    return TOWER_CONDITIONS.find((c) => c.id === id) ?? null;
  }

  private applyTowerCondition(): void {
    const c = this.run.combat;
    const cond = this.run.tower?.cond;
    if (!c || !cond) return;
    for (const e of c.enemies) {
      if (cond === 'furia') e.atk = Math.round(e.atk * 1.15);
      if (cond === 'coraza') e.statuses.push({ id: 'escudo', turns: 3, power: Math.round(e.maxHp * 0.12) });
      if (cond === 'veloz') e.speed = Math.round((e.speed ?? e.agi) * 1.6);
      if (cond === 'guardia' && e.guardMax) { e.guardMax += 1; e.guard = e.guardMax; }
    }
    if (cond === 'racion') c.mods.potionCap = 1;
  }

  enterTowerFloor(type: RoomType): void {
    const t = this.run.tower!;
    t.floor++;
    t.rest = false;
    t.choices = []; // el piso queda pendiente hasta resolverse (settle)
    const f = t.floor;
    // Cada 10 pisos (desde el 21) cambia la condición, y se anuncia al entrar al tramo.
    if (f >= 21 && (f % 10 === 1 || !t.cond)) {
      const pool = TOWER_CONDITIONS.filter((c) => c.id !== t.cond);
      const next = this.rng.pick(pool);
      t.cond = next.id;
      this.say('TORRE', [`Pisos ${f - ((f - 1) % 10)}–${f - ((f - 1) % 10) + 9}: ${next.name}.`, next.desc], 'bad');
    }
    const rank = this.towerRank(f);
    const lvl = this.towerLevel(f);
    switch (type) {
      case 'combate':
        startCombat(this, Array.from({ length: this.rng.int(2, 3) }, () => ({ def: '', level: lvl, rank, mul: this.towerMul(f) })), { type: 'tower', floor: f }, false);
        this.applyTowerCondition();
        break;
      case 'elite':
        startCombat(this, Array.from({ length: this.rng.int(1, 2) }, () => ({ def: '', level: lvl + 2, rank, elite: true, mul: this.towerMul(f) })), { type: 'tower', floor: f }, false);
        this.applyTowerCondition();
        break;
      case 'jefe': {
        const guardian = this.towerGuardian(f);
        startCombat(this, [{ def: guardian, level: lvl + 3, rank, boss: true, mul: this.towerMul(f) }], { type: 'tower', floor: f }, false);
        this.applyTowerCondition();
        break;
      }
      case 'cofre':
        this.giveLoot(rank, 1, 0.5, `PISO ${f}`);
        break;
      case 'trampa': {
        const dmg = this.hurt(0.1 + f / 1000);
        this.say(`PISO ${f}`, [`Una trampa antigua se activa. −${dmg} de vida.`], 'bad');
        break;
      }
      case 'evento': {
        const evs = this.availableEvents('tower');
        if (evs.length) this.startEvent(this.pickEvents(evs, 1)[0].id);
        else this.giveLoot(rank, 1, 0.3, `PISO ${f}`);
        break;
      }
    }
  }

  private towerGuardian(f: number): string {
    if (f === 25) return 'jefe_caballero';
    if (f === 50) return 'jefe_hormiga';
    if (f === 75) return 'jefe_demonio';
    if (f === 100) return 'jefe_dragon';
    return '';
  }

  /** Cierra el piso superado. Solo la llama settle(), cuando no queda nada pendiente. */
  afterTowerFloor(): void {
    const t = this.run.tower;
    if (!t || this.run.combat || this.run.queue.length) return;
    this.meta.towerRecord = Math.max(this.meta.towerRecord, t.floor);
    if (t.floor >= 100 && !this.meta.titles.includes(TOWER_TITLE)) {
      this.meta.titles.push(TOWER_TITLE);
      this.say('TÍTULO', [`Has alcanzado el piso 100.`, `Título permanente: «${TOWER_TITLE}».`, 'La Torre sigue… sin final.'], 'epic');
    }
    if (isTowerMilestone(t.floor)) {
      t.rest = true;
      this.fullHeal();
      // Servicios del santuario: herrero y mercader con existencias nuevas
      this.run.usedToday = [];
      this.prepareServices(1);
      this.say(`PISO ${t.floor}`, ['Un santuario de descanso. Recuperas toda la vida y el maná.', 'Hay un herrero y un mercader. Puedes seguir subiendo o retirarte con tu legado.'], 'good');
    }
    t.choices = this.towerChoices();
  }

  /** Concede los logros que se cumplan ahora (idempotente: cada uno, una vez). */
  checkAchievements(result: 'win' | 'lose'): void {
    const m = this.meta;
    const got = ACHIEVEMENTS.filter((a) => !(m.achievements ?? []).includes(a.id) && a.check(this, result));
    if (!got.length) return;
    m.achievements = [...(m.achievements ?? []), ...got.map((a) => a.id)];
    this.run.achNew = [...(this.run.achNew ?? []), ...got.map((a) => a.id)];
    this.say('🏆 LOGROS', got.flatMap((a) => [`${a.name}: ${a.desc}`, `Insignia desbloqueada: ${a.insignia} (${a.insigniaDesc})`]), 'epic');
  }

  leaveTower(reason: 'retreat' | 'death'): void {
    const t = this.run.tower;
    if (!t) {
      this.run.phase = 'ended';
      return;
    }
    const floor = reason === 'death' ? Math.max(0, t.floor - 1) : t.floor;
    this.meta.legacyFloor = floor;
    this.meta.towerRecord = Math.max(this.meta.towerRecord, floor);
    if (this.meta.history[0]) this.meta.history[0].tower = floor;
    this.say('TORRE', [
      reason === 'death' ? `Caes en el piso ${t.floor}.` : `Te retiras en el piso ${t.floor}.`,
      `Legado para tu siguiente run: piso ${floor}.`,
      `Récord: piso ${this.meta.towerRecord}.`,
    ], reason === 'death' ? 'bad' : 'epic');
    this.checkAchievements('win'); // la run se ganó antes de subir a la Torre
    this.run.tower = null;
    this.run.phase = 'ended';
  }
}

// ===== Datos auxiliares =====

/** Condiciones de la Torre: rotan cada 10 pisos desde el 21. */
export const TOWER_CONDITIONS = [
  { id: 'furia', name: '🔥 Furia', desc: 'Los enemigos golpean un 15 % más fuerte.' },
  { id: 'coraza', name: '🛡 Coraza', desc: 'Los enemigos empiezan con un escudo del 12 % de su vida (3 turnos).' },
  { id: 'veloz', name: '💨 Celeridad', desc: 'Los enemigos son mucho más rápidos: casi siempre actúan antes que tú.' },
  { id: 'guardia', name: '🧱 Guardia férrea', desc: 'La guardia enemiga tiene un punto más.' },
  { id: 'racion', name: '🧪 Racionamiento', desc: 'Solo puedes beber 1 poción por combate.' },
] as const;

/** Aviso de un portal por encima de tu rango: más peligro y más recompensa. */
function overText(over: number): string {
  if (over <= 0) return '';
  return over >= 2
    ? ' ☠ Dos rangos por encima del tuyo: muy peligroso, pero +40 % de EXP y oro y mucho más botín del jefe.'
    : ' ⚠ Por encima de tu rango: +20 % de EXP y oro y un botín extra del jefe.';
}

export const TOWER_TITLE = 'Conquistador de la Torre';

/** Pisos con guardián y santuario: cada 10 y además el 25 y el 75. */
export function isTowerMilestone(floor: number): boolean {
  return floor > 0 && (floor % 10 === 0 || floor % 25 === 0);
}

const RARITY_MULS: Record<Rarity, number> = { comun: 1, raro: 1.3, epico: 1.7, legendario: 2.2, mitico: 2.9 };

/** Coste de un ataque fuera de combate (con la rebaja de maestría 2). */
export function skillCostFor(p: Player, id: string): number {
  const s = SKILLS[id];
  if (!s) return 0;
  return Math.max(0, s.cost - (s.cost > 0 && skillMasteryLevel(p.skillUses?.[id] ?? 0) >= 2 ? 1 : 0));
}

export function describeBonus(e: Equipment): string {
  const parts: string[] = [];
  const b = formatStats(e.bonus);
  if (b) parts.push(b);
  for (const [k, v] of Object.entries(e.extras)) parts.push(`+${v} % ${EXTRA_NAMES[k] ?? k}`);
  if (e.tag) parts.push(`afín a ${AFFINITIES[e.tag as AffinityId]?.name ?? e.tag}`);
  if (e.effect && WEAPON_EFFECTS[e.effect]) parts.push(`${WEAPON_EFFECTS[e.effect].label} (${Math.round(WEAPON_EFFECTS[e.effect].chance * 100)} %)`);
  if (e.skill && SKILLS[e.skill]) parts.push(`técnica «${SKILLS[e.skill].name}»`);
  if (e.effectLv && e.effectLv > 1) parts.push('gema pulida');
  if (e.ward && GEMS[e.ward]) parts.push(`protege de ${GEMS[e.ward].ward.join(' y ')}`);
  return parts.join(', ') || 'sin bonificaciones';
}

export const EXTRA_NAMES: Record<string, string> = {
  crit: 'crítico', evasion: 'evasión', vida: 'vida', mana: 'maná', robo: 'robo de vida', oro: 'oro', exp: 'experiencia',
};

function firstAffinitySkill(a: AffinityId): string {
  return skillsInPool(a).find((s) => !s.minLevel)!.id;
}

export const TRAININGS: { id: string; stat: string; label: string; desc: string; done: string; incl: Partial<Record<BaseClassId, number>> }[] = [
  { id: 'fuerza', stat: 'fue', label: 'Entrenar fuerza', desc: 'Pesas y combate cuerpo a cuerpo. +FUE, EXP.', done: 'Levantas peso hasta que te tiemblan los brazos.', incl: { guerrero: 2 } },
  { id: 'agilidad', stat: 'agi', label: 'Entrenar agilidad', desc: 'Carreras y reflejos. +AGI, EXP.', done: 'Corres hasta que el mundo se vuelve borroso.', incl: { asesino: 2, tirador: 1 } },
  { id: 'mana', stat: 'int', label: 'Estudiar maná', desc: 'Libros y teoría del maná. +INT, EXP.', done: 'Lees tratados de maná hasta la madrugada.', incl: { mago: 2, invocador: 1 } },
  { id: 'resistencia', stat: 'vit', label: 'Entrenar resistencia', desc: 'Aguantar golpes y frío. +VIT, EXP.', done: 'Te sometes a un entrenamiento brutal de resistencia.', incl: { guerrero: 1, sanador: 1 } },
  { id: 'punteria', stat: 'per', label: 'Entrenar puntería', desc: 'Tiro al blanco y observación. +PER, EXP.', done: 'Horas de tiro al blanco. Ves cosas que antes no veías.', incl: { tirador: 2, invocador: 1 } },
  { id: 'meditar', stat: 'afinidad', label: 'Meditar afinidad', desc: 'Dominio de tu afinidad. +INT, dominio, EXP.', done: 'Meditas y sientes tu maná fluir.', incl: { mago: 1, sanador: 1, invocador: 1 } },
  { id: 'sigilo', stat: 'agi', label: 'Practicar sigilo', desc: 'Moverse sin ser visto. +AGI, EXP.', done: 'Practicas moverte sin hacer ruido.', incl: { asesino: 3 } },
  { id: 'auxilios', stat: 'vit', label: 'Primeros auxilios', desc: 'Curar a otros cazadores. +VIT, EXP.', done: 'Ayudas en la enfermería de la Asociación.', incl: { sanador: 3 } },
  { id: 'bestias', stat: 'per', label: 'Cuidar bestias', desc: 'Vínculo con criaturas. +PER, EXP.', done: 'Pasas el día con las bestias domadas del gremio.', incl: { invocador: 3 } },
];

/** Duración de la run (día del Gran Portal). */
export const RUN_DAYS = 35;
/** Ímpetu: un entrenamiento al día sin gastar el día. */
export const IMPETUS_LEVEL = 8;
export const IMPETUS_VIT = 16;

export const PORTAL_INFO: Record<DungeonKind, { name: string; desc: string; enter: string }> = {
  normal: { name: 'Portal', desc: 'Una mazmorra corriente. 1 día.', enter: 'Atraviesas un portal de rango {rank}.' },
  larga: { name: 'Mazmorra profunda', desc: 'Muchas salas, mucho botín. El día se congela dentro.', enter: 'El portal de rango {rank} lleva a una mazmorra enorme.' },
  rojo: { name: 'Portal rojo', desc: '¡Sin salida hasta matar al jefe! Mejor botín.', enter: 'El portal se tiñe de rojo al cruzarlo. Rango {rank}.' },
  doble: { name: 'Portal extraño', desc: 'Algo no cuadra en este portal…', enter: 'Algo en este portal de rango {rank} se siente… distinto.' },
  inestable: { name: 'Portal inestable', desc: 'Se cerrará pronto. Rápido y arriesgado.', enter: 'El portal de rango {rank} parpadea, inestable.' },
  elemental: { name: 'Portal elemental', desc: 'Impregnado de un elemento. Puede despertar una afinidad.', enter: 'Un portal elemental de rango {rank}. El aire vibra de maná.' },
  final: { name: 'Gran Portal', desc: 'El final de todo.', enter: 'El Gran Portal te engulle. Al otro lado, un ejército te espera.' },
};
