// Modelos de combate vistos de lado. Los enemigos miran a la izquierda y el grupo,
// a la derecha (como en Golden Sun). Cada modelo admite poses: reposo y ataque.

import { Model, type Material } from './pxgen';

export type Pose = 'idle' | 'attack';

export interface Built { model: Model; mats: Record<string, Material> }

// ---------------------------------------------------------------------------
// Lobo: cuerpo largo y bajo, cabeza agachada, lomo erizado, colmillos fuera.
// ---------------------------------------------------------------------------
export function wolf(pal: { fur: string; belly: string; eye: string; mane?: string }, pose: Pose = 'idle'): Built {
  const m = new Model(72, 46);
  m.ox = 5;
  const a = pose === 'attack';
  const hx = a ? -3 : 0, hy = a ? 1 : 0; // la cabeza se lanza al morder
  const body = m.group();
  // Patas del fondo (más oscuras)
  m.cap(25, 27, 23, 35, 3.2, 2.4, 'furD', 2).cap(23, 35, 22 + (a ? -2 : 0), 42, 2.4, 1.8, 'furD', 2).ell(21 + (a ? -2 : 0), 43, 2.8, 1.4, 'furD', 2);
  m.cap(50, 26, 54, 35, 4, 2.6, 'furD', 2).cap(54, 35, 52, 42, 2.4, 1.8, 'furD', 2).ell(52, 43, 2.8, 1.4, 'furD', 2);
  // Cola tupida, baja
  m.cap(56, 20, 61, 27, 3.6, 3.2, 'fur', 3).cap(61, 27, 62, 35, 3.2, 1.6, 'fur', 3);
  // Cuerpo: pecho potente, cintura estrecha, cuartos traseros
  m.ell(27, 22, 11, 10, 'fur', 5, -0.15, body);
  m.ell(39, 21, 12, 7.5, 'fur', 5, 0, body);
  m.ell(49, 22, 9, 8.5, 'fur', 5, 0.1, body);
  m.ell(33, 27.5, 12, 3.6, 'belly', 5.2, 0.05, body);
  // Lomo erizado
  const mane = pal.mane ? 'mane' : 'fur';
  for (let i = 0; i < 8; i++) {
    const x = 18 + i * 3.6, y = 13 + Math.abs(i - 2.5) * 0.7;
    m.poly([[x - 2.2, y + 4], [x + 0.6, y - 3.5 + (i % 2)], [x + 2.4, y + 4]], mane, 5.5, 1, body);
  }
  // Cuello y cabeza agachada
  const head = m.group();
  m.cap(24, 18, 14 + hx, 24 + hy, 8.5, 6.2, 'fur', 5.1, body); // cuello fundido con el pecho
  m.ell(12 + hx, 25.5 + hy, 7, 5.6, 'fur', 7, 0.2, head);
  m.poly([[14 + hx, 22.5 + hy], [5 + hx, 25 + hy], [-3 + hx, 27.5 + hy], [-3.5 + hx, 29.5 + hy], [6 + hx, 30.5 + hy], [12 + hx, 30 + hy]], 'fur', 7.2, 1.6, head); // hocico largo
  const jy = a ? 3 : 0.8;
  m.poly([[11 + hx, 30 + hy], [3 + hx, 31 + hy + jy * 0.6], [-1.5 + hx, 31 + hy + jy], [-1 + hx, 32.2 + hy + jy], [5 + hx, 33 + hy + jy * 0.7], [11 + hx, 32.5 + hy]], 'belly', 7.1, 1); // mandíbula
  // Orejas hacia atrás (amenaza)
  m.poly([[13 + hx, 21 + hy], [20 + hx, 14 + hy], [18 + hx, 23 + hy]], 'fur', 7.5, 1);
  m.poly([[10 + hx, 22 + hy], [15 + hx, 15 + hy], [15 + hx, 22 + hy]], 'furD', 6.9, 1);
  // Patas delanteras (cerca)
  const fl = m.group();
  m.cap(22, 27, 20 + (a ? -3 : 0), 36, 3.8, 2.6, 'fur', 8, fl).cap(20 + (a ? -3 : 0), 36, 18 + (a ? -5 : 0), 42, 2.6, 2, 'fur', 8, fl);
  m.ell(16.5 + (a ? -5 : 0), 43, 3.2, 1.5, 'fur', 8, 0, fl);
  // Pata trasera (cerca): muslo musculoso
  const hl = m.group();
  m.ell(47, 28, 6.5, 7, 'fur', 8, 0.3, hl).cap(49, 33, 53, 38, 3.2, 2.2, 'fur', 8, hl).cap(53, 38, 50, 43, 2.2, 1.8, 'fur', 8, hl);
  m.ell(49, 43.5, 3, 1.4, 'fur', 8, 0, hl);
  // Detalles: ojo brillante con ceño, nariz, colmillos, garras
  const ex = 11 + hx, ey = 24 + hy;
  m.px(ex, ey, pal.eye).px(ex - 1, ey, pal.eye).px(ex + 1, ey - 1, '#1a0d10').px(ex, ey - 1, '#1a0d10').px(ex - 1, ey - 1, '#1a0d10').px(ex - 2, ey, '#1a0d10');
  m.px(ex, ey + 1, '#ffffff', 98);
  m.px(-3 + hx, 27 + hy, '#140a0a').px(-2 + hx, 27 + hy, '#140a0a').px(-3 + hx, 28 + hy, '#140a0a');
  // Boca: línea oscura, encías y colmillos arriba y abajo
  const my = 30.6 + hy;
  m.line(-2 + hx, my, 10 + hx, my - 0.4, '#2a0a10', 96);
  if (a) for (let x = -1; x < 9; x++) m.px(x + hx, my + 1, '#5a1018', 95).px(x + hx, my + 2, '#3a0a10', 95);
  for (const x of [-1, 2, 5, 8]) m.px(x + hx, my + 1, '#f4f0e0', 97);
  for (const x of [0, 3, 6]) m.px(x + hx, my + jy * 0.9 + 0.6, '#e8e2cc', 97);
  m.px(-1 + hx, my + 2, '#f4f0e0', 97);
  // Arrugas del hocico (gruñido)
  m.line(4 + hx, 26.5 + hy, 8 + hx, 25.5 + hy, darkFur(pal.fur), 94).line(5 + hx, 28 + hy, 9 + hx, 27 + hy, darkFur(pal.fur), 94);
  for (const x of [14 + (a ? -5 : 0), 47]) m.px(x, 44, '#e8e4d8').px(x + 2, 44, '#e8e4d8');
  return {
    model: m,
    mats: {
      fur: { base: pal.fur, noise: 0.16 },
      furD: { base: darkFur(pal.fur, 0.75), noise: 0.12 },
      belly: { base: pal.belly, noise: 0.1 },
      mane: { base: pal.mane ?? pal.fur, noise: 0.18 },
    },
  };
}

// ---------------------------------------------------------------------------
// Cazador de lado (mira a la derecha). Proporciones más serias (unas 6 cabezas).
// ---------------------------------------------------------------------------
export interface HunterParts {
  skin: string;
  hair: string;
  hairStyle: string;
  eyes: string;
  outfit: string;
  outfitColor: string;
  pants: string;
  weapon?: 'espada' | 'daga' | 'baston' | 'arco' | 'punos' | 'lanza' | 'hacha';
  /** Rasgos de enemigo: colmillos de orco, orejas de elfo, capucha. */
  tusks?: boolean;
  elfEars?: boolean;
  hood?: string;
}

export function hunter(p: HunterParts, pose: Pose = 'idle'): Built {
  const m = new Model(44, 60);
  const a = pose === 'attack';
  const lean = a ? 2 : 0;
  const jacket = p.outfit === 'traje' ? 'suit' : 'jacket';
  // Pierna de atrás
  m.cap(18, 34, 15 - (a ? 2 : 0), 44, 3.1, 2.6, 'pantsD', 2).cap(15 - (a ? 2 : 0), 44, 14 - (a ? 3 : 0), 53, 2.6, 2.3, 'pantsD', 2);
  m.poly([[11 - (a ? 3 : 0), 52], [17 - (a ? 3 : 0), 52], [18 - (a ? 3 : 0), 56], [10 - (a ? 3 : 0), 56]], 'bootsD', 2, 1);
  // Brazo de atrás
  m.cap(18 + lean, 21, 15 + lean, 28, 2.4, 2.1, `${jacket}D`, 1.5).cap(15 + lean, 28, 15 + lean + (a ? -2 : 1), 34, 2.1, 1.8, `${jacket}D`, 1.5);
  m.ell(15 + lean + (a ? -2 : 1), 35, 1.9, 1.9, 'skinD', 1.5);
  // Abrigo largo por detrás
  if (p.outfit === 'gabardina') m.poly([[13 + lean, 30], [24 + lean, 30], [22, 47], [11 - (a ? 2 : 0), 46]], 'jacketD', 2.5, 2);
  // Torso
  const torso = m.group();
  m.cap(20 + lean, 21, 19 + lean * 0.5, 31, 5.6, 4.6, jacket, 5, torso);
  m.ell(19 + lean * 0.4, 33, 5.2, 3.3, 'pants', 5, 0, torso);
  if (p.outfit === 'chaqueta' || p.outfit === 'gabardina') m.poly([[23 + lean, 18], [25.5 + lean, 19], [24 + lean, 31], [22 + lean, 31]], 'shirt', 5.5, 0.6, torso);
  if (p.outfit === 'traje') m.poly([[23 + lean, 18], [25.5 + lean, 19], [24 + lean, 29], [22.6 + lean, 29]], 'shirtW', 5.5, 0.6, torso).line(24 + lean, 20, 24 + lean, 27, '#1a1a24', 60);
  if (p.outfit === 'armadura') m.ell(21 + lean, 22, 6, 3.6, 'plate', 5.6, -0.2, torso).ell(16 + lean, 21, 3.4, 3, 'plate', 5.7);
  if (p.outfit === 'sudadera') m.ell(16.5 + lean, 17.5, 4.5, 3.2, jacket, 4.8);
  m.line(15 + lean, 31, 24 + lean, 31, '#2a2018', 50);
  // Pierna de delante
  const leg = m.group();
  m.cap(21, 34, 24 + (a ? 4 : 0), 43, 3.3, 2.8, 'pants', 6, leg).cap(24 + (a ? 4 : 0), 43, 23 + (a ? 6 : 0), 53, 2.8, 2.4, 'pants', 6, leg);
  m.poly([[21 + (a ? 6 : 0), 52], [28 + (a ? 6 : 0), 52], [30 + (a ? 6 : 0), 56], [20 + (a ? 6 : 0), 56]], 'boots', 6, 1);
  if (p.outfit === 'gabardina') m.poly([[19 + lean, 32], [27 + lean, 32], [29 + (a ? 3 : 0), 46], [22 + (a ? 2 : 0), 47]], 'jacket', 6.5, 2);
  // Cabeza
  const hd = m.group();
  m.cap(21 + lean, 15, 21 + lean, 18, 1.9, 2.1, 'skinD', 4.5);
  m.ell(22 + lean, 10.5, 4.6, 5.4, 'skin', 6, 0.1, hd);
  m.poly([[25 + lean, 11], [27.4 + lean, 12.6], [25 + lean, 13.4]], 'skin', 6.1, 0.5, hd); // nariz
  if (p.elfEars) m.poly([[19 + lean, 10], [14.5 + lean, 6.5], [20.5 + lean, 13]], 'skin', 6.3, 0.6);
  else m.ell(19.8 + lean, 11.5, 1.2, 1.6, 'skinD', 6.2); // oreja
  if (p.hood) {
    m.ell(21.5 + lean, 9.5, 6.2, 6.6, 'hood', 7, 0.1);
    m.poly([[16 + lean, 8], [21 + lean, 3], [14 + lean, 18], [17 + lean, 20]], 'hood', 7, 1.5);
    m.ell(23.6 + lean, 11, 3.2, 4.2, 'skinShadow', 7.05);
  } else hair(m, p.hairStyle, lean);
  if (p.tusks) m.px(25 + lean, 13, '#f0ead0').px(25 + lean, 12, '#f0ead0').px(23 + lean, 13, '#f0ead0');
  // Ojo y ceja
  m.px(24 + lean, 10, p.eyes).px(24 + lean, 11, p.eyes).px(25 + lean, 10, '#ffffff', 98).line(23 + lean, 8, 25 + lean, 8, '#2a1a14', 97);
  m.line(24 + lean, 14, 25 + lean, 14, '#9a5a4a', 96);
  // Brazo de delante con el arma
  const arm = m.group();
  if (a) {
    m.cap(22 + lean, 20, 27 + lean, 24, 2.5, 2.2, jacket, 8, arm).cap(27 + lean, 24, 33 + lean, 22, 2.2, 1.9, jacket, 8, arm);
    m.ell(34 + lean, 21.5, 2, 2, 'skin', 9);
  } else {
    m.cap(22, 20, 23, 27, 2.5, 2.2, jacket, 8, arm).cap(23, 27, 27, 31, 2.2, 1.9, jacket, 8, arm);
    m.ell(28, 31.5, 2, 2, 'skin', 9);
  }
  weapon(m, p.weapon ?? 'espada', a ? 34 + lean : 28, a ? 21.5 : 31.5, a);
  const dark = p.outfit === 'traje';
  return {
    model: m,
    mats: {
      skin: { base: p.skin }, skinD: { base: darkenBase(p.skin) }, skinShadow: { base: darkenBase(darkenBase(p.skin)) },
      hood: { base: p.hood ?? '#3a1a1a', noise: 0.06 },
      hair: { base: p.hair, noise: 0.12 },
      jacket: { base: dark ? '#22222c' : p.outfitColor }, jacketD: { base: darkenBase(dark ? '#22222c' : p.outfitColor) },
      suit: { base: '#1e1e28' }, suitD: { base: '#14141c' },
      shirt: { base: '#2a2a33' }, shirtW: { base: '#e8e8ee' },
      plate: { base: '#9aa4b4', shine: 0.25 },
      pants: { base: p.pants }, pantsD: { base: darkenBase(p.pants) },
      boots: { base: '#2a2228' }, bootsD: { base: '#1a161a' },
      steel: { base: '#c8d0dc', shine: 0.3 }, wood: { base: '#7a5230' }, gold: { base: '#d8a83a', shine: 0.2 },
      glowB: { base: '#7ad8ff', glow: true },
    },
  };
}

function darkFur(hex: string, f = 0.5): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.round(v * f).toString(16).padStart(2, '0');
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

function darkenBase(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v * 0.72).toString(16).padStart(2, '0');
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

function hair(m: Model, style: string, lean: number): void {
  const g = m.group();
  const x = 22 + lean;
  switch (style) {
    case 'puntas':
      m.ell(x - 1, 7.5, 5.2, 3.8, 'hair', 7, 0, g);
      for (const [px, py, tx, ty] of [[x - 5, 8, x - 9, 3], [x - 3, 5, x - 5, -0.5], [x, 4.5, x + 1, -1], [x + 3, 5.5, x + 6, 1.5], [x - 6, 10, x - 9.5, 9]]) {
        m.poly([[px - 2, py + 1.5], [tx, ty], [px + 2, py + 0.5]], 'hair', 7, 0.8, g);
      }
      m.poly([[x - 5, 8], [x - 4, 13], [x - 2, 9]], 'hair', 7, 0.8, g);
      break;
    case 'largo':
      m.ell(x - 1, 7.5, 5.4, 4, 'hair', 7, 0, g);
      m.poly([[x - 6, 7], [x - 2, 8], [x - 1, 22], [x - 7, 24]], 'hair', 3.5, 2);
      m.poly([[x + 1, 5], [x + 5, 7], [x + 4.5, 10], [x + 2, 8]], 'hair', 7.1, 1, g);
      break;
    case 'coleta':
      m.ell(x - 1, 7.5, 5.2, 3.8, 'hair', 7, 0, g);
      m.cap(x - 6, 8, x - 10, 18, 2.4, 1.4, 'hair', 3.5);
      m.poly([[x + 1, 5], [x + 5, 7], [x + 4, 9.5]], 'hair', 7.1, 1, g);
      break;
    case 'flequillo':
      m.ell(x - 0.5, 7.5, 5.6, 4.2, 'hair', 7, 0, g);
      m.poly([[x, 5], [x + 5.5, 7], [x + 5, 11], [x + 2.5, 9.5], [x + 1, 11]], 'hair', 7.1, 1, g);
      m.poly([[x - 5.5, 8], [x - 3, 9], [x - 3.5, 15], [x - 5.5, 14]], 'hair', 7, 1, g);
      break;
    case 'rapado':
      m.ell(x - 0.5, 7.2, 4.8, 3.2, 'hair', 6.5, 0, g);
      break;
    default: // revuelto
      m.ell(x - 0.8, 7.4, 5.4, 4, 'hair', 7, 0, g);
      for (const [px, py, tx, ty] of [[x - 4, 6, x - 8, 4], [x - 1, 4, x - 1, 0.5], [x + 2, 4.5, x + 5, 2], [x + 4, 7, x + 6.5, 8.5], [x - 5, 9, x - 8, 11]]) {
        m.poly([[px - 1.8, py + 1.4], [tx, ty], [px + 1.8, py + 0.4]], 'hair', 7, 0.8, g);
      }
      m.poly([[x + 2, 6], [x + 5, 8], [x + 3.5, 10.5], [x + 2, 8.5]], 'hair', 7.1, 1, g);
  }
}

function weapon(m: Model, w: string, hx: number, hy: number, a: boolean): void {
  if (w === 'punos') return;
  if (w === 'baston') {
    m.cap(hx - 3, hy + 10, hx + 3, hy - 16, 1, 1, 'wood', 7);
    m.ell(hx + 3.4, hy - 17, 2.4, 2.4, 'glowB', 7.5);
    return;
  }
  if (w === 'hacha') {
    m.cap(hx - 2, hy + 4, hx + 6, hy - 13, 1.1, 1.1, 'wood', 10);
    m.poly([[hx + 4, hy - 12], [hx + 11, hy - 15], [hx + 12, hy - 7], [hx + 6, hy - 8]], 'steel', 10.2, 1);
    return;
  }
  if (w === 'lanza') {
    m.cap(hx - 10, hy + 3, hx + 14, hy - 4, 0.9, 0.9, 'wood', 10);
    m.poly([[hx + 13, hy - 5.5], [hx + 19, hy - 5.8], [hx + 14, hy - 2.5]], 'steel', 10.5, 0.6);
    return;
  }
  if (w === 'arco') {
    m.cap(hx + 1, hy - 12, hx + 4, hy, 1, 1, 'wood', 10).cap(hx + 4, hy, hx + 1, hy + 12, 1, 1, 'wood', 10);
    m.line(hx + 1, hy - 12, hx + 1, hy + 12, '#e8e0c8', 40);
    return;
  }
  const len = w === 'daga' ? 8 : 17;
  const dx = a ? 1 : 0.55, dy = a ? -0.15 : -0.85;
  const n = Math.hypot(dx, dy);
  const ux = dx / n, uy = dy / n;
  m.cap(hx - ux * 2.5, hy - uy * 2.5, hx + ux * 1.5, hy + uy * 1.5, 0.9, 0.9, 'wood', 10);
  m.cap(hx + ux * 1.5 - uy * 2.6, hy + uy * 1.5 + ux * 2.6, hx + ux * 1.5 + uy * 2.6, hy + uy * 1.5 - ux * 2.6, 0.8, 0.8, 'gold', 10.2);
  m.poly([
    [hx + ux * 2 - uy * 1.1, hy + uy * 2 + ux * 1.1],
    [hx + ux * (len + 2), hy + uy * (len + 2)],
    [hx + ux * 2 + uy * 1.1, hy + uy * 2 - ux * 1.1],
  ], 'steel', 10.1, 0.7);
}

// ---------------------------------------------------------------------------
// Araña: cefalotórax delante, abdomen enorme detrás, patas arqueadas.
// ---------------------------------------------------------------------------
export function spider(pal: { body: string; mark: string; eye: string }, pose: Pose = 'idle'): Built {
  const m = new Model(70, 44);
  m.ox = 3;
  const a = pose === 'attack';
  const rear = a ? 1 : 0;
  // Patas del fondo
  const leg = (bx: number, by: number, kx: number, ky: number, fx: number, fy: number, mat: string, z: number) => {
    m.cap(bx, by, kx, ky, 2.1, 1.6, mat, z).cap(kx, ky, fx, fy, 1.6, 0.8, mat, z);
  };
  leg(24, 24, 30, 9, 38, 42, 'legD', 2);
  leg(26, 25, 40, 11, 50, 42, 'legD', 2);
  leg(22, 25, 20, 10, 14, 42, 'legD', 2);
  leg(21, 26, 11, 14, 3 - (a ? 3 : 0), 40 - (a ? 10 : 0), 'legD', 2);
  // Abdomen con marca
  const ab = m.group();
  m.ell(46, 22 - rear, 17, 13, 'body', 5, -0.2, ab);
  m.ell(49, 17 - rear, 8, 4.5, 'mark', 5.5, -0.2, ab);
  m.ell(56, 25 - rear, 3.5, 2.5, 'mark', 5.5, 0.2, ab);
  // Pelillos del abdomen
  for (let i = 0; i < 7; i++) m.px(36 + i * 4, 9 + Math.abs(i - 3) * 0.8 - rear, '#0a0608');
  // Cefalotórax y cabeza
  const ce = m.group();
  m.ell(24, 25 - rear, 9, 7, 'body', 6, 0.15, ce);
  m.ell(15, 26 - rear * 2, 6, 5, 'body', 6.5, 0, ce);
  // Quelíceros y colmillos
  m.cap(11, 29 - rear * 2, 9, 34 - rear, 2, 1.2, 'body', 6.6);
  m.poly([[8.5, 33 - rear], [10.5, 33 - rear], [9, 38 - rear + (a ? 1 : 0)]], 'fang', 6.7, 0.4);
  // Patas cercanas
  leg(25, 27, 34, 12, 44, 43, 'leg', 8);
  leg(27, 28, 46, 14, 58, 43, 'leg', 8);
  leg(21, 28, 17, 13, 9, 43, 'leg', 8);
  leg(19, 29, 8, 18 - (a ? 6 : 0), -1 - (a ? 2 : 0), 39 - (a ? 14 : 0), 'leg', 8);
  // Ojos (racimo)
  for (const [x, y] of [[12, 23], [14, 22], [11, 25], [13, 25]] as const) m.px(x, y - rear * 2, pal.eye, 99);
  m.px(14, 21 - rear * 2, '#ffffff', 99);
  return {
    model: m,
    mats: {
      body: { base: pal.body, noise: 0.1, shine: 0.15 }, leg: { base: pal.body, noise: 0.05 }, legD: { base: darkFur(pal.body, 0.7) },
      mark: { base: pal.mark }, fang: { base: '#e8e0c8' },
    },
  };
}
