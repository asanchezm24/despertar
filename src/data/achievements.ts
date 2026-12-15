// Logros: cada uno desbloquea una insignia (bonus de inicio a elegir al crear el personaje).

import type { Game } from '../core/game';
import { isHiddenClass } from './classes';

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  /** Insignia que desbloquea. */
  insignia: string;
  insigniaDesc: string;
  check(g: Game, result: 'win' | 'lose'): boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'victoria', name: 'Superviviente', desc: 'Gana una run.', insignia: 'Veterano', insigniaDesc: '+1 en todos los atributos al empezar.', check: (_g, r) => r === 'win' },
  { id: 'oculta', name: 'Elegido', desc: 'Consigue una clase oculta.', insignia: 'Presentimiento', insigniaDesc: 'Empiezas con la pista de una clase oculta al azar.', check: (g) => isHiddenClass(g.p.classId) },
  { id: 'sombras', name: 'General de las sombras', desc: 'Ten 5 sombras a la vez.', insignia: 'Marca de la sombra', insigniaDesc: 'Empiezas con la marca del Monarca de las Sombras (puedes extraer desde el principio).', check: (g) => g.p.shadows.length >= 5 },
  { id: 'fusiones', name: 'Alquimista', desc: 'Descubre 12 fusiones.', insignia: 'Libro de recetas', insigniaDesc: 'Empiezas con una fusión revelada.', check: (g) => g.meta.recipes.length >= 12 },
  { id: 'duo', name: 'Amigo de todos', desc: 'Consigue una bendición doble.', insignia: 'Carisma', insigniaDesc: 'Empiezas con +15 de relación con 3 personajes.', check: (g) => (g.p.blessings ?? []).some((b) => b.startsWith('d_')) },
  { id: 'rico', name: 'Magnate', desc: 'Termina una run con 3000 de oro.', insignia: 'Inversor', insigniaDesc: 'Empiezas con 300 de oro.', check: (g) => g.p.gold >= 3000 },
  { id: 'virtud', name: 'Temple de acero', desc: 'Consigue una virtud por estrés.', insignia: 'Templanza', insigniaDesc: 'El estrés sube un 25 % menos.', check: (g) => !!g.run.timeline?.some((t) => t.text.startsWith('Virtud')) },
  { id: 'calor', name: 'Pactista', desc: 'Gana una run con 5 o más de calor.', insignia: 'Sello del pacto', insigniaDesc: '+10 % de oro (para pagar el pacto).', check: (g, r) => r === 'win' && (g.run.threat ?? 0) >= 5 },
  { id: 'semanal', name: 'Campeón de la semana', desc: 'Gana un desafío semanal.', insignia: 'Laurel', insigniaDesc: '+1 poción de vida media al empezar.', check: (g, r) => r === 'win' && !!g.run.weekly },
  { id: 'forja', name: 'Herrero de guerra', desc: 'Forja un arma con técnica propia.', insignia: 'Martillo', insigniaDesc: 'Empiezas con un núcleo de jefe.', check: (g) => !!g.run.timeline?.some((t) => t.text.startsWith('Forjas')) },
];

export const ACH_BY_ID: Record<string, AchievementDef> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
