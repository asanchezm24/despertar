// Generado por scripts/import-art.mjs: imágenes disponibles en public/assets/.
// Lo que no aparece aquí sigue usando el arte SVG o el emoji.

/** Enemigos por id de enemigo o de arquetipo (ver enemy-art.ts). */
export const ENEMY_IMAGES = new Set<string>(['arana', 'goblin', 'gran_portal']);

/** Objetos por baseId (equipo) o id (consumibles y materiales). */
export const ITEM_IMAGES = new Set<string>(['espada', 'eter', 'pocion_s']);

/** Retratos de cazador, en el orden del selector de creación. */
export const HUNTER_IMAGES: string[] = ['hunter_01', 'hunter_02'];

export function artUrl(kind: 'enemigos' | 'objetos' | 'cazadores', id: string): string {
  return `${import.meta.env.BASE_URL}assets/${kind}/${id}.webp`;
}
