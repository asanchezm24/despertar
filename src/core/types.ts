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
  | 'provocar'
  | 'paralizado'
  | 'escarcha'
  | 'reflejo'
  | 'inmune';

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
  /** Objeto único (de evento especial): id de UNIQUES. */
  unique?: string;
  /** Técnica propia del arma (forja): se puede usar mientras esté equipada. */
  skill?: string;
  /** Nivel de la gema del efecto del arma (2 = pulida). */
  effectLv?: number;
  /** Armadura/accesorio encantado: protege de ese estado (clave de GEMS). */
  ward?: string;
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
  /** Aspecto del sprite de píxeles (creación del personaje). */
  look?: import('../data/pixel').HunterLook;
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
  /** Experiencia de cada sombra (rangos: soldado → mariscal). */
  shadowXp?: Record<string, number>;
  /** Usos de cada ataque en esta run (maestría y evolución). */
  skillUses?: Record<string, number>;
  /** Enemigos derrotados con cada tipo de arma (dominio de armas). */
  weaponKills?: Record<string, number>;
  /** Rama elegida en la mejora de nivel 2 de cada ataque (0 = A, 1 = B). */
  branches?: Record<string, number>;
  /** Polvo estelar consumido (poder a cambio de corrupción). */
  stardust?: number;
  /** Bendición de la clase oculta tras sacrificar el despertar. */
  sacrifice?: string;
  /** Bendiciones de personajes (ids de BLESSINGS). */
  blessings?: string[];
  /** Rasgos de estrés (Darkest Dungeon). */
  traits?: string[];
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
  /** Días de baja por herida grave (no combate). */
  injured?: number;
  /** Veces que ha caído en el portal actual (a la segunda puede morir). */
  downs?: number;
  /** Postura en combate. */
  stance?: Stance;
}

export type Stance = 'equilibrado' | 'agresivo' | 'defensivo' | 'apoyo';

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
  /** Sprite propio (modo historia), en lugar del que toca por su id. */
  sprite?: string;
  /** Afinidad elemental (enemigos). */
  element?: AffinityId;
  /** Guardia: se baja golpeando su debilidad; a 0 queda roto. */
  guard?: number;
  guardMax?: number;
  /** Turnos que le quedan roto (aturdido y vulnerable). */
  broken?: number;
  /** Velocidad (orden de turnos). */
  speed?: number;
  /** Afijos de élite. */
  affixes?: string[];
  /** Mecánicas de jefe (id de BOSS_KITS). */
  kit?: string;
  /** Ataque cargado: se suelta cuando turns llega a 0. */
  charge?: { skill: string; turns: number; text: string };
  /** Cazador enemigo con clase y afinidad. */
  hunter?: { cls: BaseClassId; aff: AffinityId };
  /** Esbirro invocado durante el combate. */
  minion?: boolean;
  /** Escolta que sostiene el escudo de un jefe (uid del jefe). */
  warden?: string;
  /** Aguante: % máximo de su vida que puede perder por turno (jefes y élites). */
  tough?: number;
  /** Fase del jefe (1–3). */
  phase?: number;
  /** Jefe de historia (rival, súbditos, Itarim). */
  story?: boolean;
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
  /** Impulso acumulado (0–3) y si el siguiente ataque va impulsado. */
  impulse?: number;
  /** Disparadores de jefe ya usados (umbral de vida, etc.). */
  kitUsed?: string[];
  /** Pociones usadas en este combate (límite). */
  potions?: number;
  /** Daño recibido por cada enemigo en el turno actual (aguante). */
  turnDmg?: Record<string, number>;
  /** Daño por habilidad (desglose al final). */
  dmgBy?: Record<string, number>;
  /** Mayor golpe del combate. */
  bestHit?: { skill: string; dmg: number; tags: string[] };
  /** Presión de maná: rangos de diferencia con el portal. */
  pressure?: number;
}

export type CombatContext =
  | { type: 'dungeon'; boss: boolean }
  | { type: 'exam'; toRank: Rank }
  | { type: 'final' }
  | { type: 'tower'; floor: number }
  | { type: 'event'; eventId: string; winFlag?: string; nonLethal?: boolean }
  | { type: 'punishment' }
  | { type: 'betrayal'; companionUid: string }
  | { type: 'story' };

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
  /** Temática (id de THEMES): decide enemigos, jefe y afinidad. */
  theme?: string;
  /** Las dos tandas de salas siguientes (mapa visible). */
  ahead?: RoomType[][];
  /** Salas añadidas cuando el portal se alarga. */
  extended?: number;
  /** Portal de un viaje (destino). */
  local?: string;
}

// ===== Escenas (cola de pantallas) =====

export type Scene =
  | { type: 'message'; title: string; lines: string[]; tone?: 'system' | 'good' | 'bad' | 'epic' }
  | { type: 'event'; eventId: string; vars?: Record<string, string | number> }
  | { type: 'levelup'; level: number; options: string[]; title?: string; grant?: boolean }
  | { type: 'branch'; skill: string }
  | { type: 'fusion'; recipe: string }
  | { type: 'classChange'; options: string[]; fusion?: string; recommended?: string[]; advice?: string }
  | { type: 'loot'; title: string; items: Item[] }
  | { type: 'awakening'; affinity: AffinityId; faction: Faction; mega: boolean }
  | { type: 'synergy'; id: string }
  | { type: 'extract'; def: string; name: string; shadow: string; tries: number; chance: number; last?: 'ok' | 'fail' };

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
  phase: 'day' | 'dungeon' | 'combat' | 'tower' | 'ended' | 'story';
  /** Modo historia: solo en las partidas de historia (guardado aparte de la run). */
  story?: StoryState;
  dayOptions: DayOption[];
  usedToday: string[];
  quest: DailyQuest | null;
  dungeon: DungeonState | null;
  combat: CombatState | null;
  tower: { floor: number; choices: RoomType[]; rest: boolean; cond?: string } | null;
  queue: Scene[];
  counters: { kills: number; portals: number; bosses: number; questsDone: number; days0: number };
  synergiesFound: string[];
  charactersMet: string[];
  result?: 'win' | 'lose';
  legacyFloor: number;
  uidCounter: number;
  /** Escena de mercader/tienda generada para hoy. */
  shopStock?: Item[];
  /** Oferta del día de la tienda (cambia cada día; la suerte —PER— mejora lo que sale). */
  dailyOffer?: { day: number; item: Item; price: number; sold?: boolean; tag: string };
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
  /** Grado de Amenaza elegido (0 = normal). */
  threat?: number;
  /** Desafío diario (fecha AAAA-MM-DD). */
  daily?: string;
  /** Días seguidos sin descansar en casa. */
  fatigue?: number;
  /** Viaje en curso. */
  travel?: { dest: string; daysLeft: number; total: number } | null;
  /** Encargos del gremio con plazo. */
  contracts?: Contract[];
  /** Reputación con el gremio. */
  guildRep?: number;
  /** Cacería de la facción rival. */
  hunt?: Hunt | null;
  /** El otro cazador (rival que te recuerda). */
  nemesis?: Nemesis | null;
  /** Objetos únicos ya obtenidos en esta run. */
  uniques?: string[];
  /** Compañeros que solo vienen a este portal. */
  portalAllies?: string[];
  /** Logros conseguidos en esta run. */
  achNew?: string[];
  /** Relación con los personajes (0–100). */
  bonds?: Record<string, number>;
  /** Estrés del cazador (0–100). */
  stress?: number;
  /** Pacto de castigo (modificadores elegidos). */
  pact?: string[];
  /** Desafío semanal (id de regla + semana). */
  weekly?: { week: string; rule: string };
  /** Cronología de la run y estadísticas para el final. */
  timeline?: { day: number; text: string }[];
  stats?: { dmgBy: Record<string, number>; worst?: { name: string; dmg: number }; startedAt: number };
}

// ===== Modo historia =====

export interface StoryState {
  chapter: string;
  /** Escena actual y línea de diálogo dentro de ella. */
  node: string;
  line: number;
  /** «historia» = combates más suaves. */
  diff: 'normal' | 'historia';
  /** Sincronización con el Sistema (%). Sube al actuar en frío, baja al proteger a los tuyos. */
  sync: number;
  trust: Record<string, number>;
  flags: Record<string, number>;
  /** Puntos de atributo sin repartir. */
  points: number;
  /** Fondo de la escena. */
  bg?: string;
  /** Temas de un descanso ya hablados. */
  seen: string[];
  /** Derrotas en el combate actual y en el capítulo. */
  tries: number;
  losses: number;
  /** El jugador antes del combate en curso: se restaura si pierde. */
  check?: Player;
  /** Debilidades descubiertas (no salen de la historia). */
  weak: Record<string, AffinityId[]>;
  done?: boolean;
}

/** Cómo acabó un capítulo: punto de partida del siguiente. */
export interface StoryEnd {
  player: Player;
  story: StoryState;
}

/** Hueco de guardado del modo historia. */
export interface StorySave {
  run: RunState | null;
  ends: Record<string, StoryEnd>;
}

export interface Contract {
  id: string;
  kind: string;
  text: string;
  goal: number;
  progress: number;
  deadline: number;
  /** Parámetro del objetivo (rango, temática…). */
  param?: string;
  reward: { gold: number; rep: number; item?: Rarity };
}

export interface Hunt {
  /** Facción que te caza. */
  by: Faction;
  /** 0 hordas · 1 súbditos · 2 rival · 3 resuelta. */
  stage: number;
  /** Encuentros superados en la fase actual. */
  wins: number;
  /** Señor al que sirven (lore). */
  lord: string;
  rivalName: string;
  rivalAff: AffinityId;
  /** Día del último encuentro. */
  last: number;
  /** Último paso («fase-victorias») que se adelantó para llegar a tiempo al rival. */
  forced?: string;
}

export interface Nemesis {
  name: string;
  cls: BaseClassId;
  aff: AffinityId;
  rank: Rank;
  /** Confianza contigo (−100…100). */
  trust: number;
  /** Encuentros vividos. */
  met: number;
  /** Se ha revelado como Monarca/Fragmento rival. */
  revealed: boolean;
  defeated: boolean;
  /** Último día en que apareció. */
  last: number;
}

export interface Echo {
  name: string;
  classId: ClassId | null;
  affinity: AffinityId;
  level: number;
  rank: Rank;
  result: 'win' | 'lose';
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
  /** De las terminadas, cuántas se abandonaron (no cuentan para la Torre). */
  abandons?: number;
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
  settings: { sound: boolean; haptics: boolean; textSpeed: number; pixelArt?: boolean };
  /** Grado de Amenaza máximo desbloqueado. */
  threatMax: number;
  /** Fusiones de ataques descubiertas (recetas). */
  recipes: string[];
  /** Debilidades descubiertas por enemigo. */
  weak: Record<string, AffinityId[]>;
  /** Personajes de runs anteriores (ecos). */
  echoes: Echo[];
  /** Mejor resultado del desafío diario. */
  daily: { date: string; result: 'win' | 'lose'; day: number; level: number } | null;
  /** Mejor resultado del desafío semanal. */
  weekly?: { week: string; result: 'win' | 'lose'; day: number; level: number } | null;
  /** Logros conseguidos (ids de ACHIEVEMENTS). */
  achievements?: string[];
  /** Tutorial: ya visto o saltado, o pedido otra vez en Ajustes. */
  tutorial?: 'done' | 'again';
}
