// Sprites de píxeles de los enemigos, por familias: una cuadrícula base por familia
// y una paleta por enemigo. Los humanos usan el cuerpo del cazador con otro aspecto.

import { ANGEL, BIRD, BRUTE, CHEST, EYE, GHOST, GOBLIN, GOLEM, NAGA, ROBE, SKELETON, SLIME, SPIDER } from './pixel-enemy-grids';
import { DEMON, DEMON_PAL, SHADOW_ANT, SHADOW_DRAGON, SHADOW_KNIGHT, SHADOW_TANK, SHADOW_WOLF, hunterGrid, hunterPalette, type HunterLook } from './pixel';

type Pal = Record<string, string>;
export interface EnemySprite { grid: string[]; pal: Pal }

const K = '#140e14';
const p = (o: Pal): Pal => ({ k: K, w: '#ffffff', ...o });

const human = (look: Partial<HunterLook>): EnemySprite => {
  const l: HunterLook = { skin: '#e9b48a', hair: 'revuelto', hairColor: '#2a2a2a', eyes: '#1a1a24', outfit: 'chaqueta', outfitColor: '#5a5a66', pants: '#2a2a30', ...look };
  return { grid: hunterGrid(l), pal: hunterPalette(l) };
};

const F = {
  goblin: (d: string, D: string, c: string, e = '#ffde3a') => ({ grid: GOBLIN, pal: p({ d, D, c, b: '#3a2a1a', e, a: '#b8c0c8' }) }),
  brute: (d: string, D: string, b = '#3a2a1a', e = '#ff3a3a') => ({ grid: BRUTE, pal: p({ d, D, b, s: D, e }) }),
  tank: (d: string, D: string, v: string, V: string, e: string) => ({ grid: SHADOW_TANK, pal: p({ d, D, v, V, e, k: '#1a2030' }) }),
  beast: (d: string, D: string, v: string, V: string, e = '#ffde3a') => ({ grid: SHADOW_WOLF, pal: p({ d, D, v, V, e, r: '#1a1a1a' }) }),
  spider: (d: string, D: string, e: string, m = '#d8d0c0') => ({ grid: SPIDER, pal: p({ d, D, e, m }) }),
  knight: (d: string, D: string, v: string, V: string, e: string, c: string, r: string) => ({ grid: SHADOW_KNIGHT, pal: p({ d, D, v, V, e, c, r }) }),
  ant: (d: string, D: string, v: string, V: string, e = '#ffde3a') => ({ grid: SHADOW_ANT, pal: p({ d, D, v, V, e, r: v }) }),
  naga: (d: string, D: string, c: string, S: string) => ({ grid: NAGA, pal: p({ d, D, c, S, e: '#ffde3a' }) }),
  golem: (d: string, D: string, c: string) => ({ grid: GOLEM, pal: p({ d, D, c }) }),
  robe: (d: string, D: string, c: string, e: string) => ({ grid: ROBE, pal: p({ d, D, c, e, V: '#ffffff', a: '#6a4a2a' }) }),
  ghost: (d: string, D: string, e: string, k = '#2a3a4a') => ({ grid: GHOST, pal: p({ d, D, e, k }) }),
  bird: (d: string, D: string, c: string, e = '#1a1a1a') => ({ grid: BIRD, pal: p({ d, D, c, e }) }),
  dragon: (d: string, D: string, v: string, V: string) => ({ grid: SHADOW_DRAGON, pal: p({ d, D, v, V, e: '#ffde3a', r: v, c: d }) }),
  angel: (d: string, D: string, w: string, c: string, S: string, e: string) => ({ grid: ANGEL, pal: p({ d, D, w, c, S, e }) }),
  demon: (d: string, D: string, v: string, c = DEMON_PAL.c) => ({ grid: DEMON, pal: { ...DEMON_PAL, d, D, v, c } }),
};

export const ENEMY_SPRITES: Record<string, EnemySprite> = {
  goblin: F.goblin('#5a9a3a', '#8ac85a', '#6a4a2a'),
  jefe_goblin: F.goblin('#4a8a2a', '#7ab84a', '#6a3a9a', '#ff5a3a'),
  orco: F.brute('#4a7a3a', '#6aa04a'),
  chaman_orco: F.robe('#4a5a2a', '#6a7a3a', '#c8a03a', '#ffde3a'),
  jefe_orco: F.brute('#3a5a2a', '#5a8a3a', '#7a2020'),
  jefe_chaman: F.robe('#3a3a6a', '#5a5a9a', '#ffcf3a', '#5ad0ff'),
  grotesco: F.golem('#5a5a64', '#8a8a94', '#ff6a3a'),
  yeti: F.tank('#d8e4f0', '#ffffff', '#8ac8ff', '#e0f4ff', '#2a4aff'),
  gigante_hielo: F.tank('#6a9ac8', '#a8d0f0', '#d8f4ff', '#ffffff', '#ffffff'),
  golem_piedra: F.golem('#7a6a5a', '#9a8a7a', '#5ad0ff'),
  jefe_estatua: F.golem('#8a8a8a', '#b8b8b8', '#ffd84a'),
  lobo_colmillo: F.beast('#6a7080', '#9aa0b0', '#c8ccd8', '#e8ecf4'),
  lobo_infernal: F.beast('#3a1a18', '#6a2a20', '#ff6a2a', '#ffc04a'),
  rata_gigante: F.beast('#6a5a4a', '#8a7a6a', '#a8907a', '#c8b09a', '#ff3a3a'),
  bestia_colmillo: F.beast('#5a3a2a', '#7a5a3a', '#c08a4a', '#e0b06a'),
  jefe_lobo: F.beast('#b8c0d0', '#e8ecf4', '#ffffff', '#ffffff', '#5ad0ff'),
  salamandra: F.beast('#c8402a', '#e86a3a', '#ffb03a', '#ffe06a'),
  jefe_salamandra: F.beast('#8a1a10', '#c83a20', '#ff8a2a', '#ffd06a'),
  arana: F.spider('#3a2a3a', '#5a4a5a', '#ff3a3a'),
  jefe_arana: F.spider('#2a1a2a', '#6a2a5a', '#ff4ad0'),
  esqueleto: { grid: SKELETON, pal: p({ d: '#e8e0c8', D: '#b8ae94', a: '#9aa0b0', k: '#2a2420' }) },
  caballero_maldito: F.knight('#3a3a4a', '#6a6a7a', '#7aff9a', '#c8ffd8', '#7aff9a', '#2a2a34', '#9aa0b0'),
  jefe_caballero: F.knight('#5a1a1e', '#8a2a30', '#ff6a5a', '#ffb0a0', '#ffde3a', '#b0283a', '#e04050'),
  soldado_luz: F.knight('#c8b880', '#fff0b8', '#ffe14a', '#fff8d0', '#ffffff', '#e8e0c8', '#ffe14a'),
  slime: { grid: SLIME, pal: p({ d: '#7ad04a', D: '#b8ff8a', e: '#1a1a1a', k: '#1a3a10' }) },
  hormiga: F.ant('#6a2a1a', '#9a4a2a', '#c86a3a', '#f0a060'),
  hormiga_alada: F.ant('#5a2a1a', '#8a4a2a', '#8ac8ff', '#d8f0ff'),
  insecto_plaga: F.ant('#3a4a1a', '#5a6a2a', '#a8d03a', '#e0ff8a', '#ff3a3a'),
  jefe_hormiga: F.ant('#4a1a2a', '#7a2a3a', '#ff4a6a', '#ffb0c0'),
  jefe_reina_plaga: F.ant('#2a3a1a', '#4a5a2a', '#d0ff4a', '#f0ffb0', '#ff3a3a'),
  naga: F.naga('#2a8a7a', '#4ac0a8', '#1a4a6a', '#8ad0c0'),
  jefe_naga: F.naga('#3a5aa0', '#6a8ad0', '#6a1a8a', '#a8c0e8'),
  ninfa_agua: F.naga('#3a8ad0', '#7ab8f0', '#e8f4ff', '#b8e8ff'),
  mago_oscuro: F.robe('#2a1a3a', '#4a2a5a', '#9b4dff', '#ff4ad0'),
  sectario: F.robe('#3a1a1a', '#5a2a2a', '#c0303a', '#ff3a3a'),
  espectro_cripta: F.ghost('#b8d0e0', '#e8f4ff', '#2a3a6a'),
  espectro_demoniaco: F.ghost('#a03a3a', '#ff6a5a', '#ffde3a', '#3a1010'),
  jefe_espectral: F.ghost('#6a4aa0', '#b08aff', '#ffffff', '#1a1030'),
  demonio: F.demon('#4a1a1e', '#7a2a30', '#ff7a3a'),
  jefe_demonio: F.demon('#2a0a10', '#5a1a20', '#ff4a2a', '#ffcf3a'),
  wyvern: F.dragon('#4a6a3a', '#7a9a5a', '#c8d870', '#f0f8b0'),
  jefe_dragon: F.dragon('#6a1a10', '#a03020', '#ff8a2a', '#ffd06a'),
  grifo: F.bird('#c8a060', '#f0d090', '#ffcf3a'),
  ave_trueno: F.bird('#3a4a8a', '#6a8ad0', '#ffe14a', '#ffffff'),
  jefe_trueno: F.bird('#2a2a6a', '#5a5ab0', '#ffe14a', '#ffffff'),
  jefe_heraldo: F.angel('#d8c070', '#fff0b8', '#ffffff', '#ffe14a', '#f6d3b3', '#5ad0ff'),
  heraldo_itarim: F.angel('#2a3a6a', '#6a7ad0', '#a8b8ff', '#c8a8ff', '#9aa8d8', '#ffffff'),
  engendro_estelar: { grid: EYE, pal: p({ d: '#3a2a6a', D: '#6a4ab0', w: '#e8e0ff', e: '#ff4ad0', k: '#120a20' }) },
  elfo_oscuro: human({ skin: '#8a7aa8', hair: 'largo', hairColor: '#e8e4dc', eyes: '#e0405a', outfit: 'gabardina', outfitColor: '#2a1a3a', pants: '#1c1c22' }),
  elfo_hielo: human({ skin: '#e0ecf4', hair: 'largo', hairColor: '#b8e0ff', eyes: '#3b6cd6', outfit: 'armadura', outfitColor: '#8ab8e0', pants: '#5a5a66' }),
  maton: human({ hair: 'rapado', outfit: 'chaqueta', outfitColor: '#4a3a2a', pants: '#1f2a44' }),
  asaltante: human({ hair: 'flequillo', outfit: 'sudadera', outfitColor: '#3a3a44', pants: '#1c1c22', eyes: '#e0405a' }),
  sectario_h: human({ hair: 'largo', outfit: 'gabardina', outfitColor: '#5a1a1a' }),
  cazador: human({ hair: 'puntas', outfit: 'armadura', outfitColor: '#4a5a6a', hairColor: '#3b2a20' }),
  luchador: human({ hair: 'rapado', outfit: 'traje', skin: '#c98a5e', hairColor: '#d8a55a' }),
  guardia: human({ hair: 'rapado', outfit: 'armadura', outfitColor: '#2f4a6a', pants: '#1f2a44' }),
};

export const MIMIC_SPRITE: EnemySprite = { grid: CHEST, pal: p({ d: '#8a5a2a', D: '#b07a3a', c: '#d8b04a', k: '#2a1a0a' }) };

/** Sprite de un combatiente enemigo (refId, arte alternativo o mímico). */
export function enemySpriteFor(refId: string, art?: string, mimic?: boolean): EnemySprite | null {
  if (mimic) return MIMIC_SPRITE;
  if (art && ENEMY_SPRITES[art]) return ENEMY_SPRITES[art];
  if (art === 'estatua') return ENEMY_SPRITES.jefe_estatua;
  return ENEMY_SPRITES[refId] ?? null;
}
