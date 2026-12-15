// Estrés del cazador (como en Darkest Dungeon): sube con los portales duros, las
// bajas y las huidas. A 100 llega una crisis: casi siempre un rasgo negativo
// temporal, a veces una virtud. Se baja descansando en casa y con el paso de los días.

export interface TraitDef {
  name: string;
  desc: string;
  good?: boolean;
}

export const TRAITS: Record<string, TraitDef> = {
  temblor: { name: 'Manos temblorosas', desc: 'Haces un 10 % menos de daño.' },
  fragil: { name: 'Nervios rotos', desc: 'Recibes un 12 % más de daño.' },
  agotado: { name: 'Agotamiento', desc: 'Un 15 % menos de maná máximo.' },
  paranoia: { name: 'Paranoia', desc: 'Pierdes el 8 % de evasión.' },
  firme: { name: 'Voluntad de hierro', desc: 'Recibes un 10 % menos de daño.', good: true },
  foco: { name: 'Concentración absoluta', desc: 'Haces un 10 % más de daño.', good: true },
};

export const BAD_TRAITS = ['temblor', 'fragil', 'agotado', 'paranoia'];
export const GOOD_TRAITS = ['firme', 'foco'];
/** Días que dura un rasgo. */
export const TRAIT_DAYS = 6;
