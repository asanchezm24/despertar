import type { Rank } from '../core/types';

export interface EnemyDef {
  id: string;
  name: string;
  icon: string;
  /** Multiplicadores sobre la curva base por nivel. */
  hp: number;
  atk: number;
  def: number;
  agi: number;
  tags: string[];
  /** Habilidades que usa (ids de ENEMY_SKILLS). */
  skills: string[];
  minRank: Rank;
  maxRank: Rank;
  boss?: boolean;
  elite?: boolean;
  /** Puede extraerse como sombra (clase oculta). */
  shadow?: string;
  /** Solo aparece en eventos concretos (no en portales). */
  story?: boolean;
  /** Arquetipo de ilustración (por defecto, el id). */
  art?: string;
}

export interface EnemySkill {
  id: string;
  name: string;
  text: string;
  power: number;
  target: 'one' | 'all' | 'self';
  apply?: { id: string; chance: number; turns: number; power?: number };
  heal?: number;
  shield?: number;
  /** Efecto especial: grito (fortalece a sus aliados), romper (rompe escudos), disipar (quita mejoras), drenar (roba vida). */
  special?: 'grito' | 'romper' | 'disipar' | 'drenar';
  /** Golpe de remate: mucho más fuerte contra objetivos heridos. */
  finisher?: boolean;
}

export const ENEMY_SKILLS: Record<string, EnemySkill> = {
  golpe: { id: 'golpe', name: 'Golpe', text: 'se prepara para atacar', power: 1, target: 'one' },
  mordisco: { id: 'mordisco', name: 'Mordisco', text: 'enseña los dientes', power: 1.1, target: 'one', apply: { id: 'sangrado', chance: 0.4, turns: 2, power: 0.2 } },
  embestida: { id: 'embestida', name: 'Embestida', text: 'carga con fuerza', power: 1.6, target: 'one', apply: { id: 'aturdido', chance: 0.2, turns: 1 } },
  zarpazo: { id: 'zarpazo', name: 'Zarpazo', text: 'afila las garras', power: 1.3, target: 'one' },
  aullido: { id: 'aullido', name: 'Aullido', text: 'aúlla a la manada', power: 0, target: 'self', apply: { id: 'fortalecido', chance: 1, turns: 2 } },
  veneno: { id: 'veneno', name: 'Escupir veneno', text: 'gotea veneno', power: 0.7, target: 'one', apply: { id: 'veneno', chance: 0.8, turns: 3, power: 0.25 } },
  llamarada: { id: 'llamarada', name: 'Llamarada', text: 'acumula fuego', power: 1, target: 'all', apply: { id: 'quemadura', chance: 0.5, turns: 2, power: 0.25 } },
  escarcha: { id: 'escarcha', name: 'Aliento helado', text: 'exhala frío', power: 0.9, target: 'all', apply: { id: 'congelado', chance: 0.25, turns: 1 } },
  rayo: { id: 'rayo', name: 'Descarga', text: 'chisporrotea', power: 1.3, target: 'one', apply: { id: 'electrizado', chance: 0.5, turns: 2, power: 0.2 } },
  maldicion: { id: 'maldicion', name: 'Maldición', text: 'murmura una maldición', power: 0.6, target: 'one', apply: { id: 'debil', chance: 0.9, turns: 2 } },
  curarse: { id: 'curarse', name: 'Regenerarse', text: 'se concentra', power: 0, target: 'self', heal: 0.2 },
  coraza: { id: 'coraza', name: 'Coraza', text: 'endurece su piel', power: 0, target: 'self', shield: 0.25 },
  barrido: { id: 'barrido', name: 'Barrido', text: 'levanta el arma', power: 0.9, target: 'all' },
  aplastar: { id: 'aplastar', name: 'Aplastar', text: 'alza los puños', power: 2, target: 'one', apply: { id: 'aturdido', chance: 0.35, turns: 1 } },
  sombra: { id: 'sombra', name: 'Garra de sombra', text: 'se funde con la oscuridad', power: 1.4, target: 'one', apply: { id: 'cegado', chance: 0.3, turns: 1 } },
  furia: { id: 'furia', name: 'Furia', text: 'entra en frenesí', power: 0, target: 'self', apply: { id: 'fortalecido', chance: 1, turns: 3 } },
  devastar: { id: 'devastar', name: 'Devastación', text: 'reúne un poder inmenso', power: 1.7, target: 'all' },
  ejecutar: { id: 'ejecutar', name: 'Golpe letal', text: 'apunta a tu cuello', power: 2.0, target: 'one', finisher: true },
  grito: { id: 'grito', name: 'Grito de guerra', text: 'ruge para animar a los suyos', power: 0, target: 'self', special: 'grito' },
  romper: { id: 'romper', name: 'Rompeguardias', text: 'busca un hueco en tu defensa', power: 1.4, target: 'one', special: 'romper' },
  disipar: { id: 'disipar', name: 'Disipar', text: 'teje una contramagia', power: 0.8, target: 'one', special: 'disipar' },
  drenar: { id: 'drenar', name: 'Drenar vida', text: 'tiende hacia ti sus garras oscuras', power: 1.2, target: 'one', special: 'drenar' },
  tajo_sangriento: { id: 'tajo_sangriento', name: 'Tajo sangriento', text: 'afila su hoja', power: 1.3, target: 'one', apply: { id: 'sangrado', chance: 0.7, turns: 3, power: 0.25 } },
};

const E = (
  id: string, name: string, icon: string,
  m: [number, number, number, number],
  tags: string[], skills: string[], minRank: Rank, maxRank: Rank,
  extra: Partial<EnemyDef> = {},
): EnemyDef => ({ id, name, icon, hp: m[0], atk: m[1], def: m[2], agi: m[3], tags, skills, minRank, maxRank, ...extra });

export const ENEMIES: EnemyDef[] = [
  // E–D
  E('goblin', 'Goblin', '👺', [0.8, 0.9, 0.8, 1.1], ['bestia'], ['golpe', 'golpe', 'mordisco'], 'E', 'D'),
  E('lobo_colmillo', 'Lobo colmillo de acero', '🐺', [0.9, 1, 0.7, 1.3], ['bestia'], ['mordisco', 'mordisco', 'aullido'], 'E', 'C'),
  E('arana', 'Araña de cueva', '🕷️', [0.7, 0.9, 0.6, 1.2], ['bestia', 'veneno'], ['veneno', 'mordisco'], 'E', 'C'),
  E('esqueleto', 'Esqueleto', '💀', [0.8, 1, 1, 0.8], ['nomuerto'], ['golpe', 'barrido'], 'E', 'C', { shadow: 'sombra_esqueleto' }),
  E('slime', 'Limo ácido', '🟢', [1.1, 0.7, 0.5, 0.6], ['limo'], ['golpe', 'veneno', 'curarse'], 'E', 'D'),
  E('rata_gigante', 'Rata gigante', '🐀', [0.6, 0.8, 0.5, 1.4], ['bestia'], ['mordisco'], 'E', 'D'),
  // C–B
  E('orco', 'Orco guerrero', '👹', [1.2, 1.1, 1.1, 0.9], ['humanoide'], ['golpe', 'embestida', 'furia', 'romper', 'grito'], 'D', 'B', { shadow: 'sombra_orco' }),
  E('hormiga', 'Hormiga soldado', '🐜', [1, 1.2, 1.3, 1.2], ['insecto'], ['zarpazo', 'mordisco', 'coraza', 'romper'], 'C', 'A'),
  E('naga', 'Naga', '🐍', [1, 1.1, 0.9, 1.2], ['bestia', 'agua'], ['veneno', 'zarpazo'], 'C', 'B'),
  E('golem_piedra', 'Gólem de piedra', '🗿', [1.6, 1, 1.6, 0.5], ['construccion', 'tierra'], ['aplastar', 'coraza', 'golpe'], 'C', 'A'),
  E('mago_oscuro', 'Hechicero oscuro', '🧙', [0.8, 1.3, 0.7, 1], ['humanoide', 'sombra'], ['maldicion', 'llamarada', 'sombra', 'disipar'], 'C', 'S'),
  E('lobo_infernal', 'Sabueso infernal', '🐕‍🦺', [1, 1.2, 0.8, 1.3], ['bestia', 'fuego'], ['llamarada', 'mordisco'], 'C', 'A'),
  E('yeti', 'Yeti', '🦍', [1.4, 1.1, 1, 0.8], ['bestia', 'hielo'], ['escarcha', 'aplastar'], 'B', 'A'),
  // A–S
  E('caballero_maldito', 'Caballero maldito', '🛡️', [1.3, 1.3, 1.4, 1], ['nomuerto'], ['barrido', 'ejecutar', 'coraza', 'romper'], 'B', 'S', { shadow: 'sombra_caballero' }),
  E('demonio', 'Demonio menor', '😈', [1.2, 1.4, 1, 1.2], ['demonio', 'fuego'], ['llamarada', 'zarpazo', 'furia', 'drenar'], 'A', 'S'),
  E('wyvern', 'Guiverno', '🐉', [1.4, 1.4, 1.1, 1.3], ['dragon'], ['llamarada', 'embestida'], 'A', 'S'),
  E('elfo_oscuro', 'Elfo oscuro', '🧝', [1, 1.5, 0.9, 1.5], ['humanoide', 'sombra'], ['sombra', 'ejecutar', 'rayo', 'tajo_sangriento'], 'A', 'S'),
  E('gigante_hielo', 'Gigante de escarcha', '🧊', [1.8, 1.4, 1.3, 0.6], ['gigante', 'hielo'], ['escarcha', 'aplastar', 'devastar', 'romper'], 'A', 'S'),
  // Humanos (solo en eventos: matones, asaltantes, sectarios, cazadores…)
  E('maton', 'Matón', '🧍', [1, 1, 0.9, 0.9], ['humano'], ['golpe', 'golpe', 'embestida', 'romper'], 'E', 'S', { story: true }),
  E('asaltante', 'Asaltante', '🥷', [0.9, 1.1, 0.8, 1.2], ['humano'], ['golpe', 'ejecutar', 'mordisco', 'tajo_sangriento'], 'E', 'S', { story: true }),
  E('sectario', 'Sectario', '🧎', [0.9, 1.15, 0.8, 1], ['humano', 'sombra'], ['maldicion', 'sombra', 'golpe', 'disipar', 'drenar'], 'E', 'S', { story: true }),
  E('cazador', 'Cazador', '🗡️', [1.1, 1.15, 1, 1.1], ['humano'], ['golpe', 'embestida', 'ejecutar', 'coraza', 'romper', 'tajo_sangriento'], 'E', 'S', { story: true }),
  E('luchador', 'Luchador', '🥊', [1.2, 1.1, 0.9, 1], ['humano'], ['golpe', 'aplastar', 'furia', 'romper'], 'E', 'S', { story: true }),
  E('guardia', 'Guardia', '💂', [1.1, 1, 1.2, 0.9], ['humano'], ['golpe', 'coraza', 'barrido', 'grito'], 'E', 'S', { story: true }),
];

export const BOSSES: EnemyDef[] = [
  E('jefe_goblin', 'Rey goblin', '👑', [3.5, 1.3, 1.1, 1], ['humanoide'], ['golpe', 'aullido', 'embestida', 'barrido', 'grito'], 'E', 'D', { boss: true }),
  E('jefe_arana', 'Reina araña', '🕸️', [3.6, 1.3, 1, 1.2], ['bestia', 'veneno'], ['veneno', 'mordisco', 'curarse', 'veneno'], 'E', 'C', { boss: true }),
  E('jefe_caballero', 'Caballero rojo', '🔴', [4, 1.4, 1.4, 1.1], ['nomuerto'], ['barrido', 'ejecutar', 'furia', 'golpe', 'romper'], 'D', 'B', { boss: true, shadow: 'sombra_caballero_rojo' }),
  E('jefe_orco', 'Señor de la guerra orco', '🪓', [4.2, 1.5, 1.2, 0.9], ['humanoide'], ['embestida', 'furia', 'barrido', 'aplastar', 'grito', 'romper'], 'C', 'B', { boss: true, shadow: 'sombra_orco' }),
  E('jefe_naga', 'Matriarca naga', '🐉', [4, 1.4, 1.1, 1.2], ['agua'], ['veneno', 'escarcha', 'curarse', 'zarpazo', 'disipar'], 'C', 'A', { boss: true }),
  E('jefe_hormiga', 'Rey hormiga', '🐜', [4.5, 1.7, 1.3, 1.4], ['insecto'], ['zarpazo', 'devastar', 'curarse', 'ejecutar', 'romper'], 'B', 'S', { boss: true, shadow: 'sombra_hormiga' }),
  E('jefe_demonio', 'Barón demoníaco', '👿', [4.6, 1.7, 1.2, 1.1], ['demonio', 'fuego'], ['llamarada', 'devastar', 'maldicion', 'furia', 'drenar', 'disipar'], 'A', 'S', { boss: true }),
  E('jefe_hielo', 'Reina de escarcha', '❄️', [4.4, 1.6, 1.3, 1], ['hielo'], ['escarcha', 'devastar', 'coraza', 'maldicion', 'disipar'], 'A', 'S', { boss: true }),
  E('jefe_dragon', 'Dragón del cataclismo', '🐲', [5.2, 1.9, 1.5, 1.1], ['dragon', 'fuego'], ['llamarada', 'devastar', 'embestida', 'furia', 'romper'], 'S', 'S', { boss: true }),
];

/** Jefe del Gran Portal (último día). */
export const FINAL_BOSS: EnemyDef = E(
  'gran_portal', 'Señor del Gran Portal', '🌀', [10, 2.35, 1.5, 1.1], ['demonio', 'sombra'],
  ['devastar', 'ejecutar', 'maldicion', 'furia', 'sombra', 'drenar', 'disipar', 'romper'], 'E', 'S', { boss: true },
);

/** Guardián del examen de reevaluación. */
export const EXAM_GUARD: EnemyDef = E(
  'examinador', 'Guardián de la evaluación', '⚖️', [3, 1.2, 1.2, 1], ['construccion'], ['golpe', 'coraza', 'embestida', 'romper'], 'E', 'S', { boss: true },
);

/** Criaturas de la zona de castigo (misiones diarias). */
export const PUNISH_ENEMY: EnemyDef = E(
  'cienpies', 'Ciempiés gigante', '🐛', [1.1, 1.2, 0.9, 1.2], ['insecto', 'veneno'], ['veneno', 'mordisco'], 'E', 'S',
);

export interface SummonDef {
  id: string;
  name: string;
  icon: string;
  hp: number;
  atk: number;
  turns: number;
  tags: string[];
  /** Cura al grupo cada turno (fracción de su atk). */
  healer?: number;
  taunt?: boolean;
  count?: number;
}

export const SUMMONS: Record<string, SummonDef> = {
  lobo: { id: 'lobo', name: 'Lobo', icon: '🐺', hp: 0.35, atk: 0.6, turns: 5, tags: ['bestia'] },
  lobo2: { id: 'lobo2', name: 'Lobo de la manada', icon: '🐺', hp: 0.35, atk: 0.6, turns: 5, tags: ['bestia'], count: 2 },
  golem: { id: 'golem', name: 'Gólem', icon: '🗿', hp: 0.9, atk: 0.4, turns: 5, tags: ['tierra'], taunt: true },
  espiritu: { id: 'espiritu', name: 'Espíritu', icon: '🕊️', hp: 0.25, atk: 0.2, turns: 4, tags: ['luz'], healer: 0.5 },
  enjambre: { id: 'enjambre', name: 'Enjambre', icon: '🐝', hp: 0.15, atk: 0.35, turns: 4, tags: ['insecto'], count: 3 },
  elemental: { id: 'elemental', name: 'Bestia elemental', icon: '🌀', hp: 0.6, atk: 0.9, turns: 5, tags: [] },
  espectro: { id: 'espectro', name: 'Espectro', icon: '👻', hp: 0.3, atk: 0.7, turns: 5, tags: ['sombra', 'sangrado'] },
  alma: { id: 'alma', name: 'Alma guía', icon: '🕯️', hp: 0.3, atk: 0.4, turns: 5, tags: ['luz'], healer: 0.4 },
  esqueleto: { id: 'esqueleto', name: 'Soldado no-muerto', icon: '💀', hp: 0.4, atk: 0.6, turns: 6, tags: ['sombra'] },
  // Sombras extraídas (permanentes durante la run, luchan en cada combate)
  sombra_esqueleto: { id: 'sombra_esqueleto', name: 'Sombra esquelética', icon: '☠️', hp: 0.35, atk: 0.55, turns: 99, tags: ['sombra'] },
  sombra_orco: { id: 'sombra_orco', name: 'Tank', icon: '🐻', hp: 0.8, atk: 0.6, turns: 99, tags: ['sombra'], taunt: true },
  sombra_caballero: { id: 'sombra_caballero', name: 'Caballero de sombra', icon: '🗡️', hp: 0.55, atk: 0.8, turns: 99, tags: ['sombra'] },
  sombra_caballero_rojo: { id: 'sombra_caballero_rojo', name: 'Igris', icon: '⚔️', hp: 0.8, atk: 1.1, turns: 99, tags: ['sombra'] },
  sombra_hormiga: { id: 'sombra_hormiga', name: 'Beru', icon: '🐜', hp: 0.9, atk: 1.3, turns: 99, tags: ['sombra'] },
};
