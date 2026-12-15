// Sprites de píxeles dibujados a mano (cuadrícula de caracteres → SVG).
// Cada carácter es un color de la paleta; '.' es transparente.
// Diseños propios inspirados en el pixel art de fans (cazador chibi y sombras moradas).

// ---------------------------------------------------------------------------
// Cazador (20 × 32): cuerpo base + ropa + pelo por capas
// Leyenda: k contorno · s piel · S piel sombra · e ojo · w brillo del ojo · m boca
//          t camiseta · T camiseta sombra · j chaqueta · J chaqueta sombra · L chaqueta luz
//          g cinturón · p pantalón · P pantalón sombra · b botas · B botas luz
// ---------------------------------------------------------------------------

export const HUNTER_BASE = [
  '....................',
  '......kkkkkkkk......',
  '.....kssssssssk.....',
  '....kssssssssssk....',
  '....kssssssssssk....',
  '....kssssssssssk....',
  '....kseesssseesk....',
  '....ksewsssswesk....',
  '....kSssssssssSk....',
  '....kssssmmssssk....',
  '.....kSssssssSk.....',
  '......kkSssSkk......',
  '.......kSssSk.......',
  '....kkLjjttjjLkk....',
  '...kjLjjjttjjjLjk...',
  '..kjjLjjjttjjjLjjk..',
  '..kjJkjjjttjjjkJjk..',
  '..kjJkjjJttJjjkJjk..',
  '..kjJkjjJTTJjjkJjk..',
  '..kssktjjttjjtkssk..',
  '...kkkggggggggkkk...',
  '.....kppppppppk.....',
  '.....kpPppppPpk.....',
  '.....kpPpkkpPpk.....',
  '.....kpPpkkpPpk.....',
  '.....kpPpkkpPpk.....',
  '.....kpPpkkpPpk.....',
  '.....kpPpkkpPpk.....',
  '.....kbbbkkbbbk.....',
  '....kbBbbkkbBbbk....',
  '....kkkkkkkkkkkk....',
  '....................',
];

/** Capas de ropa: se dibujan encima del cuerpo ('.' deja ver el cuerpo). */
export const HUNTER_OUTFITS: Record<string, { name: string; rows: string[]; replace?: Record<string, string> }> = {
  chaqueta: { name: 'Chaqueta abierta', rows: [] },
  sudadera: {
    name: 'Sudadera con capucha',
    replace: { t: 'j', T: 'J' },
    rows: [
      '', '', '', '', '', '', '', '', '', '', '',
      '.....kJk......kJk...',
      '.....kJJk....kJJk...',
    ],
  },
  gabardina: {
    name: 'Gabardina',
    rows: [
      '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
      '...kjJ........Jjk...',
      '...kjJ........Jjk...',
      '...kjJ........Jjk...',
      '...kjJ........Jjk...',
      '...kjJ........Jjk...',
      '....kJ........Jk....',
      '....kk........kk....',
    ],
  },
  traje: {
    name: 'Traje negro',
    replace: { t: 'w', T: 'e' },
    rows: [
      '', '', '', '', '', '', '', '', '', '', '', '', '',
      '', '', '',
      '..........e.........',
      '.........ee.........',
      '.........ee.........',
    ],
  },
  armadura: {
    name: 'Armadura ligera',
    replace: { t: 'L', T: 'J' },
    rows: [
      '', '', '', '', '', '', '', '', '', '', '', '', '',
      '...kkLLjjLLjjLLkk...',
      '..kLLLkjjLLjjkLLLk..',
      '..kLLLkjjLLjjkLLLk..',
      '', '', '',
      '..kgsk........ksgk..',
    ],
  },
};

/** Peinados (capa sobre la cabeza). h pelo · H pelo sombra · D pelo luz. */
export const HUNTER_HAIRS: Record<string, { name: string; rows: string[] }> = {
  revuelto: {
    name: 'Revuelto',
    rows: [
      '.....k.kk.kk.k......',
      '....khkhhkhhkhk.....',
      '...khhhhDhhhhhhk....',
      '...khhhDhhhhhhhhk...',
      '...khHhhhhhhhhHhk...',
      '...khHhh.hhh.hhHk...',
      '...kh..........hk...',
      '...kh..........hk...',
      '....k..........k....',
    ],
  },
  puntas: {
    name: 'De punta',
    rows: [
      '...k..k..kk..k..k...',
      '...kk.kk.kk.kk.kk...',
      '...khkhhkhhkhhkhk...',
      '..khhhhDhhhhDhhhhk..',
      '...khhhhhhhhhhhhk...',
      '...khHh.hhhh.hHhk...',
      '...kh..........hk...',
      '....k..........k....',
    ],
  },
  flequillo: {
    name: 'Flequillo',
    rows: [
      '......kkkkkkkk......',
      '....kkhhhhhhhhkk....',
      '...khhhDDhhhhhhhk...',
      '...khhDhhhhhhhhhk...',
      '...khhhhhhhhhhhhk...',
      '...khhhhhhhhhhhhk...',
      '...khH.hhhhhh.Hhk...',
      '...khh........hhk...',
      '...khk........khk...',
      '....k..........k....',
    ],
  },
  largo: {
    name: 'Largo',
    rows: [
      '......kkkkkkkk......',
      '....kkhhhhhhhhkk....',
      '...khhhDhhhhhhhhk...',
      '...khhDhhhhhhhhhk...',
      '..khhhhhhhhhhhhhhk..',
      '..khHhh.hhhh.hhHhk..',
      '..khH..........Hhk..',
      '..khH..........Hhk..',
      '..khH..........Hhk..',
      '..khH..........Hhk..',
      '..khHk........kHhk..',
      '..khHk........kHhk..',
      '..khhk........khhk..',
      '...kk..........kk...',
    ],
  },
  coleta: {
    name: 'Coleta',
    rows: [
      '......kkkkkkkk......',
      '....kkhhhhhhhhkk.kk.',
      '...khhhDhhhhhhhhkhhk',
      '...khhDhhhhhhhhhkhHk',
      '...khhhhhhhhhhhhkhHk',
      '...khHhhh.hhhhhHkhHk',
      '...kh..........hkhHk',
      '...kh..........hkhHk',
      '....k..........k.khk',
      '..................k.',
    ],
  },
  rapado: {
    name: 'Rapado',
    rows: [
      '......kkkkkkkk......',
      '.....khhhhhhhhk.....',
      '....khHhhhhhhHhk....',
      '....kH........Hk....',
    ],
  },
};

export interface HunterLook {
  skin: string;
  hair: string;
  hairColor: string;
  eyes: string;
  outfit: string;
  outfitColor: string;
  pants: string;
}

export const SKIN_TONES = ['#f6d3b3', '#e9b48a', '#c98a5e', '#9a6340', '#6b4029'];
export const HAIR_COLORS = ['#1a1a24', '#3b2a20', '#7a4a2a', '#d8a55a', '#e8e4dc', '#4a6cff', '#9b4dff', '#e0405a'];
export const EYE_COLORS = ['#1a1a24', '#3b6cd6', '#2a8a5a', '#8a5a2a', '#9b4dff', '#e0405a'];
export const OUTFIT_COLORS = ['#2f6fd6', '#1c1c26', '#c23b3b', '#3a8a4a', '#7a4ad6', '#d8d2c4', '#d8902a', '#2aa6a6'];
export const PANTS_COLORS = ['#1f2a44', '#1c1c22', '#4a3a2a', '#5a5a66', '#2a3a2a'];

export const DEFAULT_LOOK: HunterLook = {
  skin: SKIN_TONES[0], hair: 'revuelto', hairColor: HAIR_COLORS[0], eyes: EYE_COLORS[1],
  outfit: 'chaqueta', outfitColor: OUTFIT_COLORS[0], pants: PANTS_COLORS[0],
};

/** Oscurece (f < 1) o aclara (f > 1) un color #rrggbb. */
export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f)));
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

/** Superpone capas de cuadrícula ('.' o fila vacía = deja ver la de abajo). */
export function compose(base: string[], ...layers: string[][]): string[] {
  const out = base.map((r) => r.split(''));
  for (const layer of layers) {
    layer.forEach((row, y) => {
      if (!row || !out[y]) return;
      [...row].forEach((c, x) => { if (c !== '.' && x < out[y].length) out[y][x] = c; });
    });
  }
  return out.map((r) => r.join(''));
}

export function hunterGrid(look: HunterLook): string[] {
  const outfit = HUNTER_OUTFITS[look.outfit] ?? HUNTER_OUTFITS.chaqueta;
  const hair = HUNTER_HAIRS[look.hair] ?? HUNTER_HAIRS.revuelto;
  let grid = compose(HUNTER_BASE, outfit.rows, hair.rows);
  if (outfit.replace) {
    const rep = outfit.replace;
    // El reemplazo solo afecta al torso (filas 13–20).
    grid = grid.map((row, y) => (y >= 13 && y <= 20 ? [...row].map((c) => rep[c] ?? c).join('') : row));
  }
  return grid;
}

export function hunterPalette(look: HunterLook): Record<string, string> {
  const dark = look.outfit === 'traje';
  const jacket = dark ? '#1c1c26' : look.outfitColor;
  return {
    k: '#120e18',
    s: look.skin, S: shade(look.skin, 0.8), m: shade(look.skin, 0.6),
    e: look.eyes, w: '#ffffff',
    h: look.hairColor, H: shade(look.hairColor, 0.7), D: shade(look.hairColor, 1.35),
    t: '#2a2a33', T: '#1c1c22',
    j: jacket, J: shade(jacket, 0.7), L: shade(jacket, 1.3),
    g: '#2a2018',
    p: look.pants, P: shade(look.pants, 0.7),
    b: '#1a1a20', B: '#44444f',
  };
}

/** Cuadrícula → SVG con píxeles nítidos (agrupa tramos horizontales del mismo color). */
export function gridSvg(grid: string[], palette: Record<string, string>, scale = 3, extra = ''): string {
  const w = Math.max(...grid.map((r) => r.length));
  const hgt = grid.length;
  const rects: string[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      if (c === '.' || !palette[c]) { x++; continue; }
      let x2 = x + 1;
      while (x2 < row.length && row[x2] === c) x2++;
      rects.push(`<rect x="${x}" y="${y}" width="${x2 - x}" height="1" fill="${palette[c]}"/>`);
      x = x2;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${hgt}" width="${w * scale}" height="${hgt * scale}" shape-rendering="crispEdges"${extra}>${rects.join('')}</svg>`;
}

// ---------------------------------------------------------------------------
// Sombras (estilo negro y morado). k contorno · d cuerpo · D cuerpo luz
// v aura · V aura clara · e ojos · c cresta/capa · r acento
// ---------------------------------------------------------------------------

export const SHADOW_SOLDIER = [
  '',
  '..........v..v',
  '.........vVvvVv',
  '.........kkkkkk',
  '........kddddddk',
  '........kdeddedk',
  '........kddddddk',
  '.........kdDDdk',
  '......kkkkddddkkkk',
  '.....kdDddddddddDdk',
  '....kdDkdddvvdddkDdk',
  '....kdDkddvVVvddkDdk',
  '....kdDkdddvvdddkDdk.r',
  '....kddkddddddddkddkrk',
  '....kVvkddddddddkvVrk',
  '.....kk.kddddddk.krk',
  '........kddkkddk.k',
  '........kdDkkDdk',
  '........kdDkkDdk',
  '........kdDkkDdk',
  '.......kddDkkDddk',
  '.......kkkkkkkkkk',
  '......v.v.....v.v',
];

export const SHADOW_KNIGHT = [
  '...........cc',
  '..........cccc',
  '.........kccck',
  '........kkkkkkk',
  '........kDddddDk',
  '........kdkkkkdk',
  '........kdkeekdk',
  '........kddddddk',
  '.......kkdDDDDdkk',
  '.....kkDDkddddkDDkk',
  '....kDDDDkdvvdkDDDDk',
  '...kccDdDkdvvdkDdDcck',
  '...kcckdkddddddkdkcck..r',
  '...kcckdkddddddkdkcck.rk',
  '...kcckVkddddddkVkcckrk',
  '...kcck.kddDDddk.kcrkk',
  '...kcck.kddkkddk.krcck',
  '...kcck.kdDkkDdk.kcck',
  '...kcck.kdDkkDdk.kcck',
  '....kck.kdDkkDdk.kck',
  '....kck.kddkkddk.kck',
  '.....k.kDDDkkDDDk.k',
  '.......kkkkkkkkkkk',
  '......v.v.....v.v',
];

export const SHADOW_TANK = [
  '',
  '.......vV.....Vv',
  '......vk.......kv',
  '......kdk.....kdk',
  '.....kdddkkkkkdddk',
  '....kddddddddddddk',
  '....kddeedddddeedk',
  '....kdddddDDdddddk',
  '...kkdddddkkdddddkk',
  '..kddkddddddddddkddk',
  '.kdDdkdddvvvvdddkdDdk',
  '.kdDdkddvVVVVvddkdDdk',
  '.kdDdkddvVVVVvddkdDdk',
  '.kdDdkdddvvvvdddkdDdk',
  '.kVVVkddddddddddkVVVk',
  '..kkkkddddddddddkkkk',
  '.....kddddddddddk',
  '.....kddddkkddddk',
  '.....kdDdk..kdDdk',
  '.....kdDdk..kdDdk',
  '....kddDdk..kdDddk',
  '....kkkkkk..kkkkkk',
  '...v.v..........v.v',
];

export const SHADOW_ANT = [
  '.....k..........k',
  '......k........k',
  '.......k......k',
  '........kkkkkk',
  '.......kddddddk',
  '......kdeeddeedk',
  '......kddddddddk',
  '.......kDdddDdk',
  '......krk.kk.krk',
  '..vv...kkddddkk...vv',
  '.vVvvkkdDddddDdkkvvVv',
  'vVvvkdddkddddkdddkvvVv',
  '.vvkdDdkdvvvvdkdDdkvv',
  '...kdDk.kdVVdk.kDdk',
  '...kvk..kdvvdk..kvk',
  '...kVk..kddddk..kVk',
  '....k..kddkkddk..k',
  '.......kddkkddk',
  '......kdDk..kDdk',
  '......kdDk..kDdk',
  '.....kddk....kddk',
  '.....kkk......kkk',
  '....v.v........v.v',
];

export const SHADOW_WOLF = [
  '',
  '',
  '...k.k',
  '..kdkdk',
  '..kddddk',
  '.kdeddddk....................k',
  'kddddddddkkkkkkkkkkkkkkkk...kdk',
  'kkrdddddddddddddddddddddDk.kddk',
  '.kkkddddddddDDddddddddddddkddk',
  '...kkdddddddddddddddddddddddk',
  '.....kddddvvvvvvvdddddddddDk',
  '.....kdddvVVVVVVVvdddddddddk',
  '.....kddkkddddddkkkkddkkddk',
  '.....kddk.kddk.....kddk.kddk',
  '.....kdDk.kdDk.....kdDk.kdDk',
  '....kddDk.kdDk....kddDk.kdDk',
  '....kkkkk.kkkk....kkkkk.kkkk',
  '...v.v.v.........v.v.v',
];

export const SHADOW_DRAGON = [
  '....kk..........................kk',
  '...kDdk........................kdDk',
  '..kDddk.........kkk...........kddDk',
  '..kDdddk.......kdddk.........kdddDk',
  '.kDddddk......kdeddk........kdddddDk',
  '.kDdddddk....kddddddkr.....kddddddDk',
  'kDddddddk...kkdddkkk......kdddddddDk',
  'kDdddddddkkkddddk........kddddddddDk',
  'kddvvdddddddddddk......kkdddvvdddddk',
  '.kdvVvdddddddddddkkkkkkdddddvVvdddk',
  '..kvvdddkddddddddddddddddddddvvddk',
  '...kddkk.kddddvvvvddddddkkkdddkk',
  '....kk...kdddvVVVVvdddddk..kkk',
  '.........kddddvvvvdddddk',
  '..........kddddddddddDk',
  '..........kdDk.kdDk.kddk',
  '..........kdDk.kdDk..kddk',
  '.........kddDk.kdDk...kddk...k',
  '.........kkkkk.kkkk....kddkkkdk',
  '........v.v.v.v.........kkddddk',
  '..........................kkkk',
];

export const DEMON = [
  '.....k..........k',
  '....kck........kck',
  '....kcck......kcck',
  '.....kcckkkkkkcck',
  '......kddddddddk',
  '.....kdddddddddk',
  '.....kdeedddeedk',
  '.....kdddddddddk',
  '.....kddrrrrrddk',
  '......kdddddddk',
  '...kkkkDdddddDkkkk',
  '..kdDdkddddddddkdDdk',
  '.kdDddkdddvvddddkddDdk',
  '.kdDdkkddvVVvdddkkdDdk',
  '.kddk.kdddvvddddk.kddk',
  '.kccck.kddddddddk.kccck',
  '..kkk..kddddddddk..kkk',
  '.......kdddkkdddk',
  '.......kdDk..kdDk',
  '......kddDk..kdDdk',
  '......kkkkk..kkkkk',
  '.....r.r........r.r',
];

export const SHADOW_PAL = { k: '#0b0710', d: '#2b2433', D: '#4a3f5a', v: '#8a5cff', V: '#cdb4ff', e: '#e9dcff', c: '#3d3448', r: '#c9a8ff' };
const IGRIS_PAL = { ...SHADOW_PAL, c: '#b0283a', r: '#e04050', e: '#ff8a9a' };
export const DEMON_PAL = { k: '#120608', d: '#4a1a1e', D: '#7a2a30', v: '#ff7a3a', V: '#ffd08a', e: '#ffdf5a', c: '#d8c8b0', r: '#ff9a4a' };

/** Sprites de las invocaciones de sombra (id de SUMMONS → cuadrícula y paleta). */
export const SHADOW_SPRITES: Record<string, { grid: string[]; pal: Record<string, string> }> = {
  sombra_esqueleto: { grid: SHADOW_SOLDIER, pal: SHADOW_PAL },
  sombra_orco: { grid: SHADOW_TANK, pal: SHADOW_PAL },
  sombra_tusk: { grid: SHADOW_TANK, pal: { ...SHADOW_PAL, d: '#2a2038', v: '#b07aff' } },
  sombra_caballero: { grid: SHADOW_KNIGHT, pal: SHADOW_PAL },
  sombra_caballero_rojo: { grid: SHADOW_KNIGHT, pal: IGRIS_PAL },
  sombra_hormiga: { grid: SHADOW_ANT, pal: { ...SHADOW_PAL, r: '#ff6a8a' } },
  sombra_insecto: { grid: SHADOW_ANT, pal: SHADOW_PAL },
  sombra_lobo: { grid: SHADOW_WOLF, pal: SHADOW_PAL },
  sombra_kaisel: { grid: SHADOW_DRAGON, pal: SHADOW_PAL },
  sombra_jima: { grid: SHADOW_DRAGON, pal: { ...SHADOW_PAL, v: '#5cc8ff', V: '#b4ecff' } },
  demonio_legion: { grid: DEMON, pal: DEMON_PAL },
};
