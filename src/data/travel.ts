// Viajes: destinos con portales propios, más difíciles y con mejor botín, y eventos especiales.
// El viaje dura varios días; mientras estás fuera sigues jugando días allí.

import type { Rank } from '../core/types';

export interface Destination {
  id: string;
  name: string;
  icon: string;
  /** Días que pasas allí (más el de ida). */
  stay: number;
  /** Rango mínimo para que te inviten. */
  minRank: Rank;
  /** Temáticas locales (THEMES con local = id). */
  themes: string[];
  /** Niveles extra de los enemigos locales. */
  levelBonus: number;
  desc: string;
  /** Quién te recibe (personaje de la serie o inventado). */
  host: string;
}

export const DESTINATIONS: Destination[] = [
  { id: 'eeuu', name: 'Estados Unidos', icon: '🗽', stay: 4, minRank: 'C', themes: ['ny_subterraneo', 'castillo_demonio'], levelBonus: 3, host: 'Thomas Andre y el gremio Scavenger', desc: 'Nueva York: gigantes de hierro bajo el metro y la élite de los cazadores nacionales.' },
  { id: 'china', name: 'China', icon: '🏯', stay: 3, minRank: 'C', themes: ['gran_muralla', 'volcan'], levelBonus: 2, host: 'Liu Zhigang', desc: 'Pekín y la Gran Muralla: bestias que bajan del norte.' },
  { id: 'japon', name: 'Japón', icon: '🗾', stay: 3, minRank: 'B', themes: ['monte_fuji', 'tundra'], levelBonus: 3, host: 'Goto Ryuji', desc: 'Tokio y el Fuji: gigantes que bajan de la montaña.' },
  { id: 'europa', name: 'Europa', icon: '🏰', stay: 3, minRank: 'D', themes: ['catedral', 'cripta'], levelBonus: 1, host: 'Élodie Marchand, de la Orden de París', desc: 'París: portales dentro de iglesias, no-muertos y caballeros malditos.' },
  { id: 'jeju', name: 'Isla de Jeju', icon: '🏝️', stay: 3, minRank: 'B', themes: ['jeju', 'nido'], levelBonus: 4, host: 'la Asociación de Cazadores de Corea', desc: 'La gran incursión de Jeju: recuperar la isla de las hormigas.' },
];

export const DEST_BY_ID: Record<string, Destination> = Object.fromEntries(DESTINATIONS.map((d) => [d.id, d]));
