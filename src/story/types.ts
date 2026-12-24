// Formato de los capítulos: un fichero por capítulo con sus escenas en orden.
import type { EnemySpec } from '../core/combat';
import type { Rank, Rarity, StatusId, StoryState, Stats } from '../core/types';
import type { CastId } from './cast';

/** Quién habla: un personaje, «sis» (la consola que solo ve Adri) o nadie (narración). */
export interface Line {
  who?: CastId | 'sis';
  /** Admite {yo} (nombre del protagonista), {formal} (Adri → Adrián) y {sync} (sincronización actual). */
  text: string;
  /** Expresión del retrato: 0 normal, 1 sonrisa o burla, 2 tensión o enfado. */
  m?: 0 | 1 | 2;
  if?: (s: StoryState) => boolean;
}

/** Consecuencias de entrar en una escena o de una decisión. */
export interface Fx {
  sync?: number;
  trust?: Partial<Record<CastId, number>>;
  flag?: string;
  /** Sube a este nivel (5 puntos de atributo por nivel). */
  level?: number;
  /** Fija los atributos (el despertar). */
  stats?: Stats;
  learn?: string[];
  /** Deja la vida y el maná, como mínimo, en esta fracción. */
  heal?: number;
  items?: [id: string, qty: number][];
  /** Pierde el arma equipada. */
  breakWeapon?: boolean;
  /** Recibe y se equipa un objeto con nombre propio. */
  equip?: { base: string; name: string; level: number; rarity: Rarity; bonus?: Partial<Stats>; effect?: string; tag?: string };
  /** Puntos de atributo extra. */
  points?: number;
}

export interface Choice {
  label: string;
  hint?: string;
  fx?: Fx;
  to: string;
}

type Next = string | ((s: StoryState) => string);

interface Base { bg?: string; enter?: Fx }

export type StoryNode =
  | (Base & { t: 'talk'; lines: Line[]; next?: Next; choices?: Choice[] })
  | (Base & {
    t: 'fight'; title: string; tip: string;
    allies: (s: StoryState) => CastId[];
    enemies: (s: StoryState) => EnemySpec[];
    /** Estado con el que empiezan los enemigos. */
    status?: StatusId;
    /** Escudo inicial del grupo (fracción de vida). */
    shield?: (s: StoryState) => number;
    /** Probabilidad de que Adri dude y pierda el turno. */
    hesitate?: number;
    /** El guion corta el combate al pasar este turno (o con Adri muy herido). */
    cut?: number;
    next: Next;
  })
  | (Base & { t: 'stats'; text: string; next: Next })
  | (Base & { t: 'rest'; text: string; party?: CastId[]; topics: { label: string; hint: string; to: string }[]; next: Next; nextLabel: string })
  | (Base & { t: 'end'; text: string[] });

export interface Chapter {
  id: string;
  n: number;
  title: string;
  desc: string;
  start: string;
  /** Capítulo anterior: se parte de cómo acabó. Si no se ha jugado, vale `preset`. */
  after?: string;
  /** Punto de partida cuando no hay final del capítulo anterior. */
  preset?: Fx & { flags?: string[] };
  /** Nivel y rango de los compañeros en este capítulo (si cambian respecto al reparto). */
  crew?: Partial<Record<CastId, { rank?: Rank; level?: number; role?: string }>>;
  nodes: Record<string, StoryNode>;
  /** Resumen de las decisiones en la pantalla final. */
  recap: (s: StoryState) => string[];
}
