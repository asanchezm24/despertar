import type { BaseClassId, StatKey, Stats } from '../core/types';

export interface ClassDef {
  id: string;
  name: string;
  kind: 'base' | 'hibrida' | 'legendaria' | 'oculta';
  icon: string;
  desc: string;
  /** Reparto de los puntos de stat al subir de nivel (suman 1). */
  growth: Partial<Record<StatKey, number>>;
  /** Pools de habilidades a los que tiene acceso (ids de clase). */
  pools: string[];
  /** Habilidades que obtiene al conseguir la clase. */
  grants: string[];
  parents?: BaseClassId[];
  /** Pasiva de clase interpretada por el motor. */
  passive?: string;
  passiveText?: string;
}

export const CLASSES: Record<string, ClassDef> = {
  guerrero: {
    id: 'guerrero', name: 'Guerrero', kind: 'base', icon: '🛡️',
    desc: 'Tanque y daño cuerpo a cuerpo. Aguanta lo que otros no pueden.',
    growth: { fue: 0.35, vit: 0.4, agi: 0.1, per: 0.1, int: 0.05 },
    pools: ['guerrero'], grants: ['g_tajo'],
    passive: 'aguante', passiveText: '+15 % de vida máxima.',
  },
  asesino: {
    id: 'asesino', name: 'Asesino', kind: 'base', icon: '🗡️',
    desc: 'Críticos, sangrado y sigilo. Mata antes de que le vean.',
    growth: { agi: 0.45, fue: 0.25, per: 0.15, vit: 0.1, int: 0.05 },
    pools: ['asesino'], grants: ['a_punalada'],
    passive: 'letal', passiveText: '+10 % de probabilidad de crítico.',
  },
  mago: {
    id: 'mago', name: 'Mago', kind: 'base', icon: '🔮',
    desc: 'Hechizos de tus afinidades, daño en área.',
    growth: { int: 0.5, per: 0.15, vit: 0.15, agi: 0.1, fue: 0.1 },
    pools: ['mago'], grants: ['m_misil'],
    passive: 'arcano', passiveText: 'Las habilidades de afinidad hacen +20 % de daño.',
  },
  sanador: {
    id: 'sanador', name: 'Sanador', kind: 'base', icon: '✚',
    desc: 'Cura, protege y purifica. Nadie muere a su lado.',
    growth: { int: 0.35, vit: 0.3, per: 0.15, agi: 0.1, fue: 0.1 },
    pools: ['sanador'], grants: ['s_curar'],
    passive: 'gracia', passiveText: 'Tus curaciones son un 25 % más fuertes.',
  },
  tirador: {
    id: 'tirador', name: 'Tirador', kind: 'base', icon: '🏹',
    desc: 'Daño a distancia, marcas y trampas.',
    growth: { agi: 0.35, per: 0.3, fue: 0.15, vit: 0.1, int: 0.1 },
    pools: ['tirador'], grants: ['t_disparo'],
    passive: 'ojo', passiveText: '+15 % de daño contra enemigos marcados.',
  },
  invocador: {
    id: 'invocador', name: 'Invocador', kind: 'base', icon: '👁️',
    desc: 'Lucha con criaturas aliadas que invoca.',
    growth: { int: 0.35, per: 0.3, vit: 0.15, agi: 0.1, fue: 0.1 },
    pools: ['invocador'], grants: ['i_lobo'],
    passive: 'vinculo', passiveText: 'Tus invocaciones tienen +25 % de vida.',
  },

  // ===== Híbridas (fusión de clases, muy raras) =====
  espectros: {
    id: 'espectros', name: 'Señor de los Espectros', kind: 'hibrida', icon: '👻', parents: ['asesino', 'invocador'],
    desc: 'Invoca espectros que atacan desde las sombras.',
    growth: { agi: 0.3, int: 0.3, per: 0.2, fue: 0.1, vit: 0.1 },
    pools: ['asesino', 'invocador', 'espectros'], grants: ['h_espectro', 'a_punalada'],
    passive: 'espectral', passiveText: 'Tus invocaciones aplican sangrado.',
  },
  paladin: {
    id: 'paladin', name: 'Paladín del Juramento', kind: 'hibrida', icon: '⚜️', parents: ['guerrero', 'sanador'],
    desc: 'Escudo y fe: cada golpe que recibe cura a su grupo.',
    growth: { vit: 0.35, fue: 0.25, int: 0.25, per: 0.1, agi: 0.05 },
    pools: ['guerrero', 'sanador', 'paladin'], grants: ['h_juramento', 'g_tajo'],
    passive: 'juramento', passiveText: 'Al recibir daño, curas un 5 % a tu grupo.',
  },
  arcano: {
    id: 'arcano', name: 'Arquero Arcano', kind: 'hibrida', icon: '🎯', parents: ['mago', 'tirador'],
    desc: 'Flechas cargadas con sus afinidades.',
    growth: { agi: 0.3, int: 0.3, per: 0.25, vit: 0.1, fue: 0.05 },
    pools: ['mago', 'tirador', 'arcano'], grants: ['h_flecha_arcana', 't_disparo'],
    passive: 'flecha_elemental', passiveText: 'Tus disparos llevan tu afinidad principal.',
  },
  danzarin: {
    id: 'danzarin', name: 'Danzarín de Hojas', kind: 'hibrida', icon: '⚔️', parents: ['guerrero', 'asesino'],
    desc: 'Combos interminables de dos espadas.',
    growth: { fue: 0.3, agi: 0.35, vit: 0.2, per: 0.1, int: 0.05 },
    pools: ['guerrero', 'asesino', 'danzarin'], grants: ['h_danza', 'a_punalada'],
    passive: 'combo', passiveText: 'Cada habilidad seguida aumenta tu daño un 10 % (máx. 50 %).',
  },
  pastor: {
    id: 'pastor', name: 'Pastor de Almas', kind: 'hibrida', icon: '🕯️', parents: ['sanador', 'invocador'],
    desc: 'Guía a las almas caídas para que luchen por él.',
    growth: { int: 0.4, per: 0.25, vit: 0.25, agi: 0.05, fue: 0.05 },
    pools: ['sanador', 'invocador', 'pastor'], grants: ['h_almas', 's_curar'],
    passive: 'almas', passiveText: 'Cada enemigo que muere cura a tu grupo.',
  },
  runico: {
    id: 'runico', name: 'Caballero Rúnico', kind: 'hibrida', icon: '🔱', parents: ['mago', 'guerrero'],
    desc: 'Graba runas en su espada y su armadura.',
    growth: { fue: 0.3, int: 0.3, vit: 0.25, agi: 0.1, per: 0.05 },
    pools: ['mago', 'guerrero', 'runico'], grants: ['h_runa', 'g_tajo'],
    passive: 'runas', passiveText: 'Tus ataques físicos añaden daño mágico.',
  },
  acechador: {
    id: 'acechador', name: 'Acechador Nocturno', kind: 'hibrida', icon: '🌒', parents: ['asesino', 'tirador'],
    desc: 'Dispara desde la oscuridad sin ser visto.',
    growth: { agi: 0.45, per: 0.3, fue: 0.15, vit: 0.05, int: 0.05 },
    pools: ['asesino', 'tirador', 'acechador'], grants: ['h_acecho', 't_disparo'],
    passive: 'acecho', passiveText: 'Empiezas cada combate en sigilo.',
  },
  bestias: {
    id: 'bestias', name: 'Domador de Bestias', kind: 'hibrida', icon: '🐺', parents: ['guerrero', 'invocador'],
    desc: 'Lucha codo a codo con sus bestias.',
    growth: { fue: 0.3, vit: 0.3, per: 0.2, int: 0.15, agi: 0.05 },
    pools: ['guerrero', 'invocador', 'bestias'], grants: ['h_manada', 'i_lobo'],
    passive: 'manada', passiveText: 'Tus invocaciones hacen +30 % de daño.',
  },
  avatar: {
    id: 'avatar', name: 'Avatar del Sistema', kind: 'legendaria', icon: '💠',
    desc: 'Fusión de tres caminos. El sistema mismo lucha contigo.',
    growth: { fue: 0.2, agi: 0.2, int: 0.2, vit: 0.2, per: 0.2 },
    pools: ['guerrero', 'asesino', 'mago', 'sanador', 'tirador', 'invocador', 'avatar'],
    grants: ['h_avatar'],
    passive: 'avatar', passiveText: '+20 % a todo. Aprendes de todas las clases.',
  },

  // ===== Ocultas (cadenas de eventos) =====
  nigromante: {
    id: 'nigromante', name: 'Nigromante', kind: 'oculta', icon: '💀',
    desc: 'Clase oculta. Levanta a los caídos como soldados.',
    growth: { int: 0.35, per: 0.25, agi: 0.2, vit: 0.1, fue: 0.1 },
    pools: ['invocador', 'asesino', 'nigromante'], grants: ['n_levantar', 'n_drenar'],
    passive: 'muerte', passiveText: 'Los enemigos derrotados pueden levantarse como aliados temporales.',
  },
  sombras: {
    id: 'sombras', name: 'Monarca de las Sombras', kind: 'oculta', icon: '👑',
    desc: 'Clase oculta suprema. Extrae las sombras de sus enemigos y las convierte en su ejército.',
    growth: { fue: 0.25, agi: 0.25, int: 0.25, per: 0.15, vit: 0.1 },
    pools: ['asesino', 'invocador', 'nigromante', 'sombras'], grants: ['sm_extraccion', 'sm_dominio'],
    passive: 'ejercito', passiveText: 'Tus sombras extraídas luchan en cada combate.',
  },
  // ===== v5: clases ocultas de Monarcas, Gobernantes, Itarim y rangos S =====
  llamas_blancas: {
    id: 'llamas_blancas', name: 'Monarca de las Llamas Blancas', kind: 'oculta', icon: '🔥',
    desc: 'El poder de Baran, rey de los demonios. Fuego blanco que paraliza como el rayo.',
    growth: { int: 0.3, fue: 0.25, agi: 0.2, per: 0.15, vit: 0.1 },
    pools: ['mago', 'guerrero', 'llamas_blancas'], grants: ['ob_llama_blanca', 'ob_legion'],
    passive: 'llamas_blancas', passiveText: 'Tus ataques de fuego y rayo hacen +25 % de daño y la quemadura también paraliza a veces.',
  },
  frio_eterno: {
    id: 'frio_eterno', name: 'Monarca del Frío Eterno', kind: 'oculta', icon: '❄️',
    desc: 'El poder del Rey de los elfos de las nieves. El invierno que nunca acaba.',
    growth: { int: 0.4, per: 0.2, vit: 0.2, agi: 0.1, fue: 0.1 },
    pools: ['mago', 'frio_eterno'], grants: ['oi_invierno', 'oi_prision'],
    passive: 'frio_eterno', passiveText: 'Los enemigos congelados reciben +40 % de daño y la escarcha congela con 2 cargas.',
  },
  colmillos: {
    id: 'colmillos', name: 'Monarca de los Colmillos', kind: 'oculta', icon: '🐺',
    desc: 'El poder de Rakan, rey de las bestias. Garras más rápidas que la vista.',
    growth: { agi: 0.4, fue: 0.3, vit: 0.15, per: 0.1, int: 0.05 },
    pools: ['asesino', 'guerrero', 'colmillos'], grants: ['oc_garras', 'oc_aullido'],
    passive: 'colmillos', passiveText: 'Cada crítico te da 1 de Impulso y +10 % de crítico.',
  },
  plaga: {
    id: 'plaga', name: 'Reina de la Plaga', kind: 'oculta', icon: '🦟',
    desc: 'El poder de Querehsha, reina de los insectos. Enjambres y venenos que no perdonan.',
    growth: { int: 0.3, per: 0.3, agi: 0.2, vit: 0.15, fue: 0.05 },
    pools: ['invocador', 'asesino', 'plaga'], grants: ['op_plaga', 'op_enjambre'],
    passive: 'plaga', passiveText: 'Los enemigos envenenados reciben +25 % de daño y el veneno te cura.',
  },
  fragmento: {
    id: 'fragmento', name: 'Portador del Fragmento', kind: 'oculta', icon: '✨',
    desc: 'Un Gobernante te ha elegido como recipiente. Su luz protege a los tuyos.',
    growth: { int: 0.3, vit: 0.3, per: 0.2, fue: 0.1, agi: 0.1 },
    pools: ['sanador', 'mago', 'fragmento'], grants: ['of_lanza', 'of_resurreccion'],
    passive: 'fragmento', passiveText: 'Tu grupo recibe un 20 % menos de daño. Contra no-muertos, demonios y estelares haces +25 %.',
  },
  estelar: {
    id: 'estelar', name: 'Heraldo Estelar', kind: 'oculta', icon: '🌌',
    desc: 'Has bebido demasiado polvo estelar. Itarim te ha hecho uno de los suyos.',
    growth: { int: 0.3, fue: 0.3, agi: 0.2, per: 0.2 },
    pools: ['mago', 'asesino', 'estelar'], grants: ['oe_lluvia', 'oe_vacio'],
    passive: 'estelar', passiveText: 'El polvo estelar te da el doble de daño (+12 % por dosis), pero cada combate te cuesta un 3 % de vida.',
  },
  coloso: {
    id: 'coloso', name: 'Coloso', kind: 'oculta', icon: '🗿',
    desc: 'El camino de Thomas Andre, el Goliat. Un cuerpo que ningún monstruo puede tumbar.',
    growth: { vit: 0.4, fue: 0.4, per: 0.1, agi: 0.05, int: 0.05 },
    pools: ['guerrero', 'coloso'], grants: ['ok_puno', 'ok_gigante'],
    passive: 'coloso', passiveText: '+30 % de vida máxima y recibes un 15 % menos de daño.',
  },
};

/** Clases ocultas (cadenas de eventos; sacrifican el despertar). */
export function isHiddenClass(id: string | null): boolean {
  return !!id && CLASSES[id]?.kind === 'oculta';
}

// ===== Pasivas de nivel 20 y 30 =====
export interface ClassTier { level: number; id: string; name: string; text: string }

const TIERS: Record<BaseClassId, [ClassTier, ClassTier]> = {
  guerrero: [
    { level: 20, id: 'muralla', name: 'Muralla', text: 'Al defender provocas y tu escudo es un 50 % mayor.' },
    { level: 30, id: 'inquebrantable', name: 'Inquebrantable', text: 'Una vez por combate, sobrevives a un golpe mortal con 1 de vida.' },
  ],
  asesino: [
    { level: 20, id: 'filo_letal', name: 'Filo letal', text: 'Tus críticos hacen sangrar.' },
    { level: 30, id: 'ejecutor', name: 'Ejecutor', text: 'Al matar a un enemigo vuelves al sigilo.' },
  ],
  mago: [
    { level: 20, id: 'sobrecarga_arcana', name: 'Sobrecarga arcana', text: 'Tus críticos mágicos te devuelven 3 de maná.' },
    { level: 30, id: 'archimago', name: 'Archimago', text: 'Tus hechizos quitan 1 guardia más.' },
  ],
  sanador: [
    { level: 20, id: 'santuario', name: 'Santuario', text: 'Tus curaciones también dan escudo (20 % de lo curado).' },
    { level: 30, id: 'milagro', name: 'Milagro', text: 'Una vez por combate, al bajar del 25 % de vida recuperas un 40 %.' },
  ],
  tirador: [
    { level: 20, id: 'primer_disparo', name: 'Primer disparo', text: 'Tu primer ataque de cada combate es crítico.' },
    { level: 30, id: 'balistica', name: 'Balística', text: 'Tus ataques a distancia ignoran un 30 % de la defensa.' },
  ],
  invocador: [
    { level: 20, id: 'legion_mayor', name: 'Legión mayor', text: 'Tus invocaciones duran 2 turnos más.' },
    { level: 30, id: 'pacto', name: 'Pacto', text: 'Cuando cae una invocación, recuperas un 8 % de vida y 4 de maná.' },
  ],
};

/** Pasivas de nivel 20 y 30 de una clase (las híbridas heredan de sus dos clases). */
export function classTiers(classId: string | null): ClassTier[] {
  if (!classId) return [];
  const c = CLASSES[classId];
  if (!c) return [];
  if (c.kind === 'base') return TIERS[classId as BaseClassId];
  if (c.parents) return [TIERS[c.parents[0]][0], TIERS[c.parents[1]][1]];
  if (classId === 'nigromante') return [TIERS.invocador[0], TIERS.invocador[1]];
  if (classId === 'sombras') return [TIERS.asesino[0], TIERS.invocador[1]];
  const HIDDEN_TIERS: Record<string, [BaseClassId, BaseClassId]> = {
    llamas_blancas: ['mago', 'guerrero'], frio_eterno: ['mago', 'sanador'], colmillos: ['asesino', 'guerrero'],
    plaga: ['invocador', 'asesino'], fragmento: ['sanador', 'mago'], estelar: ['mago', 'asesino'], coloso: ['guerrero', 'guerrero'],
  };
  const ht = HIDDEN_TIERS[classId];
  if (ht) return [TIERS[ht[0]][0], TIERS[ht[1]][1]];
  return [TIERS.guerrero[0], TIERS.mago[1]]; // avatar
}

/** ¿Tiene activa esta pasiva de nivel? */
export function hasTier(classId: string | null, level: number, id: string): boolean {
  return classTiers(classId).some((t) => t.id === id && level >= t.level);
}

export const BASE_CLASSES: BaseClassId[] = ['guerrero', 'asesino', 'mago', 'sanador', 'tirador', 'invocador'];

/** Stat principal que exige cada clase base para desbloquearse en el cambio de clase. */
export const CLASS_REQ: Record<BaseClassId, { stats: StatKey[]; min: number }> = {
  guerrero: { stats: ['fue', 'vit'], min: 14 },
  asesino: { stats: ['agi'], min: 14 },
  mago: { stats: ['int'], min: 14 },
  sanador: { stats: ['int', 'vit'], min: 12 },
  tirador: { stats: ['agi', 'per'], min: 12 },
  invocador: { stats: ['int', 'per'], min: 12 },
};

/** Fusiones posibles entre pares de clases. */
export const HYBRIDS: { parents: [BaseClassId, BaseClassId]; id: string }[] = [
  { parents: ['asesino', 'invocador'], id: 'espectros' },
  { parents: ['guerrero', 'sanador'], id: 'paladin' },
  { parents: ['mago', 'tirador'], id: 'arcano' },
  { parents: ['guerrero', 'asesino'], id: 'danzarin' },
  { parents: ['sanador', 'invocador'], id: 'pastor' },
  { parents: ['mago', 'guerrero'], id: 'runico' },
  { parents: ['asesino', 'tirador'], id: 'acechador' },
  { parents: ['guerrero', 'invocador'], id: 'bestias' },
];

export const NO_CLASS_GROWTH: Partial<Stats> = { fue: 0.2, agi: 0.2, int: 0.2, vit: 0.2, per: 0.2 };
