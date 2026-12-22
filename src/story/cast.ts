// Reparto del modo historia: nombre, color de su diálogo, aspecto y datos de combate.
import type { HunterLook } from '../data/pixel';
import type { BaseClassId, Rank, Stance } from '../core/types';

export interface CastDef {
  name: string;
  /** Se muestra bajo el nombre la primera vez y en los descansos. */
  role: string;
  color: string;
  look: HunterLook;
  fighter?: { cls: BaseClassId; rank: Rank; level: number; stance?: Stance };
}

const look = (skin: string, hair: string, hairColor: string, eyes: string, outfit: string, outfitColor: string, pants = '#1c1c22'): HunterLook =>
  ({ skin, hair, hairColor, eyes, outfit, outfitColor, pants });

/** El aspecto de Adri es provisional: la Biblia no lo describe. */
export const CAST = {
  adri: { name: 'Adri', role: 'Asesino · Rango E', color: '#b98aff', look: look('#e9b48a', 'revuelto', '#3b2a20', '#8a5a2a', 'sudadera', '#3a2f5c', '#1f2a44') },
  pol: { name: 'Pol', role: 'Luchador · Rango D', color: '#ff9a5a', look: look('#e9b48a', 'puntas', '#1a1a24', '#8a5a2a', 'chaqueta', '#8a3a2a'), fighter: { cls: 'guerrero', rank: 'D', level: 4, stance: 'agresivo' } },
  marc: { name: 'Marc', role: 'Tanque · Rango C · líder de la incursión', color: '#9fb8d0', look: look('#e9b48a', 'rapado', '#3b2a20', '#1a1a24', 'armadura', '#7a8494', '#3a3a44'), fighter: { cls: 'guerrero', rank: 'C', level: 6, stance: 'defensivo' } },
  nuria: { name: 'Nuria', role: 'Sanadora · Rango D', color: '#7dffb0', look: look('#f6d3b3', 'coleta', '#7a4a2a', '#2a8a5a', 'chaqueta', '#3a8a6a'), fighter: { cls: 'sanador', rank: 'D', level: 4, stance: 'apoyo' } },
  clara: { name: 'Clara', role: 'Arquera · Rango D', color: '#ffd98a', look: look('#f6d3b3', 'flequillo', '#d8a55a', '#3b6cd6', 'chaqueta', '#4a5a3a'), fighter: { cls: 'tirador', rank: 'D', level: 4 } },
  laurent: { name: 'Laurent', role: 'Espadachín · Croix d’Argent', color: '#d8e4f4', look: look('#f6d3b3', 'flequillo', '#e8e4dc', '#5a5a66', 'gabardina', '#d8d2c4', '#5a5a66') },
  elena: { name: 'Elena Morales', role: 'Inspectora · División de Vigilancia', color: '#ffcf5c', look: look('#e9b48a', 'coleta', '#1a1a24', '#8a5a2a', 'gabardina', '#4a4030') },
} satisfies Record<string, CastDef>;

export type CastId = keyof typeof CAST;

export const cast = (id: CastId): CastDef => CAST[id];

/** Aspecto fijo por nombre (escenario de combate). */
export const CAST_LOOKS: Record<string, HunterLook> = Object.fromEntries(Object.values(CAST).map((c) => [c.name, c.look]));
