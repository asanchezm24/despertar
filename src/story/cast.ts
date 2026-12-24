// Reparto del modo historia: nombre, color de su diálogo, aspecto y datos de combate.
import type { HunterLook } from '../data/pixel';
import type { BaseClassId, Rank, Stance } from '../core/types';

export interface CastDef {
  name: string;
  /** Se muestra bajo el nombre la primera vez y en los descansos. */
  role: string;
  color: string;
  look: HunterLook;
  /** Sprite de combate propio (public/assets/sprites/combate). */
  sprite?: string;
  fighter?: { cls: BaseClassId; rank: Rank; level: number; stance?: Stance };
}

const look = (skin: string, hair: string, hairColor: string, eyes: string, outfit: string, outfitColor: string, pants = '#1c1c22'): HunterLook =>
  ({ skin, hair, hairColor, eyes, outfit, outfitColor, pants });

/** Adri es el nombre y el aspecto por defecto: el jugador puede cambiarlos. */
export const CAST = {
  adri: { name: 'Adri', role: 'Asesino · Rango E', color: '#b98aff', look: look('#e9b48a', 'revuelto', '#3b2a20', '#8a5a2a', 'sudadera', '#3a2f5c', '#1f2a44') },
  pol: { name: 'Pol', role: 'Luchador · Rango D', color: '#ff9a5a', sprite: 'h_pol', look: look('#e9b48a', 'puntas', '#1a1a24', '#8a5a2a', 'chaqueta', '#8a3a2a'), fighter: { cls: 'guerrero', rank: 'D', level: 4, stance: 'agresivo' } },
  marc: { name: 'Marc', role: 'Tanque · Rango C · líder de la incursión', color: '#9fb8d0', sprite: 'h_marc', look: look('#e9b48a', 'rapado', '#3b2a20', '#1a1a24', 'armadura', '#7a8494', '#3a3a44'), fighter: { cls: 'guerrero', rank: 'C', level: 6, stance: 'defensivo' } },
  nuria: { name: 'Nuria', role: 'Sanadora · Rango D', color: '#7dffb0', sprite: 'h_nuria', look: look('#f6d3b3', 'coleta', '#7a4a2a', '#2a8a5a', 'chaqueta', '#3a8a6a'), fighter: { cls: 'sanador', rank: 'D', level: 4, stance: 'apoyo' } },
  clara: { name: 'Clara', role: 'Arquera · Rango D', color: '#ffd98a', sprite: 'h_clara', look: look('#f6d3b3', 'flequillo', '#d8a55a', '#3b6cd6', 'chaqueta', '#4a5a3a'), fighter: { cls: 'tirador', rank: 'D', level: 4 } },
  laurent: { name: 'Laurent', role: 'Espadachín · Croix d’Argent', color: '#d8e4f4', sprite: 'h_laurent', look: look('#f6d3b3', 'flequillo', '#d8cfae', '#5a5a66', 'gabardina', '#2a2a32', '#1c1c22'), fighter: { cls: 'guerrero', rank: 'B', level: 12, stance: 'agresivo' } },
  elena: { name: 'Elena Morales', role: 'Inspectora · División de Vigilancia', color: '#ffcf5c', look: look('#e9b48a', 'coleta', '#1a1a24', '#8a5a2a', 'gabardina', '#4a4030') },
  jaume: { name: 'Jaume', role: 'Herrero jubilado · Sants', color: '#e0a878', look: look('#e9b48a', 'rapado', '#5a5a66', '#5a5a66', 'chaqueta', '#5a4030') },
  sonia: { name: 'Sonia', role: 'Maga · Rango C', color: '#ff7a7a', sprite: 'h_sonia', look: look('#f6d3b3', 'puntas', '#7a1a20', '#8a5a2a', 'gabardina', '#3a3a44'), fighter: { cls: 'mago', rank: 'C', level: 8 } },
  david: { name: 'David', role: 'Sanador · Rango C', color: '#8ad8c8', look: look('#e9b48a', 'flequillo', '#1a1a24', '#8a5a2a', 'chaqueta', '#e8e4dc'), fighter: { cls: 'sanador', rank: 'C', level: 8, stance: 'apoyo' } },
  flaco: { name: 'Hombre delgado', role: 'Croix d’Argent', color: '#a8b0c8', look: look('#f6d3b3', 'flequillo', '#1a1a24', '#5a5a66', 'gabardina', '#1c1c22') },
  armario: { name: 'Grandullón', role: 'Croix d’Argent', color: '#b0a090', look: look('#e9b48a', 'rapado', '#3b2a20', '#1a1a24', 'gabardina', '#2a2a32') },
  silvia: { name: 'Mamá', role: 'Silvia', color: '#ffb0c8', look: look('#e9b48a', 'coleta', '#7a4a2a', '#8a5a2a', 'chaqueta', '#8a4a5a') },
  francisco: { name: 'Papá', role: 'Francisco', color: '#c8c0a0', look: look('#e9b48a', 'rapado', '#5a5a66', '#8a5a2a', 'chaqueta', '#4a5a6a') },
  carla: { name: 'Carla', role: 'Tu hermana', color: '#ff9ae0', look: look('#e9b48a', 'largo', '#3b2a20', '#8a5a2a', 'sudadera', '#c84a8a') },
} satisfies Record<string, CastDef>;

export type CastId = keyof typeof CAST;

export const cast = (id: CastId): CastDef => CAST[id];

/** Aspecto fijo por nombre (escenario de combate). */
/** Sprite propio por nombre (compañeros en combate). */
export const CAST_SPRITES: Record<string, string> = Object.fromEntries(Object.values(CAST).flatMap((c) => ('sprite' in c ? [[c.name, c.sprite]] : [])));
export const CAST_LOOKS: Record<string, HunterLook> = Object.fromEntries(Object.values(CAST).map((c) => [c.name, c.look]));
