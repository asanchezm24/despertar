import type { AffinityId, BaseClassId, Rank } from '../core/types';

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
  /** Afinidad elemental: decide debilidades y resistencias. */
  element?: AffinityId;
  /** Mecánicas de jefe (BOSS_KITS); por defecto, su id. */
  kit?: string;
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
  /** Efecto especial: grito (fortalece a sus aliados), romper (rompe escudos), disipar (quita mejoras), drenar (roba vida), invocar (llama a un esbirro). */
  special?: 'grito' | 'romper' | 'disipar' | 'drenar' | 'invocar';
  /** Elemento del ataque. */
  element?: AffinityId;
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
  llamarada: { id: 'llamarada', name: 'Llamarada', text: 'acumula fuego', power: 1, target: 'all', element: 'fuego', apply: { id: 'quemadura', chance: 0.5, turns: 2, power: 0.25 } },
  escarcha: { id: 'escarcha', name: 'Aliento helado', text: 'exhala frío', power: 0.9, target: 'all', element: 'hielo', apply: { id: 'congelado', chance: 0.25, turns: 1 } },
  rayo: { id: 'rayo', name: 'Descarga', text: 'chisporrotea', power: 1.3, target: 'one', element: 'rayo', apply: { id: 'electrizado', chance: 0.5, turns: 2, power: 0.2 } },
  maldicion: { id: 'maldicion', name: 'Maldición', text: 'murmura una maldición', power: 0.6, target: 'one', element: 'sombra', apply: { id: 'debil', chance: 0.9, turns: 2 } },
  curarse: { id: 'curarse', name: 'Regenerarse', text: 'se concentra', power: 0, target: 'self', heal: 0.2 },
  coraza: { id: 'coraza', name: 'Coraza', text: 'endurece su piel', power: 0, target: 'self', shield: 0.25 },
  barrido: { id: 'barrido', name: 'Barrido', text: 'levanta el arma', power: 0.9, target: 'all' },
  aplastar: { id: 'aplastar', name: 'Aplastar', text: 'alza los puños', power: 2, target: 'one', apply: { id: 'aturdido', chance: 0.35, turns: 1 } },
  sombra: { id: 'sombra', name: 'Garra de sombra', text: 'se funde con la oscuridad', power: 1.4, target: 'one', element: 'sombra', apply: { id: 'cegado', chance: 0.3, turns: 1 } },
  furia: { id: 'furia', name: 'Furia', text: 'entra en frenesí', power: 0, target: 'self', apply: { id: 'fortalecido', chance: 1, turns: 3 } },
  devastar: { id: 'devastar', name: 'Devastación', text: 'reúne un poder inmenso', power: 1.7, target: 'all' },
  ejecutar: { id: 'ejecutar', name: 'Golpe letal', text: 'apunta a tu cuello', power: 2.0, target: 'one', finisher: true },
  grito: { id: 'grito', name: 'Grito de guerra', text: 'ruge para animar a los suyos', power: 0, target: 'self', special: 'grito' },
  romper: { id: 'romper', name: 'Rompeguardias', text: 'busca un hueco en tu defensa', power: 1.4, target: 'one', special: 'romper' },
  disipar: { id: 'disipar', name: 'Disipar', text: 'teje una contramagia', power: 0.8, target: 'one', special: 'disipar' },
  drenar: { id: 'drenar', name: 'Drenar vida', text: 'tiende hacia ti sus garras oscuras', power: 1.2, target: 'one', special: 'drenar', element: 'sombra' },
  torrente: { id: 'torrente', name: 'Torrente', text: 'reúne agua a su alrededor', power: 1.2, target: 'one', element: 'agua', apply: { id: 'mojado', chance: 0.9, turns: 2 } },
  vendaval: { id: 'vendaval', name: 'Vendaval cortante', text: 'agita el aire', power: 0.8, target: 'all', element: 'viento', apply: { id: 'sangrado', chance: 0.35, turns: 2, power: 0.15 } },
  terremoto: { id: 'terremoto', name: 'Temblor', text: 'golpea el suelo', power: 1, target: 'all', element: 'tierra', apply: { id: 'aturdido', chance: 0.15, turns: 1 } },
  luz_sagrada: { id: 'luz_sagrada', name: 'Lanza de luz', text: 'brilla con intensidad', power: 1.3, target: 'one', element: 'luz', apply: { id: 'cegado', chance: 0.35, turns: 1 } },
  paralizar: { id: 'paralizar', name: 'Pulso eléctrico', text: 'carga electricidad estática', power: 1, target: 'one', element: 'rayo', apply: { id: 'paralizado', chance: 0.4, turns: 2 } },
  disparo: { id: 'disparo', name: 'Disparo', text: 'te apunta', power: 1.3, target: 'one' },
  plaga: { id: 'plaga', name: 'Nube de plaga', text: 'libera esporas', power: 0.6, target: 'all', element: 'tierra', apply: { id: 'veneno', chance: 0.6, turns: 3, power: 0.2 } },
  invocar: { id: 'invocar', name: 'Llamada', text: 'llama a los suyos', power: 0, target: 'self', special: 'invocar' },
  estelar: { id: 'estelar', name: 'Golpe estelar', text: 'el vacío entre las estrellas se abre', power: 1.5, target: 'one', apply: { id: 'debil', chance: 0.6, turns: 2 } },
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
  E('goblin', 'Goblin', '👺', [0.8, 0.9, 0.8, 1.1], ['bestia'], ['golpe', 'golpe', 'mordisco'], 'E', 'D', { element: 'tierra' }),
  E('lobo_colmillo', 'Lobo colmillo de acero', '🐺', [0.9, 1, 0.7, 1.3], ['bestia'], ['mordisco', 'mordisco', 'aullido'], 'E', 'C', { element: 'viento' }),
  E('arana', 'Araña de cueva', '🕷️', [0.7, 0.9, 0.6, 1.2], ['bestia', 'veneno'], ['veneno', 'mordisco'], 'E', 'C', { element: 'sombra' }),
  E('esqueleto', 'Esqueleto', '💀', [0.8, 1, 1, 0.8], ['nomuerto'], ['golpe', 'barrido'], 'E', 'C', { shadow: 'sombra_esqueleto', element: 'sombra' }),
  E('slime', 'Limo ácido', '🟢', [1.1, 0.7, 0.5, 0.6], ['limo'], ['golpe', 'veneno', 'curarse'], 'E', 'D', { element: 'agua' }),
  E('rata_gigante', 'Rata gigante', '🐀', [0.6, 0.8, 0.5, 1.4], ['bestia'], ['mordisco'], 'E', 'D', { element: 'tierra' }),
  // C–B
  E('orco', 'Orco guerrero', '👹', [1.2, 1.1, 1.1, 0.9], ['humanoide'], ['golpe', 'embestida', 'furia', 'romper', 'grito'], 'D', 'B', { shadow: 'sombra_orco', element: 'tierra' }),
  E('hormiga', 'Hormiga soldado', '🐜', [1, 1.2, 1.3, 1.2], ['insecto'], ['zarpazo', 'mordisco', 'coraza', 'romper'], 'C', 'A', { element: 'tierra' }),
  E('naga', 'Naga', '🐍', [1, 1.1, 0.9, 1.2], ['bestia', 'agua'], ['veneno', 'zarpazo'], 'C', 'B', { element: 'agua' }),
  E('golem_piedra', 'Gólem de piedra', '🗿', [1.6, 1, 1.6, 0.5], ['construccion', 'tierra'], ['aplastar', 'coraza', 'golpe'], 'C', 'A', { element: 'tierra' }),
  E('mago_oscuro', 'Hechicero oscuro', '🧙', [0.8, 1.3, 0.7, 1], ['humanoide', 'sombra'], ['maldicion', 'llamarada', 'sombra', 'disipar'], 'C', 'S', { element: 'sombra' }),
  E('lobo_infernal', 'Sabueso infernal', '🐕‍🦺', [1, 1.2, 0.8, 1.3], ['bestia', 'fuego'], ['llamarada', 'mordisco'], 'C', 'A', { element: 'fuego' }),
  E('yeti', 'Yeti', '🦍', [1.4, 1.1, 1, 0.8], ['bestia', 'hielo'], ['escarcha', 'aplastar'], 'B', 'A', { element: 'hielo' }),
  // A–S
  E('caballero_maldito', 'Caballero maldito', '🛡️', [1.3, 1.3, 1.4, 1], ['nomuerto'], ['barrido', 'ejecutar', 'coraza', 'romper'], 'B', 'S', { shadow: 'sombra_caballero', element: 'sombra' }),
  E('demonio', 'Demonio menor', '😈', [1.2, 1.4, 1, 1.2], ['demonio', 'fuego'], ['llamarada', 'zarpazo', 'furia', 'drenar'], 'A', 'S', { element: 'fuego' }),
  E('wyvern', 'Guiverno', '🐉', [1.4, 1.4, 1.1, 1.3], ['dragon'], ['llamarada', 'embestida'], 'A', 'S', { element: 'fuego' }),
  E('elfo_oscuro', 'Elfo oscuro', '🧝', [1, 1.5, 0.9, 1.5], ['humanoide', 'sombra'], ['sombra', 'ejecutar', 'rayo', 'tajo_sangriento'], 'A', 'S', { element: 'sombra' }),
  E('gigante_hielo', 'Gigante de escarcha', '🧊', [1.8, 1.4, 1.3, 0.6], ['gigante', 'hielo'], ['escarcha', 'aplastar', 'devastar', 'romper'], 'A', 'S', { element: 'hielo' }),
  // Temáticos (v4): ejércitos de los Monarcas, Gobernantes e Itarim
  E('grifo', 'Grifo joven', '🦅', [0.9, 1, 0.8, 1.4], ['bestia'], ['zarpazo', 'vendaval', 'embestida'], 'E', 'C', { element: 'viento', art: 'dragon' }),
  E('espectro_cripta', 'Espectro de cripta', '👻', [0.8, 1.1, 0.6, 1.1], ['nomuerto'], ['sombra', 'drenar', 'maldicion'], 'D', 'B', { element: 'sombra', art: 'esqueleto' }),
  E('chaman_orco', 'Chamán orco', '🔥', [0.9, 1.2, 0.8, 1], ['humanoide'], ['llamarada', 'curarse', 'maldicion', 'grito'], 'D', 'B', { element: 'fuego', art: 'orco' }),
  E('hormiga_alada', 'Hormiga alada', '🪲', [0.9, 1.25, 1, 1.5], ['insecto'], ['zarpazo', 'vendaval', 'mordisco'], 'C', 'S', { element: 'viento', art: 'hormiga' }),
  E('salamandra', 'Salamandra de lava', '🦎', [1.1, 1.2, 1.1, 1], ['bestia'], ['llamarada', 'mordisco', 'coraza'], 'C', 'A', { element: 'fuego', art: 'naga' }),
  E('elfo_hielo', 'Elfo de las nieves', '❄️', [0.9, 1.3, 0.9, 1.4], ['humanoide'], ['escarcha', 'disparo', 'tajo_sangriento'], 'B', 'S', { element: 'hielo', art: 'elfo' }),
  E('ave_trueno', 'Ave del trueno', '🌩️', [1, 1.3, 0.8, 1.6], ['bestia'], ['rayo', 'paralizar', 'embestida'], 'B', 'S', { element: 'rayo', art: 'dragon' }),
  E('soldado_luz', 'Soldado del Gobernante', '✨', [1.1, 1.2, 1.2, 1.1], ['estelar'], ['luz_sagrada', 'coraza', 'golpe', 'disipar'], 'C', 'S', { element: 'luz', art: 'guardia' }),
  E('espectro_demoniaco', 'Espectro demoníaco', '👁️', [1, 1.35, 0.8, 1.3], ['demonio'], ['sombra', 'drenar', 'maldicion', 'disipar'], 'A', 'S', { element: 'sombra', art: 'demonio' }),
  E('insecto_plaga', 'Insecto de la plaga', '🦗', [0.8, 1.1, 0.9, 1.3], ['insecto'], ['plaga', 'mordisco', 'veneno'], 'C', 'S', { element: 'tierra', art: 'ciempies' }),
  E('bestia_colmillo', 'Bestia de colmillo', '🐺', [1.2, 1.3, 0.9, 1.4], ['bestia'], ['mordisco', 'zarpazo', 'aullido', 'tajo_sangriento'], 'B', 'S', { element: 'viento', art: 'lobo' }),
  E('grotesco', 'Grotesco de hierro', '🧌', [1.6, 1.3, 1.5, 0.6], ['gigante'], ['aplastar', 'coraza', 'terremoto'], 'B', 'S', { element: 'tierra', art: 'gigante' }),
  E('ninfa_agua', 'Ninfa del lago', '🧜', [0.8, 1.1, 0.7, 1.2], ['bestia'], ['torrente', 'curarse', 'escarcha'], 'D', 'B', { element: 'agua', art: 'naga' }),
  E('engendro_estelar', 'Engendro estelar', '🌌', [1.2, 1.4, 1, 1.2], ['estelar'], ['estelar', 'drenar', 'disipar'], 'B', 'S', { element: 'luz', art: 'portal', story: true }),
  // Humanos (solo en eventos: matones, asaltantes, sectarios, cazadores…)
  E('maton', 'Matón', '🧍', [1, 1, 0.9, 0.9], ['humano'], ['golpe', 'golpe', 'embestida', 'romper'], 'E', 'S', { story: true }),
  E('asaltante', 'Asaltante', '🥷', [0.9, 1.1, 0.8, 1.2], ['humano'], ['golpe', 'ejecutar', 'mordisco', 'tajo_sangriento'], 'E', 'S', { story: true }),
  E('sectario', 'Sectario', '🧎', [0.9, 1.15, 0.8, 1], ['humano', 'sombra'], ['maldicion', 'sombra', 'golpe', 'disipar', 'drenar'], 'E', 'S', { story: true }),
  E('cazador', 'Cazador', '🗡️', [1.1, 1.15, 1, 1.1], ['humano'], ['golpe', 'embestida', 'ejecutar', 'coraza', 'romper', 'tajo_sangriento'], 'E', 'S', { story: true }),
  E('luchador', 'Luchador', '🥊', [1.2, 1.1, 0.9, 1], ['humano'], ['golpe', 'aplastar', 'furia', 'romper'], 'E', 'S', { story: true }),
  E('guardia', 'Guardia', '💂', [1.1, 1, 1.2, 0.9], ['humano'], ['golpe', 'coraza', 'barrido', 'grito'], 'E', 'S', { story: true }),
];

export const BOSSES: EnemyDef[] = [
  E('jefe_goblin', 'Rey goblin', '👑', [3.5, 1.3, 1.1, 1], ['humanoide'], ['golpe', 'aullido', 'embestida', 'barrido', 'grito'], 'E', 'D', { boss: true, element: 'tierra' }),
  E('jefe_arana', 'Reina araña', '🕸️', [3.6, 1.3, 1, 1.2], ['bestia', 'veneno'], ['veneno', 'mordisco', 'curarse', 'veneno'], 'E', 'C', { boss: true, element: 'sombra' }),
  E('jefe_caballero', 'Caballero rojo', '🔴', [4, 1.4, 1.4, 1.1], ['nomuerto'], ['barrido', 'ejecutar', 'furia', 'golpe', 'romper'], 'D', 'B', { boss: true, shadow: 'sombra_caballero_rojo', element: 'fuego' }),
  E('jefe_orco', 'Señor de la guerra orco', '🪓', [4.2, 1.5, 1.2, 0.9], ['humanoide'], ['embestida', 'furia', 'barrido', 'aplastar', 'grito', 'romper'], 'C', 'B', { boss: true, shadow: 'sombra_orco', element: 'tierra' }),
  E('jefe_naga', 'Matriarca naga', '🐉', [4, 1.4, 1.1, 1.2], ['agua'], ['veneno', 'escarcha', 'curarse', 'zarpazo', 'disipar'], 'C', 'A', { boss: true, element: 'agua' }),
  E('jefe_hormiga', 'Rey hormiga', '🐜', [4.5, 1.7, 1.3, 1.4], ['insecto'], ['zarpazo', 'devastar', 'curarse', 'ejecutar', 'romper'], 'B', 'S', { boss: true, shadow: 'sombra_hormiga', element: 'viento' }),
  E('jefe_demonio', 'Barón demoníaco', '👿', [4.6, 1.7, 1.2, 1.1], ['demonio', 'fuego'], ['llamarada', 'devastar', 'maldicion', 'furia', 'drenar', 'disipar'], 'A', 'S', { boss: true, element: 'fuego' }),
  E('jefe_hielo', 'Reina de escarcha', '❄️', [4.4, 1.6, 1.3, 1], ['hielo'], ['escarcha', 'devastar', 'coraza', 'maldicion', 'disipar'], 'A', 'S', { boss: true, element: 'hielo' }),
  E('jefe_dragon', 'Dragón del cataclismo', '🐲', [5.2, 1.9, 1.5, 1.1], ['dragon', 'fuego'], ['llamarada', 'devastar', 'embestida', 'furia', 'romper'], 'S', 'S', { boss: true, element: 'fuego' }),
  E('jefe_lobo', 'Rey lobo de plata', '🐺', [3.4, 1.3, 1, 1.4], ['bestia'], ['mordisco', 'aullido', 'vendaval', 'tajo_sangriento'], 'E', 'C', { boss: true, element: 'viento', art: 'lobo' }),
  E('jefe_chaman', 'Gran chamán orco', '🔥', [3.8, 1.45, 1.1, 1], ['humanoide'], ['llamarada', 'maldicion', 'curarse', 'grito', 'disipar'], 'D', 'B', { boss: true, element: 'fuego', art: 'orco' }),
  E('jefe_salamandra', 'Señora del volcán', '🌋', [4.2, 1.55, 1.2, 1], ['bestia'], ['llamarada', 'devastar', 'coraza', 'mordisco'], 'C', 'A', { boss: true, element: 'fuego', art: 'naga' }),
  E('jefe_trueno', 'Señor del trueno', '⚡', [4.3, 1.6, 1.1, 1.5], ['bestia'], ['rayo', 'paralizar', 'devastar', 'embestida'], 'B', 'S', { boss: true, element: 'rayo', art: 'dragon' }),
  E('jefe_estatua', 'El Dios de piedra', '🗿', [4.8, 1.6, 1.6, 0.8], ['construccion'], ['aplastar', 'luz_sagrada', 'terremoto', 'coraza'], 'C', 'S', { boss: true, element: 'tierra', art: 'estatua' }),
  E('jefe_heraldo', 'Heraldo del Gobernante', '🕊️', [4.4, 1.6, 1.3, 1.2], ['estelar'], ['luz_sagrada', 'devastar', 'coraza', 'disipar'], 'B', 'S', { boss: true, element: 'luz', art: 'guardia' }),
  E('jefe_espectral', 'Rey de los espectros', '👁️', [4.5, 1.7, 1.1, 1.3], ['demonio'], ['sombra', 'drenar', 'maldicion', 'devastar', 'disipar'], 'A', 'S', { boss: true, element: 'sombra', art: 'demonio' }),
  E('jefe_reina_plaga', 'Reina de la plaga', '🦗', [4.4, 1.55, 1.2, 1.3], ['insecto'], ['plaga', 'zarpazo', 'curarse', 'ejecutar'], 'B', 'S', { boss: true, element: 'tierra', art: 'hormiga' }),
  E('heraldo_itarim', 'Heraldo de Itarim', '🌌', [5, 1.8, 1.3, 1.3], ['estelar'], ['estelar', 'devastar', 'disipar', 'drenar'], 'A', 'S', { boss: true, element: 'luz', art: 'portal', story: true }),
];

/** Jefe del Gran Portal (último día). */
export const FINAL_BOSS: EnemyDef = E(
  'gran_portal', 'Señor del Gran Portal', '🌀', [10, 2.35, 1.5, 1.1], ['demonio', 'sombra'],
  ['devastar', 'ejecutar', 'maldicion', 'furia', 'sombra', 'drenar', 'disipar', 'romper'], 'E', 'S', { boss: true, element: 'sombra' },
);

/** Guardián del examen de reevaluación. */
export const EXAM_GUARD: EnemyDef = E(
  'examinador', 'Guardián de la evaluación', '⚖️', [3, 1.2, 1.2, 1], ['construccion'], ['golpe', 'coraza', 'embestida', 'romper'], 'E', 'S', { boss: true },
);

/** Criaturas de la zona de castigo (misiones diarias). */
export const PUNISH_ENEMY: EnemyDef = E(
  'cienpies', 'Ciempiés gigante', '🐛', [1.1, 1.2, 0.9, 1.2], ['insecto', 'veneno'], ['veneno', 'mordisco'], 'E', 'S', { element: 'tierra' },
);

/** Todas las definiciones (búsqueda por id). */
export function enemyDef(id: string): EnemyDef | undefined {
  return [...ENEMIES, ...BOSSES, FINAL_BOSS, EXAM_GUARD, PUNISH_ENEMY].find((e) => e.id === id);
}

// ===================================================================
// Mecánicas de jefe
// ===================================================================

export interface BossKit {
  /** Llama esbirros al bajar de cada umbral de vida (fracción). */
  summon?: { at: number[]; def: string; n: number; text: string };
  /** Empieza el combate con escolta. */
  start?: { def: string; n: number };
  /** Inmune al daño mientras viva algún esbirro. */
  escort?: boolean;
  /** Cada N turnos refleja la magia durante un turno. */
  reflect?: number;
  /** Se cura con este elemento en vez de recibir daño. */
  absorb?: AffinityId;
  /** Ataque definitivo: se carga `charge` turnos cada `every` turnos. Romper su guardia lo interrumpe. */
  ultimate?: { name: string; text: string; every: number; charge: number; power: number; all?: boolean };
  /** Se enfurece (+ataque) cuando cae otro enemigo. */
  enrage?: boolean;
  /** Coraza: recibe menos daño (fracción) mientras conserve la guardia. */
  ward?: { cut: number; off: string; on: string };
}

export const BOSS_KITS: Record<string, BossKit> = {
  jefe_goblin: { summon: { at: [0.6], def: 'goblin', n: 2, text: 'llama a su tribu' } },
  jefe_arana: { summon: { at: [0.7, 0.35], def: 'arana', n: 2, text: 'hace eclosionar a sus crías' } },
  jefe_caballero: { ultimate: { name: 'Tajo carmesí', text: 'alza la espada envuelta en llamas rojas', every: 4, charge: 1, power: 2.4 }, enrage: true },
  jefe_orco: { start: { def: 'orco', n: 1 }, escort: true, summon: { at: [0.5], def: 'orco', n: 1, text: 'ruge y llegan refuerzos' } },
  jefe_chaman: { reflect: 3, summon: { at: [0.5], def: 'chaman_orco', n: 1, text: 'invoca a un discípulo' }, ultimate: { name: 'Lluvia de meteoros', text: 'reúne fuego del cielo', every: 5, charge: 2, power: 2.2, all: true } },
  jefe_naga: { absorb: 'agua', summon: { at: [0.5], def: 'naga', n: 2, text: 'llama a sus guardianas' } },
  jefe_hormiga: { ultimate: { name: 'Frenesí del rey', text: 'se prepara para despedazar', every: 4, charge: 1, power: 2.6 }, summon: { at: [0.66, 0.33], def: 'hormiga', n: 2, text: 'convoca a sus soldados' } },
  jefe_demonio: { absorb: 'fuego', ultimate: { name: 'Llamas blancas', text: 'concentra llamas blancas', every: 5, charge: 2, power: 2.6, all: true } },
  jefe_hielo: { absorb: 'hielo', reflect: 4, summon: { at: [0.5], def: 'elfo_hielo', n: 2, text: 'llama a los elfos de las nieves' } },
  jefe_dragon: { absorb: 'fuego', ultimate: { name: 'Aliento del cataclismo', text: 'inhala hasta que el aire arde', every: 4, charge: 2, power: 2.8, all: true }, enrage: true },
  jefe_lobo: { summon: { at: [0.6], def: 'lobo_colmillo', n: 2, text: 'aúlla a la manada' } },
  jefe_salamandra: { absorb: 'fuego', ultimate: { name: 'Erupción', text: 'el volcán tiembla', every: 5, charge: 2, power: 2.5, all: true } },
  jefe_trueno: { ultimate: { name: 'Juicio del trueno', text: 'el cielo se oscurece', every: 3, charge: 1, power: 2.1, all: true } },
  jefe_estatua: { start: { def: 'golem_piedra', n: 2 }, escort: true, ultimate: { name: 'Mandamiento', text: 'sus ojos se encienden: «Venerad a Dios»', every: 4, charge: 1, power: 2.6 } },
  jefe_heraldo: { reflect: 3, summon: { at: [0.66, 0.33], def: 'soldado_luz', n: 1, text: 'convoca a un soldado de luz' } },
  jefe_espectral: { summon: { at: [0.5], def: 'espectro_demoniaco', n: 2, text: 'abre una grieta al otro mundo' }, ultimate: { name: 'Transfiguración', text: 'su forma se retuerce', every: 5, charge: 2, power: 2.6, all: true } },
  jefe_reina_plaga: { summon: { at: [0.75, 0.4], def: 'insecto_plaga', n: 2, text: 'pone huevos que eclosionan' }, enrage: true },
  heraldo_itarim: { reflect: 4, ultimate: { name: 'Polvo de estrellas', text: 'las estrellas se apagan una a una', every: 3, charge: 1, power: 2.6, all: true } },
  gran_portal: { summon: { at: [0.75, 0.5, 0.25], def: '', n: 1, text: 'abre una grieta y llegan refuerzos' }, ultimate: { name: 'Colapso del portal', text: 'el portal entero se contrae', every: 4, charge: 2, power: 2.7, all: true }, enrage: true },
  soberano_sal: {
    ward: { cut: 0.5, off: 'La coraza de estática se apaga: ¡ahora!', on: 'La estática violeta vuelve a envolver al Soberano.' },
    ultimate: { name: 'Lanza de cristal', text: 'reúne la luz violeta de su corona', every: 4, charge: 1, power: 2, all: true },
  },
  centinela: { ultimate: { name: 'Pulso de fundición', text: 'el núcleo se pone al rojo', every: 4, charge: 1, power: 2 } },
  rival: { ultimate: { name: 'Autoridad', text: 'despliega todo su poder', every: 4, charge: 1, power: 2.6, all: true } },
};

// ===================================================================
// Afijos de élite
// ===================================================================

export const AFFIXES: Record<string, { name: string; icon: string; desc: string }> = {
  blindado: { name: 'Blindado', icon: '🛡', desc: 'Defensa muy alta y más guardia.' },
  veloz: { name: 'Veloz', icon: '💨', desc: 'Actúa antes que tú.' },
  vampirico: { name: 'Vampírico', icon: '🩸', desc: 'Se cura con el daño que hace.' },
  explosivo: { name: 'Explosivo', icon: '💥', desc: 'Estalla al morir.' },
  regenerador: { name: 'Regenerador', icon: '💚', desc: 'Recupera vida cada turno.' },
  inmune: { name: 'Inquebrantable', icon: '🧿', desc: 'Inmune a aturdir, congelar y paralizar.' },
  invocador: { name: 'Invocador', icon: '📯', desc: 'Llama refuerzos a media vida.' },
  espinoso: { name: 'Espinoso', icon: '🌵', desc: 'Devuelve parte del daño cuerpo a cuerpo.' },
  furioso: { name: 'Furioso', icon: '😡', desc: 'Pega mucho más por debajo de la mitad de vida.' },
};

// ===================================================================
// Cazadores enemigos (con clase y afinidad)
// ===================================================================

export const HUNTER_CLASS_SKILLS: Record<BaseClassId, string[]> = {
  guerrero: ['golpe', 'embestida', 'romper', 'coraza', 'barrido'],
  asesino: ['tajo_sangriento', 'ejecutar', 'golpe', 'sombra'],
  mago: ['disipar', 'maldicion', 'devastar'],
  sanador: ['curarse', 'coraza', 'golpe'],
  tirador: ['disparo', 'disparo', 'ejecutar'],
  invocador: ['invocar', 'golpe', 'maldicion'],
};

export const HUNTER_AFF_SKILL: Record<AffinityId, string> = {
  fuego: 'llamarada', agua: 'torrente', rayo: 'paralizar', tierra: 'terremoto', viento: 'vendaval', hielo: 'escarcha', luz: 'luz_sagrada', sombra: 'sombra',
};

export const HUNTER_ART: Record<BaseClassId, string> = {
  guerrero: 'cazador', asesino: 'asesino', mago: 'mago', sanador: 'sectario', tirador: 'asaltante', invocador: 'mago',
};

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
  demonio_legion: { id: 'demonio_legion', name: 'Demonio de la legión', icon: '😈', hp: 0.35, atk: 0.65, turns: 5, tags: ['fuego'], count: 2 },
  sombra_lobo: { id: 'sombra_lobo', name: 'Lobo de sombra', icon: '🐺', hp: 0.4, atk: 0.65, turns: 99, tags: ['sombra', 'bestia'] },
  sombra_tusk: { id: 'sombra_tusk', name: 'Tusk', icon: '🔮', hp: 0.5, atk: 0.9, turns: 99, tags: ['sombra', 'magico'] },
  sombra_kaisel: { id: 'sombra_kaisel', name: 'Kaisel', icon: '🐉', hp: 0.75, atk: 1.15, turns: 99, tags: ['sombra', 'viento'] },
  sombra_jima: { id: 'sombra_jima', name: 'Jima', icon: '🐍', hp: 0.6, atk: 0.8, turns: 99, tags: ['sombra', 'agua'], healer: 0.3 },
  sombra_insecto: { id: 'sombra_insecto', name: 'Soldado hormiga', icon: '🪲', hp: 0.45, atk: 0.7, turns: 99, tags: ['sombra', 'insecto'] },
};

/** Rangos de las sombras (como Igris y Beru en la obra): suben con las victorias. */
export const SHADOW_RANKS = [
  { name: 'Soldado', xp: 0 },
  { name: 'Élite', xp: 4 },
  { name: 'Caballero', xp: 12 },
  { name: 'General', xp: 25 },
  { name: 'Mariscal', xp: 45 },
];

export function shadowRank(xp: number): number {
  let r = 0;
  for (let i = 0; i < SHADOW_RANKS.length; i++) if (xp >= SHADOW_RANKS[i].xp) r = i;
  return r;
}

/** Sombra que se puede extraer de un enemigo (las que no tienen una propia, según su tipo). */
export function shadowFor(defId: string): string | null {
  const d = enemyDef(defId);
  if (!d) return null;
  if (d.shadow) return d.shadow;
  if (/chaman/.test(d.id)) return 'sombra_tusk';
  if (/wyvern|dragon|grifo/.test(d.id)) return 'sombra_kaisel';
  if (/naga|ninfa/.test(d.id)) return 'sombra_jima';
  if (/hormiga|insecto|arana|cienpies/.test(d.id) || d.tags.includes('insecto')) return 'sombra_insecto';
  if (/lobo|sabueso|bestia/.test(d.id) || d.tags.includes('bestia')) return 'sombra_lobo';
  if (d.tags.includes('nomuerto')) return 'sombra_esqueleto';
  if (d.tags.includes('humanoide')) return 'sombra_orco';
  return 'sombra_esqueleto';
}
