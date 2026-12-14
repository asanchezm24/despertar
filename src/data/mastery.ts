// Camino de mejora de cada ataque. Cada habilidad mejora a su manera según lo que hace:
// nivel 1 (un efecto), nivel 2 (eliges entre dos ramas) y nivel 3 (un efecto final).
// Un grito no gana daño: debilita más tiempo; una cadena de rayos salta a más enemigos; etc.

import type { StatusApply, SkillDef } from './skills';
import { SKILLS } from './skills';

export interface MasteryFx {
  text: string;
  /** Bono de daño aditivo (0,1 = +10 %). */
  dmg?: number;
  /** + probabilidad de sus estados. */
  chance?: number;
  /** + turnos de sus estados. */
  turns?: number;
  /** − maná. */
  cost?: number;
  /** − recarga. */
  cooldown?: number;
  hits?: number;
  /** Salta a N enemigos más con la mitad de daño. */
  chain?: number;
  /** Probabilidad de aturdir 1 turno. */
  stun?: number;
  /** + curación (fracción). */
  heal?: number;
  /** + escudo (fracción). */
  shield?: number;
  /** + crítico (puntos). */
  crit?: number;
  /** Ignora el 40 % de la defensa. */
  pierce?: boolean;
  /** Guardia extra que quita por golpe. */
  guard?: number;
  /** Estado extra al acertar / al lanzarse sobre ti. */
  extra?: StatusApply;
  selfExtra?: StatusApply;
  /** Invocaciones: + turnos y + criaturas. */
  summonTurns?: number;
  summonCount?: number;
}

export interface MasteryPath {
  l1: MasteryFx;
  a: MasteryFx;
  b: MasteryFx;
  l3: MasteryFx;
}

/** Caminos hechos a mano para los ataques con más personalidad. */
const CUSTOM: Record<string, MasteryPath> = {
  grito: {
    l1: { text: 'La debilidad dura 1 turno más.', turns: 1 },
    a: { text: 'Además marca a todos (reciben +25 % de daño).', extra: { id: 'marca', chance: 0.6, turns: 2 } },
    b: { text: 'Además puede aturdirlos (20 %).', stun: 0.2 },
    l3: { text: 'Cuesta 3 de maná menos.', cost: 3 },
  },
  golpe_fuerte: {
    l1: { text: '+10 % de daño.', dmg: 0.1 },
    a: { text: 'Puede aturdir (20 %).', stun: 0.2 },
    b: { text: 'Quita 1 guardia más.', guard: 1 },
    l3: { text: '+15 % de crítico.', crit: 15 },
  },
  patada_baja: {
    l1: { text: '+15 % de probabilidad de aturdir.', chance: 0.15 },
    a: { text: 'Además debilita.', extra: { id: 'debil', chance: 0.6, turns: 2 } },
    b: { text: 'Además quita 1 guardia más.', guard: 1 },
    l3: { text: 'Cuesta 2 de maná menos.', cost: 2 },
  },
  atacar: {
    l1: { text: '+5 % de daño.', dmg: 0.05 },
    a: { text: '+10 % de crítico.', crit: 10 },
    b: { text: 'Quita 1 guardia más.', guard: 1 },
    l3: { text: '+10 % de daño.', dmg: 0.1 },
  },
  r_cadena: {
    l1: { text: 'Un salto más.', hits: 1 },
    a: { text: 'Cada salto puede paralizar (20 %).', extra: { id: 'paralizado', chance: 0.2, turns: 1 } },
    b: { text: 'Dos saltos más.', hits: 2 },
    l3: { text: 'Cuesta 3 de maná menos.', cost: 3 },
  },
  r_chispa: {
    l1: { text: 'Salta a otro enemigo (mitad de daño).', chain: 1 },
    a: { text: 'Puede paralizar (30 %).', extra: { id: 'paralizado', chance: 0.3, turns: 1 } },
    b: { text: 'Salta a un enemigo más.', chain: 1 },
    l3: { text: '+15 % de crítico.', crit: 15 },
  },
  h_lanza: {
    l1: { text: 'Añade escarcha (3 cargas = congelado).', extra: { id: 'escarcha', chance: 1, turns: 3 } },
    a: { text: '+15 % de probabilidad de congelar.', chance: 0.15 },
    b: { text: 'Quita 1 guardia más.', guard: 1 },
    l3: { text: '+15 % de daño.', dmg: 0.15 },
  },
  t_roca: {
    l1: { text: 'Quita 1 guardia más.', guard: 1 },
    a: { text: 'Puede aturdir (20 %).', stun: 0.2 },
    b: { text: 'El enraizamiento dura 1 turno más.', turns: 1 },
    l3: { text: '+15 % de daño.', dmg: 0.15 },
  },
  s_drenar: {
    l1: { text: '+10 % de daño.', dmg: 0.1 },
    a: { text: 'Además debilita.', extra: { id: 'debil', chance: 0.6, turns: 2 } },
    b: { text: 'Te da sigilo 1 turno.', selfExtra: { id: 'sigilo', chance: 1, turns: 1 } },
    l3: { text: 'Cuesta 2 de maná menos.', cost: 2 },
  },
  a_marca: {
    l1: { text: 'La marca dura 1 turno más.', turns: 1 },
    a: { text: 'Además hace sangrar.', extra: { id: 'sangrado', chance: 1, turns: 3, power: 0.25 } },
    b: { text: 'Te da sigilo 1 turno.', selfExtra: { id: 'sigilo', chance: 1, turns: 1 } },
    l3: { text: 'Cuesta 2 de maná menos.', cost: 2 },
  },
  i_sacrificio: {
    l1: { text: '+15 % de daño.', dmg: 0.15 },
    a: { text: 'Daña también a otro enemigo.', chain: 1 },
    b: { text: 'Te cura un 10 % al sacrificar.', heal: 0.1 },
    l3: { text: 'Quita 2 guardias más.', guard: 2 },
  },
};

function hasApply(s: SkillDef): boolean {
  return !!s.apply?.length;
}

/** Camino de mejora de un ataque (a mano o según su tipo). */
export function masteryPath(id: string): MasteryPath {
  if (CUSTOM[id]) return CUSTOM[id];
  const s = SKILLS[id];
  if (!s) return CUSTOM.atacar;
  const t = s.tags;
  if (s.summon) return {
    l1: { text: 'Tus invocaciones duran 2 turnos más.', summonTurns: 2 },
    a: { text: 'Invocas una criatura más.', summonCount: 1 },
    b: { text: 'Te da un escudo al invocar.', selfExtra: { id: 'escudo', chance: 1, turns: 2, power: 0.6 } },
    l3: { text: `Cuesta ${Math.min(3, s.cost)} de maná menos.`, cost: 3 },
  };
  if (s.heal || t.includes('curacion')) return {
    l1: { text: 'Cura un 15 % más.', heal: 0.15 },
    a: { text: 'Además da regeneración.', selfExtra: { id: 'regeneracion', chance: 1, turns: 2, power: 0.25 } },
    b: { text: 'Además da un pequeño escudo.', selfExtra: { id: 'escudo', chance: 1, turns: 2, power: 0.5 } },
    l3: { text: 'Cuesta 2 de maná menos.', cost: 2 },
  };
  if (s.shield) return {
    l1: { text: 'Escudo un 20 % mayor.', shield: 0.2 },
    a: { text: 'Además te fortalece.', selfExtra: { id: 'fortalecido', chance: 1, turns: 2 } },
    b: { text: 'Además provocas a los enemigos.', selfExtra: { id: 'provocar', chance: 1, turns: 2 } },
    l3: { text: s.cooldown ? 'Recarga 1 turno menos.' : 'Cuesta 2 de maná menos.', cooldown: 1, cost: 2 },
  };
  if (s.power <= 0 && s.target === 'self') return {
    l1: { text: 'Sus efectos duran 1 turno más.', turns: 1 },
    a: { text: 'Además te da escudo.', selfExtra: { id: 'escudo', chance: 1, turns: 2, power: 0.6 } },
    b: { text: 'Además te regenera.', selfExtra: { id: 'regeneracion', chance: 1, turns: 2, power: 0.25 } },
    l3: { text: 'Cuesta 2 de maná menos.', cost: 2 },
  };
  if (s.power < 0.7 && hasApply(s)) return {
    l1: { text: 'Sus efectos duran 1 turno más.', turns: 1 },
    a: { text: '+20 % de probabilidad de sus efectos.', chance: 0.2 },
    b: { text: 'Además marca (más daño recibido).', extra: { id: 'marca', chance: 0.5, turns: 2 } },
    l3: { text: 'Cuesta 2 de maná menos.', cost: 2 },
  };
  if (t.includes('rayo')) return {
    l1: { text: 'Salta a otro enemigo (mitad de daño).', chain: 1 },
    a: { text: 'Puede paralizar (25 %).', extra: { id: 'paralizado', chance: 0.25, turns: 1 } },
    b: { text: '+15 % de crítico.', crit: 15 },
    l3: { text: '+10 % de daño.', dmg: 0.1 },
  };
  if (t.includes('hielo')) return {
    l1: { text: 'Añade escarcha (3 cargas = congelado).', extra: { id: 'escarcha', chance: 1, turns: 3 } },
    a: { text: '+15 % de probabilidad de sus efectos.', chance: 0.15 },
    b: { text: 'Quita 1 guardia más.', guard: 1 },
    l3: { text: '+10 % de daño.', dmg: 0.1 },
  };
  if ((s.hits ?? 1) > 1) return {
    l1: { text: '+8 % de daño.', dmg: 0.08 },
    a: { text: 'Un golpe más.', hits: 1 },
    b: { text: 'Cada golpe puede hacer sangrar.', extra: { id: 'sangrado', chance: 0.2, turns: 2, power: 0.15 } },
    l3: { text: '+10 % de crítico.', crit: 10 },
  };
  if (s.target === 'all') return {
    l1: { text: '+8 % de daño.', dmg: 0.08 },
    a: { text: hasApply(s) ? '+15 % de probabilidad de sus efectos.' : 'Puede debilitar a todos.', chance: hasApply(s) ? 0.15 : 0, extra: hasApply(s) ? undefined : { id: 'debil', chance: 0.3, turns: 2 } },
    b: { text: 'Quita 1 guardia a cada uno.', guard: 1 },
    l3: { text: 'Cuesta 2 de maná menos.', cost: 2 },
  };
  if (s.power >= 1.6 || t.includes('critico')) return {
    l1: { text: '+10 % de daño.', dmg: 0.1 },
    a: { text: 'Ignora parte de la defensa.', pierce: true },
    b: { text: 'Quita 1 guardia más.', guard: 1 },
    l3: { text: '+15 % de crítico.', crit: 15 },
  };
  return {
    l1: { text: '+10 % de daño.', dmg: 0.1 },
    a: { text: hasApply(s) ? '+15 % de probabilidad de sus efectos.' : 'Puede aturdir (15 %).', chance: hasApply(s) ? 0.15 : 0, stun: hasApply(s) ? 0 : 0.15 },
    b: { text: 'Quita 1 guardia más.', guard: 1 },
    l3: { text: '+10 % de crítico.', crit: 10 },
  };
}

/** Efectos activos según el nivel de maestría y la rama elegida. */
export function activeMastery(id: string, level: number, branch: number | undefined): MasteryFx[] {
  const p = masteryPath(id);
  const out: MasteryFx[] = [];
  if (level >= 1) out.push(p.l1);
  if (level >= 2 && branch !== undefined) out.push(branch === 1 ? p.b : p.a);
  if (level >= 3) out.push(p.l3);
  return out;
}

/** Suma de los efectos numéricos. */
export function sumMastery(list: MasteryFx[]): Required<Pick<MasteryFx, 'dmg' | 'chance' | 'turns' | 'cost' | 'cooldown' | 'hits' | 'chain' | 'stun' | 'heal' | 'shield' | 'crit' | 'guard' | 'summonTurns' | 'summonCount'>> & { pierce: boolean; extra: StatusApply[]; selfExtra: StatusApply[] } {
  const r = { dmg: 0, chance: 0, turns: 0, cost: 0, cooldown: 0, hits: 0, chain: 0, stun: 0, heal: 0, shield: 0, crit: 0, guard: 0, summonTurns: 0, summonCount: 0, pierce: false, extra: [] as StatusApply[], selfExtra: [] as StatusApply[] };
  for (const f of list) {
    r.dmg += f.dmg ?? 0;
    r.chance += f.chance ?? 0;
    r.turns += f.turns ?? 0;
    r.cost += f.cost ?? 0;
    r.cooldown += f.cooldown ?? 0;
    r.hits += f.hits ?? 0;
    r.chain += f.chain ?? 0;
    r.stun += f.stun ?? 0;
    r.heal += f.heal ?? 0;
    r.shield += f.shield ?? 0;
    r.crit += f.crit ?? 0;
    r.guard += f.guard ?? 0;
    r.summonTurns += f.summonTurns ?? 0;
    r.summonCount += f.summonCount ?? 0;
    if (f.pierce) r.pierce = true;
    if (f.extra) r.extra.push(f.extra);
    if (f.selfExtra) r.selfExtra.push(f.selfExtra);
  }
  return r;
}
