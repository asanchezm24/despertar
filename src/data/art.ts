// Generado por scripts/import-art.mjs: imágenes disponibles en public/assets/.
// Lo que no aparece aquí sigue usando el arte SVG o el emoji.

/** Enemigos por id de enemigo o de arquetipo (ver enemy-art.ts). */
export const ENEMY_IMAGES = new Set<string>(['arana', 'asaltante', 'caballero_maldito', 'cazador', 'demonio', 'eco', 'elfo_oscuro', 'esqueleto', 'estatua', 'examinador', 'gigante_hielo', 'goblin', 'golem_piedra', 'gran_portal', 'guardia', 'hormiga', 'jefe_arana', 'jefe_caballero', 'jefe_demonio', 'jefe_dragon', 'jefe_goblin', 'jefe_hielo', 'jefe_hormiga', 'jefe_naga', 'jefe_orco', 'lobo_colmillo', 'lobo_infernal', 'luchador', 'mago_oscuro', 'maton', 'naga', 'orco', 'rata_gigante', 'sectario', 'slime', 'wyvern', 'yeti']);

/** Objetos por baseId (equipo) o id (consumibles y materiales). */
export const ITEM_IMAGES = new Set<string>(['anillo', 'antidoto', 'arco', 'baculo', 'bomba_humo', 'brazalete', 'cetro', 'colgante', 'cota', 'cuero', 'daga', 'elixir', 'espada', 'eter', 'grimorio', 'hacha', 'lanza', 'llave', 'nucleo', 'pendiente', 'pergamino_fuego', 'piedra_retorno', 'placas', 'pocion_l', 'pocion_m', 'pocion_s', 'resurreccion', 'tonico', 'tunica']);

/** Invocaciones por id (ver data/summons). */
export const SUMMON_IMAGES = new Set<string>(['lobo']);

/** Retratos de cazador, en el orden del selector de creación. */
export const HUNTER_IMAGES: string[] = ['hunter_01', 'hunter_02'];

export function artUrl(kind: 'enemigos' | 'objetos' | 'invocaciones' | 'cazadores', id: string): string {
  return `${import.meta.env.BASE_URL}assets/${kind}/${id}.webp`;
}
