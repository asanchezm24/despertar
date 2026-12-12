import type { AffinityId, Faction } from '../core/types';

export interface AffinityDef {
  id: AffinityId;
  name: string;
  icon: string;
  color: string;
  desc: string;
}

export const AFFINITIES: Record<AffinityId, AffinityDef> = {
  fuego: { id: 'fuego', name: 'Fuego', icon: '🔥', color: '#ff7a3d', desc: 'Daño alto y quemaduras.' },
  agua: { id: 'agua', name: 'Agua', icon: '💧', color: '#3fa9ff', desc: 'Moja, cura y controla el flujo del combate.' },
  rayo: { id: 'rayo', name: 'Rayo', icon: '⚡', color: '#ffe14d', desc: 'Velocidad, críticos y aturdimiento.' },
  tierra: { id: 'tierra', name: 'Tierra', icon: '🪨', color: '#c08a4a', desc: 'Defensa, escudos y enraizar.' },
  viento: { id: 'viento', name: 'Viento', icon: '🌪️', color: '#7dffcf', desc: 'Evasión, golpes múltiples y propagar efectos.' },
  hielo: { id: 'hielo', name: 'Hielo', icon: '❄️', color: '#a8e8ff', desc: 'Congela y rompe defensas.' },
  luz: { id: 'luz', name: 'Luz', icon: '✨', color: '#fff3b0', desc: 'Curación, purificación y daño sagrado.' },
  sombra: { id: 'sombra', name: 'Sombra', icon: '🌑', color: '#9b6bff', desc: 'Sigilo, drenaje y debilitar.' },
};

export const AFFINITY_IDS = Object.keys(AFFINITIES) as AffinityId[];

/** Uso de afinidad necesario para "dominarla" (tirada de despertar a mitad de run). */
export const MASTERY_THRESHOLD = 60;

export interface AwakeningDef {
  affinity: AffinityId;
  faction: Faction;
  title: string;
  passive: string;
  /** Efecto pasivo interpretado por el motor. */
  passiveId: string;
  skills: string[];
}

const A = (
  affinity: AffinityId,
  faction: Faction,
  title: string,
  passive: string,
  passiveId: string,
  skills: string[],
): AwakeningDef => ({ affinity, faction, title, passive, passiveId, skills });

export const AWAKENINGS: AwakeningDef[] = [
  A('fuego', 'monarca', 'Monarca de las Llamas Blancas', 'Tus quemaduras no se apagan y hacen +50 % de daño.', 'llamas_eternas', ['aw_fuego_m1', 'aw_fuego_m2']),
  A('fuego', 'fragmento', 'Fragmento del Sol Naciente', 'Tus ataques de fuego curan un 10 % del daño a todo tu grupo.', 'sol_naciente', ['aw_fuego_f1', 'aw_fuego_f2']),
  A('agua', 'monarca', 'Monarca de las Profundidades', 'Los enemigos mojados reciben +30 % de daño de todo.', 'abismo', ['aw_agua_m1', 'aw_agua_m2']),
  A('agua', 'fragmento', 'Fragmento de la Marea Pura', 'Al inicio de cada turno tu grupo se cura un 5 % de vida.', 'marea_pura', ['aw_agua_f1', 'aw_agua_f2']),
  A('rayo', 'monarca', 'Monarca de la Tormenta Negra', 'Cada crítico lanza un rayo a otro enemigo.', 'tormenta_negra', ['aw_rayo_m1', 'aw_rayo_m2']),
  A('rayo', 'fragmento', 'Fragmento del Trueno Celeste', '+20 % de probabilidad de actuar dos veces por turno.', 'trueno_celeste', ['aw_rayo_f1', 'aw_rayo_f2']),
  A('tierra', 'monarca', 'Monarca del Hierro Inquebrantable', 'Reduces todo el daño recibido un 25 %.', 'hierro', ['aw_tierra_m1', 'aw_tierra_m2']),
  A('tierra', 'fragmento', 'Fragmento de la Montaña Eterna', 'Empiezas cada combate con un escudo enorme.', 'montana', ['aw_tierra_f1', 'aw_tierra_f2']),
  A('viento', 'monarca', 'Monarca del Vendaval Silente', '+20 % de evasión; al esquivar contraatacas.', 'vendaval', ['aw_viento_m1', 'aw_viento_m2']),
  A('viento', 'fragmento', 'Fragmento del Cielo Abierto', 'Tus estados alterados se propagan a otro enemigo.', 'cielo_abierto', ['aw_viento_f1', 'aw_viento_f2']),
  A('hielo', 'monarca', 'Monarca de la Escarcha Eterna', 'Los congelados no pueden actuar y reciben +40 % de daño.', 'escarcha_eterna', ['aw_hielo_m1', 'aw_hielo_m2']),
  A('hielo', 'fragmento', 'Fragmento del Glaciar Puro', 'Cada vez que congelas, ganas escudo.', 'glaciar', ['aw_hielo_f1', 'aw_hielo_f2']),
  A('luz', 'monarca', 'Monarca del Resplandor Cegador', 'Tus ataques ciegan; los cegados reciben críticos garantizados.', 'resplandor', ['aw_luz_m1', 'aw_luz_m2']),
  A('luz', 'fragmento', 'Fragmento del Alba', 'Una vez por combate, al morir, renaces con 50 % de vida.', 'alba', ['aw_luz_f1', 'aw_luz_f2']),
  A('sombra', 'monarca', 'Monarca de la Noche Sin Fin', 'Robas un 20 % del daño que haces como vida.', 'noche', ['aw_sombra_m1', 'aw_sombra_m2']),
  A('sombra', 'fragmento', 'Fragmento del Crepúsculo', 'Debilitas a todos los enemigos al empezar el combate.', 'crepusculo', ['aw_sombra_f1', 'aw_sombra_f2']),
];

export function awakeningFor(affinity: AffinityId, faction: Faction): AwakeningDef {
  return AWAKENINGS.find((a) => a.affinity === affinity && a.faction === faction)!;
}
