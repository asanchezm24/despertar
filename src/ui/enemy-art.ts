// Ilustraciones de enemigos: siluetas originales en SVG con estética oscura de "sistema"
// (silueta negra, contorno luminoso, ojos brillantes). Cada arquetipo corresponde a lo que
// es el enemigo: un matón es un humano, una araña es una araña.
import { ENEMY_IMAGES, artUrl } from '../data/art';

const INK = '#04060c';

type Draw = (c: string, eye: string) => string;

const eyes = (x1: number, y: number, x2: number, eye: string, r = 1.6) =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="${eye}" filter="url(#glow)"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${eye}" filter="url(#glow)"/>`;
const sil = (d: string, c: string, w = 1.4) => `<path d="${d}" fill="${INK}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
const line = (d: string, c: string, w = 1.6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

const ART: Record<string, Draw> = {
  // ===== Humanos =====
  maton: (c, e) =>
    sil('M8 64 C9 48 18 41 32 41 C46 41 55 48 56 64 Z', c) +
    sil('M23 28 C23 19 41 19 41 28 C41 36 37 41 32 41 C27 41 23 36 23 28 Z', c) +
    sil('M21 24 C22 15 42 15 43 24 L47 25 L21 25 Z', c) +
    line('M52 62 L60 22', c, 3) + eyes(28.5, 30, 35.5, e, 1.3),
  asaltante: (c, e) =>
    sil('M10 64 C11 47 20 42 32 42 C44 42 53 47 54 64 Z', c) +
    sil('M22 28 C22 17 42 17 42 28 C42 37 37 42 32 42 C27 42 22 37 22 28 Z', c) +
    `<rect x="22" y="27" width="20" height="6" fill="${c}" opacity=".35"/>` + eyes(28, 30, 36, e, 1.3) +
    line('M14 56 L6 44', c, 2) + sil('M4 40 L9 44 L7 46 L3 42 Z', c, 1),
  sectario: (c, e) =>
    sil('M12 64 C12 40 20 14 32 10 C44 14 52 40 52 64 Z', c) +
    `<ellipse cx="32" cy="30" rx="8" ry="10" fill="#000"/>` + eyes(28.5, 30, 35.5, e) +
    line('M18 50 L46 50', c, 1) + `<circle cx="32" cy="50" r="3" fill="none" stroke="${e}" stroke-width="1"/>`,
  cazador: (c, e) =>
    sil('M9 64 C10 46 20 40 32 40 C44 40 54 46 55 64 Z', c) +
    sil('M24 27 C24 18 40 18 40 27 C40 35 36 40 32 40 C28 40 24 35 24 27 Z', c) +
    sil('M22 25 C21 14 43 14 42 25 L40 20 L36 23 L32 17 L28 23 L24 20 Z', c) +
    line('M14 62 L44 6', c, 2.4) + line('M40 16 L48 12', c, 2) + eyes(28.5, 28, 35.5, e, 1.3),
  asesino: (c, e) =>
    sil('M12 64 C13 44 20 18 32 14 C44 18 51 44 52 64 Z', c) +
    `<path d="M24 26 C26 20 38 20 40 26 L40 32 L24 32 Z" fill="#000"/>` + eyes(28.5, 29, 35.5, e) +
    line('M8 52 L20 40', c, 2) + line('M56 52 L44 40', c, 2),
  luchador: (c, e) =>
    sil('M6 64 C6 46 16 38 32 38 C48 38 58 46 58 64 Z', c) +
    sil('M24 25 C24 16 40 16 40 25 C40 33 36 38 32 38 C28 38 24 33 24 25 Z', c) +
    sil('M8 46 C4 40 6 34 12 34 C16 34 17 40 14 46 Z', c) + sil('M56 46 C60 40 58 34 52 34 C48 34 47 40 50 46 Z', c) +
    eyes(28.5, 26, 35.5, e, 1.3),
  guardia: (c, e) =>
    sil('M10 64 C11 46 20 40 32 40 C44 40 53 46 54 64 Z', c) +
    sil('M22 30 C22 16 42 16 42 30 L42 40 L22 40 Z', c) +
    `<rect x="25" y="27" width="14" height="3" fill="${e}" opacity=".9" filter="url(#glow)"/>` +
    line('M54 64 L54 8', c, 2.2) + sil('M50 10 L54 2 L58 10 Z', c, 1),
  eco: (c, e) =>
    `<g opacity=".85">` + sil('M10 64 C12 46 22 40 32 40 C42 40 52 46 54 64 Z', c) +
    `<circle cx="32" cy="26" r="11" fill="${INK}" stroke="${c}" stroke-width="1.4"/>` +
    sil('M21 24 C23 14 41 14 43 24 L40 20 L36 22 L32 18 L28 22 L24 20 Z', c) + `</g>` +
    eyes(28, 27, 36, e) + line('M6 20 Q14 30 6 40', c, 1) + line('M58 20 Q50 30 58 40', c, 1),
  mago: (c, e) =>
    sil('M14 64 C14 44 22 30 32 30 C42 30 50 44 50 64 Z', c) +
    sil('M20 30 L32 4 L44 30 Z', c) + `<ellipse cx="32" cy="32" rx="7" ry="5" fill="#000"/>` + eyes(29, 32, 35, e, 1.3) +
    line('M52 64 L50 20', c, 2) + `<circle cx="50" cy="18" r="3.5" fill="${e}" opacity=".8" filter="url(#glow)"/>`,
  elfo: (c, e) =>
    sil('M12 64 C13 46 21 40 32 40 C43 40 51 46 52 64 Z', c) +
    sil('M24 28 C24 18 40 18 40 28 C40 36 36 40 32 40 C28 40 24 36 24 28 Z', c) +
    sil('M24 26 L12 18 L24 30 Z', c, 1) + sil('M40 26 L52 18 L40 30 Z', c, 1) +
    sil('M23 26 C22 12 42 12 41 26 C38 20 26 20 23 26 Z', c) + eyes(28.5, 29, 35.5, e, 1.3),
  caballero: (c, e) =>
    sil('M8 64 C9 46 19 39 32 39 C45 39 55 46 56 64 Z', c) +
    sil('M21 34 C20 16 44 16 43 34 L40 40 L24 40 Z', c) +
    `<path d="M24 28 L40 28 L40 31 L24 31 Z" fill="${e}" filter="url(#glow)"/>` +
    sil('M32 16 C36 8 44 6 48 8 C42 10 38 14 34 18 Z', c, 1) + line('M12 62 L4 30', c, 2.6),
  orco: (c, e) =>
    sil('M4 64 C5 44 16 36 32 36 C48 36 59 44 60 64 Z', c) +
    sil('M20 26 C20 14 44 14 44 26 C44 34 39 38 32 38 C25 38 20 34 20 26 Z', c) +
    sil('M25 33 L27 26 L29 33 Z', '#e8e0c8', 0.8) + sil('M35 33 L37 26 L39 33 Z', '#e8e0c8', 0.8) +
    eyes(27, 24, 37, e) + line('M58 60 L58 16', c, 2.4) + sil('M52 14 C52 8 64 8 64 14 L64 22 C64 26 52 26 52 22 Z', c, 1),
  goblin: (c, e) =>
    sil('M16 64 C17 50 23 44 32 44 C41 44 47 50 48 64 Z', c) +
    sil('M22 34 C22 22 42 22 42 34 C42 41 37 45 32 45 C27 45 22 41 22 34 Z', c) +
    sil('M23 30 L6 20 L22 36 Z', c, 1) + sil('M41 30 L58 20 L42 36 Z', c, 1) +
    eyes(28, 33, 36, e) + line('M28 40 L36 40', e, 0.8),
  // ===== Bestias =====
  lobo: (c, e) =>
    sil('M6 54 C8 44 16 40 26 40 L34 28 L38 18 L42 26 L48 22 L48 32 C56 36 60 44 58 52 L52 50 L50 60 L44 60 L44 52 L22 52 L20 60 L14 60 L14 54 Z', c) +
    eyes(44, 32, 50, e, 1.2) + line('M48 40 L56 42', c, 1),
  perro: (c, e) =>
    sil('M6 54 C8 44 16 40 26 40 L34 28 L38 18 L42 26 L48 22 L48 32 C56 36 60 44 58 52 L52 50 L50 60 L44 60 L44 52 L22 52 L20 60 L14 60 L14 54 Z', c) +
    eyes(44, 32, 50, e, 1.3) + `<path d="M8 50 Q4 40 10 34 Q10 42 14 44 Q12 36 18 30 Q18 40 22 42" fill="none" stroke="${e}" stroke-width="1.4" filter="url(#glow)"/>`,
  arana: (c, e) => {
    let legs = '';
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const y = 30 + i * 5;
      legs += line(`M${32 + s * 6} ${y} Q${32 + s * 18} ${y - 14 + i * 2} ${32 + s * 28} ${y + 12 + i * 3}`, c, 1.6);
    }
    return legs + sil('M32 22 C40 22 44 30 44 38 C44 48 38 54 32 54 C26 54 20 48 20 38 C20 30 24 22 32 22 Z', c) +
      sil('M26 22 C26 16 38 16 38 22 C38 27 26 27 26 22 Z', c, 1) +
      eyes(29, 21, 35, e, 1.2) + eyes(30.5, 18.5, 33.5, e, 0.8);
  },
  esqueleto: (c, e) =>
    sil('M22 26 C22 12 42 12 42 26 C42 32 39 34 38 38 L26 38 C25 34 22 32 22 26 Z', '#d9e2ec', 1.2) +
    `<circle cx="27.5" cy="26" r="3.6" fill="#000"/><circle cx="36.5" cy="26" r="3.6" fill="#000"/>` + eyes(27.5, 26, 36.5, e, 1.3) +
    line('M32 38 L32 58', '#d9e2ec', 2) + line('M24 44 L40 44 M25 49 L39 49 M26 54 L38 54', '#d9e2ec', 1.4) +
    line('M24 42 L12 54 M40 42 L52 30', '#d9e2ec', 1.8) + line('M52 30 L58 12', c, 2),
  limo: (c, e) =>
    `<path d="M8 58 C8 40 18 22 32 22 C46 22 56 40 56 58 C50 62 14 62 8 58 Z" fill="${c}" opacity=".25" stroke="${c}" stroke-width="1.4"/>` +
    `<path d="M14 54 C14 42 22 30 32 30 C42 30 50 42 50 54" fill="none" stroke="${c}" stroke-width="1" opacity=".6"/>` +
    eyes(27, 40, 37, e, 2) + `<circle cx="22" cy="30" r="2" fill="#fff" opacity=".4"/>`,
  rata: (c, e) =>
    sil('M8 50 C10 40 22 36 34 38 L44 30 L48 32 L52 28 L52 36 C58 40 60 46 56 50 L50 48 L48 54 L20 54 L18 58 L12 58 Z', c) +
    line('M8 50 Q2 44 6 34', c, 1.6) + eyes(48, 38, 53, e, 1.1),
  hormiga: (c, e) =>
    sil('M24 22 C24 14 40 14 40 22 C40 28 24 28 24 22 Z', c) +
    sil('M27 28 C27 26 37 26 37 28 L36 36 L28 36 Z', c) +
    sil('M22 36 C22 30 42 30 42 36 L44 50 C44 60 20 60 20 50 Z', c) +
    line('M27 16 Q20 6 14 8 M37 16 Q44 6 50 8', c, 1.4) + line('M28 25 L22 30 M36 25 L42 30', '#e8e0c8', 1.6) +
    line('M28 34 L12 40 M36 34 L52 40 M24 42 L8 52 M40 42 L56 52', c, 1.6) + eyes(28.5, 21, 35.5, e, 1.3),
  ciempies: (c, e) => {
    let segs = '';
    for (let i = 0; i < 6; i++) {
      const x = 12 + i * 8;
      const y = 50 - Math.sin(i * 0.9) * 10;
      segs += line(`M${x} ${y} L${x - 3} ${y + 9} M${x} ${y} L${x + 3} ${y - 9}`, c, 1.2) + sil(`M${x - 5} ${y} a5 4.5 0 1 0 10 0 a5 4.5 0 1 0 -10 0`, c, 1.1);
    }
    return segs + eyes(52, 48, 56, e, 1.1);
  },
  naga: (c, e) =>
    sil('M10 60 C10 46 30 52 34 42 C38 32 26 30 26 22 C26 12 42 10 44 20 C46 28 40 32 42 38 C46 50 26 56 54 60 Z', c) +
    sil('M24 18 L18 12 L26 14 Z M44 16 L50 10 L44 22 Z', c, 1) + eyes(31, 18, 38, e, 1.3) + line('M35 24 L35 28 L33 30 M35 28 L37 30', e, 0.8),
  yeti: (c, e) =>
    sil('M4 64 C2 42 12 26 32 24 C52 26 62 42 60 64 Z', c) +
    sil('M24 22 C24 12 40 12 40 22 C40 30 24 30 24 22 Z', c) +
    line('M12 38 L8 30 M52 38 L56 30 M20 30 L18 24 M44 30 L46 24', c, 1) + eyes(28.5, 21, 35.5, e, 1.4),
  gigante: (c, e) =>
    sil('M4 64 C4 40 14 24 32 22 C50 24 60 40 60 64 Z', c) +
    sil('M22 22 C22 8 42 8 42 22 C42 30 22 30 22 22 Z', c) +
    sil('M20 14 L24 4 L28 12 L32 2 L36 12 L40 4 L44 14 Z', '#bfe9ff', 1) + eyes(27.5, 19, 36.5, e, 1.5),
  golem: (c, e) =>
    sil('M10 64 L12 40 L20 30 L44 30 L52 40 L54 64 Z', c) + sil('M22 30 L22 14 L42 14 L42 30 Z', c) +
    sil('M4 56 L8 34 L18 34 L16 56 Z', c) + sil('M60 56 L56 34 L46 34 L48 56 Z', c) +
    line('M26 40 L32 46 L40 38 M20 52 L28 50', c, 0.9) + `<rect x="25" y="20" width="14" height="3" fill="${e}" filter="url(#glow)"/>`,
  estatua: (c, e) =>
    sil('M14 64 L16 40 C16 30 48 30 48 40 L50 64 Z', c) +
    sil('M24 30 C24 16 40 16 40 30 Z', c) + sil('M18 18 L32 8 L46 18 Z', c) +
    `<path d="M26 26 L38 26" stroke="${e}" stroke-width="2.4" filter="url(#glow)"/>` + line('M20 46 L44 46 M20 54 L44 54', c, 0.8),
  examinador: (c, e) =>
    sil('M14 64 L18 30 L46 30 L50 64 Z', c) + sil('M24 30 L24 16 L40 16 L40 30 Z', c) +
    `<circle cx="32" cy="23" r="3.6" fill="${e}" filter="url(#glow)"/>` +
    line('M8 34 L56 34 M12 34 L8 46 M52 34 L56 46', c, 1.6) + sil('M2 46 L14 46 L8 50 Z M50 46 L62 46 L56 50 Z', c, 1),
  demonio: (c, e) =>
    sil('M2 30 C12 34 18 40 20 46 L14 22 C20 30 24 36 26 40 Z', c, 1) + sil('M62 30 C52 34 46 40 44 46 L50 22 C44 30 40 36 38 40 Z', c, 1) +
    sil('M10 64 C11 46 20 40 32 40 C44 40 53 46 54 64 Z', c) +
    sil('M23 30 C23 20 41 20 41 30 C41 37 37 41 32 41 C27 41 23 37 23 30 Z', c) +
    sil('M24 24 C18 18 18 10 22 6 C22 14 26 18 28 21 Z', c, 1) + sil('M40 24 C46 18 46 10 42 6 C42 14 38 18 36 21 Z', c, 1) +
    eyes(28.5, 30, 35.5, e, 1.6),
  dragon: (c, e) =>
    sil('M2 26 C14 22 22 26 28 34 L20 10 C30 16 34 24 36 32 L44 14 C46 26 44 34 42 40 Z', c, 1) +
    sil('M10 60 C14 46 26 40 36 40 C40 34 44 26 50 22 L58 24 L54 30 C52 36 50 44 52 52 C54 58 60 60 62 64 L10 64 Z', c) +
    eyes(53, 25, 56, e, 1.1) + line('M58 28 L62 30', e, 0.8),
  portal: (c, e) =>
    `<circle cx="32" cy="32" r="24" fill="none" stroke="${c}" stroke-width="1.2" opacity=".5"/>` +
    `<circle cx="32" cy="32" r="17" fill="none" stroke="${c}" stroke-width="1.6" opacity=".7"/>` +
    `<path d="M32 10 C46 14 52 26 46 34 C42 40 32 38 32 32 C32 26 40 26 40 32" fill="none" stroke="${e}" stroke-width="1.6" filter="url(#glow)"/>` +
    `<path d="M32 54 C18 50 12 38 18 30 C22 24 32 26 32 32" fill="none" stroke="${c}" stroke-width="1.6"/>` +
    eyes(26, 32, 38, e, 2),
};

/** Arquetipo de ilustración para cada enemigo (los que no aparecen usan su id). */
const ARCHETYPE: Record<string, string> = {
  lobo_colmillo: 'lobo', lobo_infernal: 'perro', mago_oscuro: 'mago', elfo_oscuro: 'elfo', golem_piedra: 'golem',
  caballero_maldito: 'caballero', gigante_hielo: 'gigante', wyvern: 'dragon', rata_gigante: 'rata', slime: 'limo',
  jefe_goblin: 'goblin', jefe_arana: 'arana', jefe_caballero: 'caballero', jefe_orco: 'orco', jefe_naga: 'naga',
  jefe_hormiga: 'hormiga', jefe_demonio: 'demonio', jefe_hielo: 'gigante', jefe_dragon: 'dragon', gran_portal: 'portal',
  cienpies: 'ciempies',
};

/** Color del contorno según lo que es (el ojo marca la amenaza). */
function palette(art: string, tags: string[], boss: boolean): [string, string] {
  const t = new Set(tags);
  let c = '#4fa8ff';
  if (t.has('fuego') || art === 'demonio' || art === 'perro') c = '#ff7a3d';
  else if (t.has('hielo') || art === 'gigante') c = '#9fe3ff';
  else if (t.has('sombra') || art === 'asesino' || art === 'sectario' || art === 'eco') c = '#a07bff';
  else if (t.has('veneno') || art === 'limo') c = '#7cff6b';
  else if (t.has('tierra') || art === 'golem' || art === 'estatua') c = '#c8a06a';
  else if (t.has('nomuerto')) c = '#b9c6d8';
  else if (t.has('agua')) c = '#3fd0ff';
  else if (t.has('humano')) c = '#8fb7ff';
  const eye = boss ? '#ff3355' : t.has('humano') ? '#e8f4ff' : '#ff5a4d';
  return [c, eye];
}

export function enemyArtId(refId: string, art?: string): string {
  return art ?? ARCHETYPE[refId] ?? refId;
}

/** Ilustración generada para cada arquetipo (si existe en public/assets/enemigos/). */
const IMAGE_ALIAS: Record<string, string> = { portal: 'gran_portal' };

/** Primero la imagen del enemigo concreto (refId), luego la de su arquetipo. */
function enemyImage(id: string, refId?: string): string | null {
  for (const k of [refId, id, IMAGE_ALIAS[id]]) if (k && ENEMY_IMAGES.has(k)) return k;
  return null;
}

export function hasEnemyArt(id: string, refId?: string): boolean {
  return id in ART || enemyImage(id, refId) !== null;
}

export function enemyArt(id: string, tags: string[], boss = false, size = 56, refId?: string): HTMLElement {
  const [c, e] = palette(id, tags, boss);
  const img = enemyImage(id, refId);
  const gid = `eg${Math.random().toString(36).slice(2, 8)}`;
  // Filtro con ID propio por instancia (antes todas compartían «glow» en el mismo documento).
  const draw = (cc: string, ee: string) => (ART[id] ?? ART.portal)(cc, ee).replaceAll('url(#glow)', `url(#${gid}g)`);
  const el = document.createElement('div');
  el.className = `enemy-art${boss ? ' boss' : ''}`;
  el.innerHTML = `<svg viewBox="0 0 64 64" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <radialGradient id="${gid}" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="${c}" stop-opacity=".28"/><stop offset=".7" stop-color="#0a1020" stop-opacity=".9"/><stop offset="1" stop-color="#05070d"/></radialGradient>
      <filter id="${gid}g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <rect width="64" height="64" rx="8" fill="url(#${gid})"/>
    ${img ? '' : draw(c, e)}
  </svg>`;
  if (img) {
    el.classList.add('has-img');
    el.style.setProperty('--art-size', `${size}px`);
    const pic = document.createElement('img');
    pic.src = artUrl('enemigos', img);
    pic.alt = '';
    pic.width = pic.height = size;
    pic.decoding = 'async';
    // Si la imagen no carga, vuelve al dibujo SVG.
    pic.onerror = () => { pic.remove(); el.classList.remove('has-img'); el.querySelector('svg')!.insertAdjacentHTML('beforeend', draw(c, e)); };
    el.append(pic);
  }
  return el;
}
