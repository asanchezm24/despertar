// Desafío semanal: reglas fijas iguales para todos durante una semana (semilla fija).

export interface WeeklyRule {
  id: string;
  name: string;
  desc: string;
}

export const WEEKLY_RULES: WeeklyRule[] = [
  { id: 'cristal', name: 'Cañón de cristal', desc: 'Haces +35 % de daño, pero tienes −30 % de vida máxima.' },
  { id: 'avaricia', name: 'Fiebre del oro', desc: 'Ganas el doble de oro, pero las tiendas cuestan el doble.' },
  { id: 'veloz', name: 'Carrera contra el reloj', desc: 'El Gran Portal se abre el día 32, pero empiezas con +3 en todos los atributos.' },
  { id: 'sombras', name: 'Noche eterna', desc: 'Empiezas con la marca del Monarca de las Sombras: puedes extraer sombras desde el principio.' },
  { id: 'elemental', name: 'Tormenta elemental', desc: 'Todos tus golpes eficaces hacen +40 %, los que resisten −40 %.' },
  { id: 'hermandad', name: 'Hermandad', desc: 'Tus compañeros hacen +25 % de daño. Tú haces −10 %.' },
];

/** Semana ISO aproximada: «2026-S51». */
export function weekId(d = new Date()): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const w = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return `${y}-S${String(w).padStart(2, '0')}`;
}

export function weeklyRule(week: string): WeeklyRule {
  const h = [...week].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 11);
  return WEEKLY_RULES[h % WEEKLY_RULES.length];
}
