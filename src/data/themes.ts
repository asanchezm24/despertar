// Portales temáticos: cada uno tiene su ecosistema, su afinidad dominante y sus jefes.
// El portal muestra su temática antes de entrar, así puedes evitar el que va contra tu afinidad.

import type { AffinityId, Rank } from '../core/types';

export interface ThemeDef {
  id: string;
  name: string;
  icon: string;
  /** Afinidad dominante del portal (la mayoría de sus enemigos). */
  element: AffinityId;
  /** Enemigos normales del portal (se filtran por rango). */
  enemies: string[];
  /** Jefes posibles. */
  bosses: string[];
  minRank: Rank;
  maxRank: Rank;
  /** Solo aparece en estos destinos de viaje (sin = en casa). */
  local?: string;
  desc: string;
}

export const THEMES: ThemeDef[] = [
  { id: 'cueva_goblin', name: 'Cueva de los goblins', icon: '🪨', element: 'tierra', enemies: ['goblin', 'rata_gigante', 'slime', 'lobo_colmillo'], bosses: ['jefe_goblin'], minRank: 'E', maxRank: 'D', desc: 'Túneles húmedos llenos de goblins.' },
  { id: 'bosque_lobos', name: 'Bosque de los lobos', icon: '🌲', element: 'viento', enemies: ['lobo_colmillo', 'grifo', 'arana', 'goblin'], bosses: ['jefe_lobo', 'jefe_arana'], minRank: 'E', maxRank: 'C', desc: 'Un bosque donde el viento aúlla.' },
  { id: 'cripta', name: 'Cripta olvidada', icon: '⚰️', element: 'sombra', enemies: ['esqueleto', 'arana', 'espectro_cripta', 'caballero_maldito', 'mago_oscuro'], bosses: ['jefe_arana', 'jefe_caballero'], minRank: 'E', maxRank: 'B', desc: 'No-muertos y telarañas. La luz brilla aquí.' },
  { id: 'lago', name: 'Lago sumergido', icon: '🌊', element: 'agua', enemies: ['slime', 'naga', 'ninfa_agua', 'rata_gigante'], bosses: ['jefe_naga'], minRank: 'D', maxRank: 'B', desc: 'Un templo inundado de nagas.' },
  { id: 'fortaleza_orca', name: 'Fortaleza orca', icon: '🏰', element: 'fuego', enemies: ['orco', 'chaman_orco', 'lobo_infernal', 'goblin'], bosses: ['jefe_orco', 'jefe_chaman'], minRank: 'D', maxRank: 'B', desc: 'Hordas de orcos y sus chamanes de fuego.' },
  { id: 'templo', name: 'Templo de piedra', icon: '🗿', element: 'tierra', enemies: ['golem_piedra', 'esqueleto', 'insecto_plaga', 'soldado_luz'], bosses: ['jefe_estatua'], minRank: 'C', maxRank: 'S', desc: 'Estatuas que se mueven. Algunos no salen.' },
  { id: 'volcan', name: 'Corazón del volcán', icon: '🌋', element: 'fuego', enemies: ['salamandra', 'lobo_infernal', 'demonio', 'golem_piedra'], bosses: ['jefe_salamandra', 'jefe_demonio'], minRank: 'C', maxRank: 'S', desc: 'Calor insoportable. El agua es tu aliada.' },
  { id: 'tundra', name: 'Tundra eterna', icon: '❄️', element: 'hielo', enemies: ['yeti', 'gigante_hielo', 'elfo_hielo', 'lobo_colmillo'], bosses: ['jefe_hielo'], minRank: 'C', maxRank: 'S', desc: 'Hielo y elfos de las nieves.' },
  { id: 'nido', name: 'Nido de la reina', icon: '🐜', element: 'viento', enemies: ['hormiga', 'hormiga_alada', 'insecto_plaga', 'arana'], bosses: ['jefe_hormiga', 'jefe_reina_plaga'], minRank: 'B', maxRank: 'S', desc: 'La colmena que devoró una isla.' },
  { id: 'castillo_demonio', name: 'Castillo del demonio', icon: '🏯', element: 'sombra', enemies: ['demonio', 'espectro_demoniaco', 'mago_oscuro', 'caballero_maldito', 'elfo_oscuro'], bosses: ['jefe_demonio', 'jefe_espectral'], minRank: 'B', maxRank: 'S', desc: 'Un castillo que sube hasta el infierno.' },
  { id: 'cielo_tormenta', name: 'Cielo de tormenta', icon: '⛈️', element: 'rayo', enemies: ['ave_trueno', 'grifo', 'wyvern', 'golem_piedra'], bosses: ['jefe_trueno'], minRank: 'C', maxRank: 'S', desc: 'Islas flotantes entre rayos.' },
  { id: 'santuario_luz', name: 'Santuario radiante', icon: '🕊️', element: 'luz', enemies: ['soldado_luz', 'golem_piedra', 'grifo', 'ninfa_agua'], bosses: ['jefe_heraldo'], minRank: 'B', maxRank: 'S', desc: 'Soldados de los Gobernantes. La sombra los quiebra.' },
  { id: 'guarida_dragon', name: 'Guarida del dragón', icon: '🐉', element: 'fuego', enemies: ['wyvern', 'salamandra', 'demonio', 'gigante_hielo'], bosses: ['jefe_dragon'], minRank: 'A', maxRank: 'S', desc: 'Lo que dejó el Monarca de la Destrucción.' },
  // Locales de los viajes
  { id: 'jeju', name: 'Isla de Jeju', icon: '🏝️', element: 'viento', enemies: ['hormiga', 'hormiga_alada', 'insecto_plaga'], bosses: ['jefe_hormiga'], minRank: 'B', maxRank: 'S', local: 'jeju', desc: 'La isla perdida en manos de las hormigas.' },
  { id: 'ny_subterraneo', name: 'Metro de Nueva York', icon: '🚇', element: 'tierra', enemies: ['grotesco', 'orco', 'golem_piedra', 'rata_gigante'], bosses: ['jefe_orco', 'jefe_estatua'], minRank: 'C', maxRank: 'S', local: 'eeuu', desc: 'Gigantes de hierro bajo Manhattan.' },
  { id: 'gran_muralla', name: 'Paso de la Gran Muralla', icon: '🧱', element: 'fuego', enemies: ['bestia_colmillo', 'orco', 'chaman_orco', 'demonio'], bosses: ['jefe_chaman', 'jefe_demonio'], minRank: 'C', maxRank: 'S', local: 'china', desc: 'Bestias que vienen del norte.' },
  { id: 'catedral', name: 'Catedral profanada', icon: '⛪', element: 'sombra', enemies: ['espectro_cripta', 'caballero_maldito', 'espectro_demoniaco', 'esqueleto'], bosses: ['jefe_espectral', 'jefe_caballero'], minRank: 'C', maxRank: 'S', local: 'europa', desc: 'Un portal dentro de una iglesia de París.' },
  { id: 'monte_fuji', name: 'Ladera del Fuji', icon: '🗻', element: 'tierra', enemies: ['grotesco', 'gigante_hielo', 'bestia_colmillo', 'golem_piedra'], bosses: ['jefe_estatua', 'jefe_hielo'], minRank: 'B', maxRank: 'S', local: 'japon', desc: 'Gigantes que bajan de la montaña.' },
];

export const THEME_BY_ID: Record<string, ThemeDef> = Object.fromEntries(THEMES.map((t) => [t.id, t]));
