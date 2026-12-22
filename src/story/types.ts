// Formato de los capítulos: un fichero por capítulo con sus escenas en orden.
import type { EnemySpec } from '../core/combat';
import type { StatusId, StoryState, Stats } from '../core/types';
import type { CastId } from './cast';

/** Quién habla: un personaje, «sis» (la consola que solo ve Adri) o nadie (narración). */
export interface Line {
  who?: CastId | 'sis';
  text: string;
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
  | (Base & { t: 'rest'; text: string; topics: { label: string; hint: string; to: string }[]; next: Next; nextLabel: string })
  | (Base & { t: 'end'; text: string[] });

export interface Chapter {
  id: string;
  n: number;
  title: string;
  desc: string;
  start: string;
  nodes: Record<string, StoryNode>;
}
