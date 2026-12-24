// Generado por scripts/import-art.mjs: imágenes disponibles en public/assets/.
// Lo que no aparece aquí sigue usando el arte SVG o el emoji.

/** Enemigos por id de enemigo o de arquetipo (ver enemy-art.ts). */
export const ENEMY_IMAGES = new Set<string>(['arana', 'asaltante', 'caballero_maldito', 'cazador', 'demonio', 'eco', 'elfo_oscuro', 'esqueleto', 'estatua', 'examinador', 'gigante_hielo', 'goblin', 'golem_piedra', 'gran_portal', 'guardia', 'hormiga', 'jefe_arana', 'jefe_caballero', 'jefe_demonio', 'jefe_dragon', 'jefe_goblin', 'jefe_hielo', 'jefe_hormiga', 'jefe_naga', 'jefe_orco', 'lobo_colmillo', 'lobo_infernal', 'luchador', 'mago_oscuro', 'maton', 'naga', 'orco', 'rata_gigante', 'sectario', 'slime', 'wyvern', 'yeti']);

/** Objetos por baseId (equipo) o id (consumibles y materiales). */
export const ITEM_IMAGES = new Set<string>(['anillo', 'antidoto', 'arco', 'baculo', 'bomba_humo', 'brazalete', 'cetro', 'colgante', 'cota', 'cuero', 'daga', 'elixir', 'esencia_c', 'esencia_e', 'espada', 'eter', 'grimorio', 'hacha', 'lanza', 'llave', 'nucleo', 'pendiente', 'pergamino_fuego', 'piedra_despertar', 'piedra_retorno', 'placas', 'pocion_l', 'pocion_m', 'pocion_s', 'resurreccion', 'runa_afinidad', 'tonico', 'tunica']);

/** Invocaciones por id (ver data/summons). */
export const SUMMON_IMAGES = new Set<string>(['alma', 'elemental', 'enjambre', 'espectro', 'espiritu', 'esqueleto', 'golem', 'lobo', 'sombra_caballero', 'sombra_caballero_rojo', 'sombra_esqueleto', 'sombra_hormiga', 'sombra_orco']);

/** Retratos de cazador por posición del selector (hunter_01 → 0); null = sin ilustración. */
export const HUNTER_IMAGES: (string | null)[] = ['hunter_01', 'hunter_02', 'hunter_03', null, 'hunter_05', 'hunter_06', null, 'hunter_08', 'hunter_09', 'hunter_10', 'hunter_11', 'hunter_12', 'hunter_13'];

/** Retrato exclusivo del protagonista de la historia: no sale en la creación de la run normal. */
export const ADRI_PORTRAIT = 16;
HUNTER_IMAGES[ADRI_PORTRAIT] = 'adri';

export function artUrl(kind: 'enemigos' | 'objetos' | 'invocaciones' | 'cazadores', id: string): string {
  return `${import.meta.env.BASE_URL}assets/${kind}/${id}.webp`;
}
