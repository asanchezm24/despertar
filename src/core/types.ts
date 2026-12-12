// Tipos del juego. Todo lo que va en RunState/Meta debe ser serializable a JSON
// (sin funciones): la lógica vive en los ficheros de datos y en el motor.

export type StatKey = 'fue' | 'agi' | 'int' | 'vit' | 'per';
export type Stats = Record<StatKey, number>;
export const STAT_KEYS: StatKey[] = ['fue', 'agi', 'int', 'vit', 'per'];

export const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'] as const;
export type Rank = (typeof RANKS)[number];

export type AffinityId = 'fuego' | 'agua' | 'rayo' | 'tierra' | 'viento' | 'hielo' | 'luz' | 'sombra';
export type BaseClassId = 'guerrero' | 'asesino' | 'mago' | 'sanador' | 'tirador' | 'invocador';
export type ClassId = string; // base, híbrida u oculta
export type Faction = 'monarca' | 'fragmento';

export type Rarity = 'comun' | 'raro' | 'epico' | 'legendario' | 'mitico';
export const RARITIES: Rarity[] = ['comun', 'raro', 'epico', 'legendario', 'mitico'];

export type Slot = 'arma' | 'armadura' | 'accesorio';
export type EquipSlot = 'arma' | 'armadura' | 'acc1' | 'acc2';

export type StatusId =
  | 'sangrado'
  | 'quemadura'
  | 'veneno'
  | 'congelado'
  | 'mojado'
  | 'electrizado'
  | 'aturdido'
  | 'escudo'
  | 'marca'
  | 'debil'
  | 'fortalecido'
  | 'regeneracion'
  | 'sigilo'
  | 'enraizado'
  | 'cegado'
  | 'provocar';

export interface Status {
  id: StatusId;
  turns: number;
  /** Potencia (daño por turno, cantidad de escudo, etc.). */
  power: number;
  stacks?: number;
}

// ===== Objetos =====

export interface Equipment {
  uid: string;
  kind: 'equipo';
  baseId: string;
  name: string;
  slot: Slot;
  rarity: Rarity;
  /** Nivel de mejora del herrero (+0…+10). */
  plus: number;
  atk: number;
  mag: number;
  def: number;
  bonus: Partial<Stats>;
  /** Bonos especiales: crit (%), evasion (%), vida (%), mana (%), robo (%), oro (%). */
  extras: Partial<Record<ExtraKey, number>>;
  cursed?: boolean;
  /** Etiqueta de afinidad o mecánica que aporta (cuenta para sinergias). */
  tag?: string;
  /** Efecto al golpear (clave de WEAPON_EFFECTS). Solo armas. */
  effect?: string;
  value: number;
}

export type ExtraKey = 'crit' | 'evasion' | 'vida' | 'mana' | 'robo' | 'oro' | 'exp';

export interface Consumable {
  uid: string;
  kind: 'consumible';
  id: string;
  qty: number;
}

export interface Material {
  uid: string;
  kind: 'material';
  id: string;
  qty: number;
}

export type Item = Equipment | Consumable | Material;

// ===== Personaje =====

export interface Player {
  name: string;
  portrait: number;
  level: number;
  exp: number;
  rank: Rank;
  stats: Stats;
  /** Modificadores temporales (lesión, castigo…). */
  tempMods: { stat: StatKey; amount: number; days: number; reason: string }[];
  hp: number;
  mp: number;
  classId: ClassId | null;
  /** Puntos ocultos hacia cada clase base (test + acciones). */
  inclination: Record<BaseClassId, number>;
  affinities: AffinityId[];
  primaryAffinity: AffinityId;
  mastery: Partial<Record<AffinityId, number>>;
  awakening: { affinity: AffinityId; faction: Faction; mega: boolean } | null;
  skills: string[];
  equipment: Partial<Record<EquipSlot, Equipment>>;
  bag: Item[];
  gold: number;
  consumableSlots: number;
  /** Sombras extraídas (clase oculta). */
  shadows: string[];
  /** Usos de cada ataque en esta run (maestría y evolución). */
  skillUses?: Record<string, number>;
  /** Enemigos derrotados con cada tipo de arma (dominio de armas). */
  weaponKills?: Record<string, number>;
}

export interface Companion {
  uid: string;
  name: string;
  /** Id de personaje de la serie (si es uno). */
  characterId?: string;
  classId: BaseClassId;
  rank: Rank;
  level: number;
  hp: number;
  maxHp: number;
  atk: number;
  loyalty: number;
  /** Días que se queda (personajes de la serie temporales). null = permanente. */
  daysLeft: number | null;
  wage: number;
}

// ===== Combate =====

export interface Combatant {
  uid: string;
  name: string;
  side: 'ally' | 'enemy';
  /** player | companion | summon | enemy */
  role: 'player' | 'companion' | 'summon' | 'enemy';
  refId: string;
  level: number;
  hp: number;
  maxHp: number;
  atk: number;
  mag: number;
  def: number;
  agi: number;
  crit: number;
  evasion: number;
  statuses: Status[];
  tags: string[];
  /** Intención para el siguiente turno (enemigos). */
  intent?: { skill: string; text: string };
  boss?: boolean;
  summonTurns?: number;
  portrait?: string;
  /** Ilustración SVG (arquetipo) para enemigos. */
  art?: string;
}

export interface CombatState {
  allies: Combatant[];
  enemies: Combatant[];
  turn: number;
  log: string[];
  cooldowns: Record<string, number>;
  lastTags: string[];
  canFlee: boolean;
  context: CombatContext;
  defending: boolean;
  /** Recompensa pendiente al ganar. */
  reward: { exp: number; gold: number; lootRolls: number; rank: Rank; boss: boolean };
  finished?: 'win' | 'lose' | 'fled';
  returnPhase: RunState['phase'];
  /** Enemigos derrotados en este combate (para extraer sombras). */
  fallen: string[];
  /** Modificadores de sinergias de inicio. */
  mods: Record<string, number>;
  /** Pasiva "alba" usada. */
  revived?: boolean;
}

export type CombatContext =
  | { type: 'dungeon'; boss: boolean }
  | { type: 'exam'; toRank: Rank }
  | { type: 'final' }
  | { type: 'tower'; floor: number }
  | { type: 'event'; eventId: string; winFlag?: string; nonLethal?: boolean }
  | { type: 'punishment' }
  | { type: 'betrayal'; companionUid: string };

// ===== Mazmorras =====

export type DungeonKind = 'normal' | 'rojo' | 'doble' | 'inestable' | 'elemental' | 'larga' | 'final';
export type RoomType = 'combate' | 'cofre' | 'evento' | 'trampa' | 'descanso' | 'secreta' | 'elite' | 'jefe';

export interface DungeonState {
  rank: Rank;
  kind: DungeonKind;
  element?: AffinityId;
  totalRooms: number;
  room: number;
  /** Opciones de la siguiente sala. */
  choices: RoomType[];
  closesAt?: number;
  /** Mazmorra oculta (portal doble) en curso. */
  hidden?: boolean;
  bossDefeated: boolean;
  gains: { exp: number; gold: number; items: number };
}

// ===== Escenas (cola de pantallas) =====

export type Scene =
  | { type: 'message'; title: string; lines: string[]; tone?: 'system' | 'good' | 'bad' | 'epic' }
  | { type: 'event'; eventId: string; vars?: Record<string, string | number> }
  | { type: 'levelup'; level: number; options: string[] }
  | { type: 'classChange'; options: string[]; fusion?: string }
  | { type: 'loot'; title: string; items: Item[] }
  | { type: 'awakening'; affinity: AffinityId; faction: Faction; mega: boolean }
  | { type: 'synergy'; id: string };

// ===== Día =====

export interface DayOption {
  id: string;
  /** train | home | portal | guild | exam | event | travel | final */
  action: string;
  label: string;
  desc: string;
  cost: number;
  payload?: Record<string, string | number>;
}

export interface DailyQuest {
  id: string;
  text: string;
  /** Día límite (incluido). */
  deadline: number;
  progress: number;
  goal: number;
  reward: string;
  done: boolean;
}

export interface RunState {
  id: string;
  seed: number;
  day: number;
  maxDays: number;
  player: Player;
  companions: Companion[];
  /** Alineación de la run: + despiadado, − protector. */
  alignment: number;
  /** Resonancia: sube con decisiones/eventos muy buenos (mega despertar). */
  resonance: number;
  flags: Record<string, number>;
  phase: 'day' | 'dungeon' | 'combat' | 'tower' | 'ended';
  dayOptions: DayOption[];
  usedToday: string[];
  quest: DailyQuest | null;
  dungeon: DungeonState | null;
  combat: CombatState | null;
  tower: { floor: number; choices: RoomType[]; rest: boolean } | null;
  queue: Scene[];
  counters: { kills: number; portals: number; bosses: number; questsDone: number; days0: number };
  synergiesFound: string[];
  charactersMet: string[];
  result?: 'win' | 'lose';
  legacyFloor: number;
  uidCounter: number;
  /** Escena de mercader/tienda generada para hoy. */
  shopStock?: Item[];
  merchantStock?: { id: string; item: Item; claimed: Rarity; fake: boolean; price: number; notice: number }[];
  /** El mercader ambulante está hoy (o en este santuario). */
  merchantHere?: boolean;
  smithToday?: { scam: boolean; bonus: number };
  guildRecruits?: Companion[];
  /** Pasivas temporales activas: id → días restantes. */
  buffs: Record<string, number>;
  /** Afinidades que ya hicieron su tirada de dominio. */
  masteryRolled: AffinityId[];
  /** Tirada de mega despertar ya fallada/hecha en este umbral. */
  megaChecks: number;
}

export interface RunSummary {
  date: string;
  name: string;
  classId: ClassId | null;
  affinity: AffinityId;
  awakening: string | null;
  rank: Rank;
  level: number;
  day: number;
  result: 'win' | 'lose';
  tower?: number;
  abandoned?: boolean;
}

export interface Meta {
  runsFinished: number;
  wins: number;
  winsByAffinity: Partial<Record<AffinityId, number>>;
  winStreak: number;
  alignment: number;
  codex: { synergies: string[]; enemies: string[]; characters: string[]; classes: string[] };
  towerUnlocked: boolean;
  towerRecord: number;
  /** Piso alcanzado en el último intento de Torre (legado para la siguiente run). */
  legacyFloor: number;
  history: RunSummary[];
  /** Títulos permanentes (p. ej. piso 100 de la Torre). */
  titles: string[];
  settings: { sound: boolean; haptics: boolean; textSpeed: number };
}
