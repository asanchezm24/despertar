// Pacto de castigo (como el de Hades): en vez de una amenaza lineal, eliges qué
// modificadores aceptas. Cada rango de un modificador suma «calor»; ganar con
// el calor máximo permitido desbloquea más.

export interface PactDef {
  id: string;
  name: string;
  /** Texto de cada rango (índice 0 = rango 1). */
  ranks: string[];
  /** Calor por rango. */
  heat: number;
}

export const PACT: PactDef[] = [
  { id: 'nivel', name: 'Enemigos curtidos', heat: 1, ranks: ['Enemigos +1 nivel.', 'Enemigos +2 niveles.', 'Enemigos +3 niveles.'] },
  { id: 'vida', name: 'Carne dura', heat: 1, ranks: ['Enemigos +12 % de vida.', 'Enemigos +25 % de vida.'] },
  { id: 'afijos', name: 'Élites mutadas', heat: 1, ranks: ['Las élites traen afijos extra.'] },
  { id: 'escolta', name: 'Escolta del jefe', heat: 1, ranks: ['Los jefes de portal siempre vienen con escolta.'] },
  { id: 'descanso', name: 'Sueño ligero', heat: 1, ranks: ['La zona segura cura menos (22 % en vez de 35 %).'] },
  { id: 'caceria', name: 'Presa', heat: 2, ranks: ['La Cacería es segura y más agresiva.'] },
  { id: 'precios', name: 'Inflación', heat: 1, ranks: ['Tiendas y herrero un 25 % más caros.'] },
  { id: 'pociones', name: 'Racionamiento', heat: 2, ranks: ['Solo 1 poción por combate.'] },
  { id: 'soledad', name: 'Lobo solitario', heat: 2, ranks: ['Los compañeros permanentes no te acompañan a los portales de rango superior al tuyo.'] },
  { id: 'reloj', name: 'Cuenta atrás', heat: 3, ranks: ['El Gran Portal se abre el día 30.'] },
];

export const PACT_BY_ID: Record<string, PactDef> = Object.fromEntries(PACT.map((p) => [p.id, p]));

/** Calor máximo posible. */
export const PACT_MAX_HEAT = PACT.reduce((n, p) => n + p.heat * p.ranks.length, 0);

/** El pacto se guarda como ['nivel:2', 'pociones:1']. */
export function pactLevel(pact: string[] | undefined, id: string): number {
  const e = (pact ?? []).find((x) => x.split(':')[0] === id);
  return e ? Number(e.split(':')[1] ?? 1) : 0;
}

export function pactHeat(pact: string[] | undefined): number {
  return (pact ?? []).reduce((n, e) => {
    const [id, lv] = e.split(':');
    return n + (PACT_BY_ID[id]?.heat ?? 0) * Number(lv ?? 1);
  }, 0);
}

/** Equivalencia con la antigua Amenaza lineal (para runs guardadas). */
export function pactFromThreat(t: number): string[] {
  const p: string[] = [];
  const lv = (t >= 1 ? 1 : 0) + (t >= 5 ? 1 : 0) + (t >= 9 ? 1 : 0);
  if (lv) p.push(`nivel:${lv}`);
  if (t >= 2) p.push('afijos:1');
  if (t >= 3) p.push('escolta:1');
  if (t >= 4) p.push('descanso:1');
  if (t >= 6) p.push('caceria:1');
  if (t >= 7) p.push('precios:1');
  if (t >= 8) p.push('pociones:1');
  if (t >= 10) p.push('reloj:1');
  return p;
}
