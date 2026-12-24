// Fondos de combate en pixel art (160 × 90), generados según el tema del portal.
import { colorGridSvg, gridPng, ramp } from './pxgen';

type Kind = 'cave' | 'forest' | 'crypt' | 'lake' | 'volcano' | 'tundra' | 'sky' | 'city' | 'arena' | 'nest' | 'castle';

interface BgDef { kind: Kind; sky: string; wall: string; floor: string; accent: string }

const THEME_BG: Record<string, BgDef> = {
  cueva_goblin: { kind: 'cave', sky: '#1a1410', wall: '#4a3a2a', floor: '#5a4a34', accent: '#ffb04a' },
  bosque_lobos: { kind: 'forest', sky: '#1a2a3a', wall: '#1e3a26', floor: '#3a5a2a', accent: '#c8e0ff' },
  cripta: { kind: 'crypt', sky: '#14121c', wall: '#3a3848', floor: '#4a4858', accent: '#7aff9a' },
  lago: { kind: 'lake', sky: '#0e2a3a', wall: '#1a4a5a', floor: '#2a5a5a', accent: '#7ad8ff' },
  fortaleza_orca: { kind: 'castle', sky: '#2a1a14', wall: '#5a4030', floor: '#6a5038', accent: '#ff7a3a' },
  templo: { kind: 'crypt', sky: '#1a1a14', wall: '#6a6450', floor: '#7a7258', accent: '#ffd84a' },
  volcan: { kind: 'volcano', sky: '#2a0a08', wall: '#3a1a14', floor: '#4a2418', accent: '#ff6a1a' },
  tundra: { kind: 'tundra', sky: '#a8c0d8', wall: '#d8e8f4', floor: '#e8f0f8', accent: '#ffffff' },
  nido: { kind: 'nest', sky: '#1a1408', wall: '#4a3a1a', floor: '#5a4a24', accent: '#d0ff4a' },
  castillo_demonio: { kind: 'castle', sky: '#1a0810', wall: '#3a1a24', floor: '#4a2430', accent: '#ff3a4a' },
  cielo_tormenta: { kind: 'sky', sky: '#1a2240', wall: '#3a4470', floor: '#5a6488', accent: '#ffe14a' },
  santuario_luz: { kind: 'crypt', sky: '#e8e0c0', wall: '#f0e8d0', floor: '#d8cca8', accent: '#ffe14a' },
  guarida_dragon: { kind: 'volcano', sky: '#1a0a0a', wall: '#3a2018', floor: '#5a3424', accent: '#ff8a2a' },
  jeju: { kind: 'nest', sky: '#203040', wall: '#3a4a3a', floor: '#4a5a40', accent: '#ff4a6a' },
  ny_subterraneo: { kind: 'city', sky: '#101418', wall: '#3a3e48', floor: '#4a4e58', accent: '#ffd84a' },
  gran_muralla: { kind: 'castle', sky: '#c89a6a', wall: '#8a7a5a', floor: '#9a8a68', accent: '#ffcf8a' },
  catedral: { kind: 'crypt', sky: '#140a14', wall: '#3a2a3a', floor: '#4a3a48', accent: '#c84aff' },
  monte_fuji: { kind: 'tundra', sky: '#f0b0a0', wall: '#e8e0e8', floor: '#8a9a7a', accent: '#ff8aa0' },
  // Modo historia
  h_calle: { kind: 'city', sky: '#0a0e18', wall: '#2a2e3c', floor: '#343a48', accent: '#ffb45a' },
  h_cueva: { kind: 'cave', sky: '#0e1420', wall: '#2e3a4e', floor: '#3a4658', accent: '#a86bff' },
  h_roja: { kind: 'cave', sky: '#1c060c', wall: '#4e1a26', floor: '#5a2430', accent: '#a86bff' },
  h_agua: { kind: 'lake', sky: '#1a0812', wall: '#4a2038', floor: '#3a2a4a', accent: '#b98aff' },
  h_forja: { kind: 'castle', sky: '#1a0a0c', wall: '#4a3438', floor: '#503a3c', accent: '#a86bff' },
  h_bar: { kind: 'city', sky: '#1a120c', wall: '#4a3420', floor: '#4a3a2a', accent: '#ffc46a' },
  h_casa: { kind: 'city', sky: '#1a1614', wall: '#4a4238', floor: '#5a4a3a', accent: '#ffd08a' },
  h_cuarto: { kind: 'city', sky: '#1a2030', wall: '#3a4258', floor: '#4a4a58', accent: '#8ad0ff' },
  h_taller: { kind: 'castle', sky: '#140e0a', wall: '#4a3828', floor: '#4a3e34', accent: '#ff8a3a' },
  h_callejon: { kind: 'city', sky: '#0a0c14', wall: '#2a2a34', floor: '#30343e', accent: '#ffb45a' },
  h_delegacion: { kind: 'city', sky: '#1a2230', wall: '#4a5668', floor: '#5a6474', accent: '#8ad0ff' },
  h_metro: { kind: 'city', sky: '#120a1c', wall: '#33264a', floor: '#3a3248', accent: '#a86bff' },
  h_garaje: { kind: 'city', sky: '#0e1218', wall: '#333a44', floor: '#3e444e', accent: '#ffd84a' },
  h_poligono: { kind: 'city', sky: '#1a1e30', wall: '#3a3e4a', floor: '#444852', accent: '#ffb45a' },
  h_sal: { kind: 'tundra', sky: '#6a6480', wall: '#b8b0c8', floor: '#c8c4d4', accent: '#c8a0ff' },
  h_playa: { kind: 'lake', sky: '#4a6a8a', wall: '#3a6a8a', floor: '#b09a70', accent: '#ffe0a0' },
};

const ARENA: BgDef = { kind: 'arena', sky: '#0e1830', wall: '#24345a', floor: '#3a4a6a', accent: '#5ad0ff' };

function hash(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

const cache = new Map<string, string>();
const grids = new Map<string, string[][]>();

/** Fondo como PNG (lo que usa el combate: se pinta mucho más rápido que el SVG). */
export function battleBackgroundPng(theme?: string): string {
  const key = `${theme}|undefined`;
  if (!grids.has(key)) battleBackground(theme);
  return gridPng(`bg|${key}`, grids.get(key)!);
}

export function battleBackground(theme?: string, element?: string): string {
  const key = `${theme}|${element}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const d = (theme && THEME_BG[theme]) || ARENA;
  const W = 160, H = 90, HZ = 46; // horizonte
  const sky = ramp(d.sky, 6), wall = ramp(d.wall, 6), floor = ramp(d.floor, 6), acc = ramp(d.accent, 4);
  const g: string[][] = Array.from({ length: H }, () => Array(W).fill(''));
  // Cielo / fondo con degradado tramado
  for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) {
    const t = y / HZ + (BAYER[y & 3][x & 3] / 16 - 0.5) * 0.18;
    g[y][x] = sky[Math.max(0, Math.min(5, Math.floor((d.kind === 'tundra' || d.kind === 'sky' ? 0.4 + t * 0.6 : 0.1 + t * 0.6) * 6)))];
  }
  // Silueta del fondo según el tipo
  const set = (x: number, y: number, c: string) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c; };
  const col = (x: number, top: number, bottom: number, r: string[], shadeX = 0) => {
    for (let y = Math.max(0, Math.floor(top)); y < bottom; y++) set(x, y, r[Math.max(0, Math.min(5, 2 + shadeX + Math.floor((hash(x, y >> 1) - 0.5) * 2)))]);
  };
  if (d.kind === 'forest') {
    for (let x = 0; x < W; x++) col(x, HZ - 14 - 6 * Math.abs(Math.sin(x * 0.21)) - 4 * hash(x, 1), HZ, wall, -1);
    for (let i = 0; i < 9; i++) {
      const cx = 8 + i * 18 + Math.floor(hash(i, 7) * 6);
      const hgt = 30 + Math.floor(hash(i, 3) * 10);
      for (let y = HZ - hgt; y < HZ + 4; y++) {
        const half = Math.max(1, Math.floor(((y - (HZ - hgt)) / hgt) * 9));
        for (let x = cx - half; x <= cx + half; x++) set(x, y, wall[Math.max(0, Math.min(5, 1 + (x < cx ? 1 : 0) + Math.floor(hash(x, y) * 2)))]);
      }
      for (let y = HZ; y < HZ + 6; y++) set(cx, y, wall[0]);
    }
  } else if (d.kind === 'cave' || d.kind === 'nest' || d.kind === 'volcano') {
    for (let x = 0; x < W; x++) {
      col(x, 0, 6 + 10 * hash(x >> 2, 9) + (x % 23 < 3 ? 8 : 0), wall, -1);
      col(x, HZ - 18 - 10 * Math.abs(Math.sin(x * 0.09 + 1)) - 4 * hash(x >> 1, 4), HZ, wall, 0);
    }
    if (d.kind === 'volcano') for (let x = 0; x < W; x++) if (Math.sin(x * 0.13) > 0.6) for (let y = HZ - 6; y < HZ; y++) set(x, y, acc[1 + ((x + y) & 1)]);
    if (d.kind === 'nest') for (let i = 0; i < 40; i++) set(Math.floor(hash(i, 2) * W), Math.floor(8 + hash(i, 5) * 30), acc[2]);
  } else if (d.kind === 'crypt' || d.kind === 'castle') {
    for (let x = 0; x < W; x++) for (let y = 4; y < HZ; y++) set(x, y, wall[(y % 8 === 0 || ((x + (Math.floor(y / 8) % 2) * 8) % 16 === 0)) ? 1 : 2 + (hash(x >> 1, y >> 1) > 0.8 ? 1 : 0)]);
    for (let i = 0; i < 5; i++) {
      const cx = 14 + i * 33;
      for (let y = 0; y < HZ + 2; y++) for (let x = cx - 5; x <= cx + 5; x++) set(x, y, wall[x < cx - 2 ? 4 : x > cx + 2 ? 1 : 3]);
      for (let x = cx - 7; x <= cx + 7; x++) { set(x, 2, wall[5]); set(x, HZ, wall[1]); }
      if (d.kind === 'castle') for (let y = 14; y < 20; y++) for (let x = cx + 12; x < cx + 16; x++) set(x, y, acc[(y + x) & 1 ? 2 : 3]); // ventanas
    }
  } else if (d.kind === 'lake') {
    for (let x = 0; x < W; x++) col(x, HZ - 10 - 6 * Math.abs(Math.sin(x * 0.07)), HZ - 8, wall, -1);
    for (let y = HZ - 8; y < HZ; y++) for (let x = 0; x < W; x++) set(x, y, (x + y * 3) % 11 === 0 ? acc[3] : wall[3 + ((x >> 3) + y) % 2]);
  } else if (d.kind === 'tundra') {
    for (let x = 0; x < W; x++) col(x, HZ - 8 - 20 * Math.max(0, 1 - Math.abs((x - 100) / 50)) - 6 * hash(x >> 2, 2), HZ, wall, 1);
    for (let i = 0; i < 60; i++) set(Math.floor(hash(i, 8) * W), Math.floor(hash(i, 9) * HZ), '#ffffff');
  } else if (d.kind === 'sky') {
    for (let i = 0; i < 7; i++) {
      const cx = Math.floor(hash(i, 1) * W), cy = 8 + Math.floor(hash(i, 2) * 26);
      for (let y = -4; y <= 4; y++) for (let x = -14; x <= 14; x++) if ((x * x) / 196 + (y * y) / 16 < 1) set(cx + x, cy + y, wall[y < 0 ? 4 : 2]);
    }
    for (let y = 4; y < 30; y++) set(120 + Math.floor(Math.sin(y * 0.8) * 3), y, acc[3]);
  } else if (d.kind === 'city') {
    for (let x = 0; x < W; x++) for (let y = 6; y < HZ; y++) set(x, y, wall[(y === 20 || y === 21) ? 4 : (x % 40 < 2 ? 1 : 2)]);
    for (let x = 0; x < W; x += 40) for (let y = 8; y < 18; y++) for (let k = 6; k < 30; k++) set(x + k, y, (k + y) % 3 ? wall[3] : acc[2]);
  } else {
    // Arena: anillo de piedra y runas
    for (let x = 0; x < W; x++) col(x, HZ - 12, HZ, wall, 0);
    for (let x = 4; x < W; x += 12) for (let y = HZ - 10; y < HZ - 6; y++) set(x, y, acc[2]);
  }
  // Suelo en perspectiva
  for (let y = HZ; y < H; y++) {
    const t = (y - HZ) / (H - HZ);
    for (let x = 0; x < W; x++) {
      const persp = Math.floor((x - W / 2) / (4 + t * 14));
      const line = (y - HZ) % Math.max(2, Math.floor(3 + t * 9)) === 0 || (persp !== Math.floor((x - 1 - W / 2) / (4 + t * 14)));
      const n = hash(x >> 1, y >> 1);
      let i = 1 + Math.floor(t * 3) + (n > 0.85 ? 1 : 0);
      if (line && d.kind !== 'tundra' && d.kind !== 'lake') i -= 1;
      if (d.kind === 'lake' && (x + y * 5) % 17 === 0) { g[y][x] = acc[2]; continue; }
      g[y][x] = floor[Math.max(0, Math.min(5, i))];
    }
  }
  // Sombra del horizonte
  for (let x = 0; x < W; x++) { g[HZ][x] = floor[0]; if (g[HZ + 1]) g[HZ + 1][x] = floor[1]; }
  grids.set(key, g);
  const svg = colorGridSvg(g, 1).replace('<svg ', '<svg preserveAspectRatio="xMidYMax slice" ');
  cache.set(key, svg);
  return svg;
}
