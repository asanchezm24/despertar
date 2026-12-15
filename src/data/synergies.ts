// Sinergias ocultas. El jugador no las ve hasta activarlas por primera vez
// (entonces aparecen en el Códice). Se comprueban en tres momentos:
// - hit: cada golpe de un aliado a un enemigo (puede cambiar el daño).
// - cast: al lanzar una habilidad (según la anterior).
// - start: al empezar el combate (combinaciones de clase/afinidad/equipo).

import type { AffinityId, Combatant, StatusId } from '../core/types';
import type { SkillDef } from './skills';

export interface SynergyApi {
  skill: SkillDef;
  attacker: Combatant;
  target: Combatant;
  enemies: Combatant[];
  allies: Combatant[];
  lastTags: string[];
  /** Daño de este golpe (modificable). */
  dmg: number;
  /** El golpe ha sido crítico. */
  crit?: boolean;
  has(c: Combatant, s: StatusId): boolean;
  apply(c: Combatant, s: StatusId, turns: number, power?: number): void;
  remove(c: Combatant, s: StatusId): void;
  hurt(c: Combatant, amount: number): void;
  heal(c: Combatant, amount: number): void;
  chance(p: number): boolean;
  log(text: string): void;
}

export interface StartApi {
  classId: string | null;
  affinities: AffinityId[];
  skills: string[];
  player: Combatant;
  allies: Combatant[];
  enemies: Combatant[];
  apply(c: Combatant, s: StatusId, turns: number, power?: number): void;
  log(text: string): void;
  /** Modificadores globales del combate para el jugador. */
  mods: Record<string, number>;
}

export interface SynergyDef {
  id: string;
  name: string;
  /** Lo que se ve en el Códice antes de descubrirla. */
  hint: string;
  desc: string;
  when: 'hit' | 'cast' | 'start';
  check(a: SynergyApi & StartApi): boolean;
  run(a: SynergyApi & StartApi): void;
}

const tag = (a: SynergyApi, t: string) => a.skill.tags.includes(t);
const last = (a: SynergyApi, t: string) => a.lastTags.includes(t);

export const SYNERGIES: SynergyDef[] = [
  // ===== Afinidad × afinidad =====
  {
    id: 'electrocucion', name: 'Electrocución', when: 'hit',
    hint: 'El agua conduce algo…', desc: 'Rayo contra un enemigo mojado: +60 % de daño; la descarga se propaga a todos (más fuerte en los mojados).',
    check: (a) => tag(a, 'rayo') && a.has(a.target, 'mojado'),
    run: (a) => {
      a.dmg *= 1.6;
      for (const e of a.enemies) if (e !== a.target && e.hp > 0) a.hurt(e, Math.round(a.dmg * (a.has(e, 'mojado') ? 0.6 : 0.25)));
    },
  },
  {
    id: 'vapor', name: 'Nube de vapor', when: 'hit',
    hint: 'Fuego y agua no se llevan bien.', desc: 'Fuego contra un enemigo mojado: ciega a todos los enemigos.',
    check: (a) => tag(a, 'fuego') && a.has(a.target, 'mojado'),
    run: (a) => {
      a.remove(a.target, 'mojado');
      for (const e of a.enemies) a.apply(e, 'cegado', 2);
    },
  },
  {
    id: 'tormenta_fuego', name: 'Tormenta de fuego', when: 'hit',
    hint: 'El viento aviva las llamas.', desc: 'Viento contra un enemigo quemado: un tornado de fuego golpea a todos y los quema.',
    check: (a) => tag(a, 'viento') && a.has(a.target, 'quemadura'),
    run: (a) => {
      for (const e of a.enemies) {
        if (e.hp <= 0) continue;
        if (e !== a.target) a.hurt(e, Math.round(a.dmg * 0.45));
        a.apply(e, 'quemadura', 3, Math.max(4, Math.round(a.dmg * 0.25)));
      }
      a.log('🌪️🔥 ¡Tornado de fuego!');
    },
  },
  {
    id: 'prision_escarcha', name: 'Prisión de escarcha', when: 'hit',
    hint: 'La tierra aprisiona lo helado.', desc: 'Tierra contra un enemigo congelado: queda aturdido 2 turnos.',
    check: (a) => tag(a, 'tierra') && a.has(a.target, 'congelado'),
    run: (a) => a.apply(a.target, 'aturdido', 2),
  },
  {
    id: 'hielo_quebrado', name: 'Hielo quebrado', when: 'hit',
    hint: 'Lo congelado es frágil.', desc: 'Golpe físico a un congelado: +80 % de daño; el hielo estalla en esquirlas que hieren a los demás.',
    check: (a) => tag(a, 'fisico') && a.has(a.target, 'congelado'),
    run: (a) => {
      a.dmg *= 1.8;
      a.remove(a.target, 'congelado');
      for (const e of a.enemies) if (e !== a.target && e.hp > 0) a.hurt(e, Math.round(a.dmg * 0.3));
    },
  },
  {
    id: 'magma', name: 'Magma', when: 'hit',
    hint: 'Fuego bajo los pies.', desc: 'Fuego contra un enemigo enraizado: quemadura enorme.',
    check: (a) => tag(a, 'fuego') && a.has(a.target, 'enraizado'),
    run: (a) => a.apply(a.target, 'quemadura', 4, Math.round(a.dmg * 0.5)),
  },
  {
    id: 'tormenta_electrica', name: 'Tormenta eléctrica', when: 'cast',
    hint: 'Viento y rayo, uno tras otro.', desc: 'Encadenar viento y rayo: descarga a todos los enemigos.',
    check: (a) => (tag(a, 'rayo') && last(a, 'viento')) || (tag(a, 'viento') && last(a, 'rayo')),
    run: (a) => {
      for (const e of a.enemies) a.hurt(e, Math.round(a.attacker.mag * 0.8));
    },
  },
  {
    id: 'cieno', name: 'Cieno', when: 'hit',
    hint: 'Agua y tierra hacen barro.', desc: 'Tierra contra un mojado: enraizado y débil.',
    check: (a) => tag(a, 'tierra') && a.has(a.target, 'mojado'),
    run: (a) => {
      a.apply(a.target, 'enraizado', 2);
      a.apply(a.target, 'debil', 2);
    },
  },
  {
    id: 'ventisca_total', name: 'Ventisca', when: 'cast',
    hint: 'El viento lleva el frío.', desc: 'Encadenar hielo y viento: congela a todos.',
    check: (a) => (tag(a, 'hielo') && last(a, 'viento')) || (tag(a, 'viento') && last(a, 'hielo')),
    run: (a) => {
      for (const e of a.enemies) if (a.chance(0.6)) a.apply(e, 'congelado', 1);
    },
  },
  {
    id: 'eclipse', name: 'Eclipse', when: 'cast',
    hint: 'Luz tras sombra… inestable.', desc: 'Encadenar luz y sombra: daño enorme a todos, pero te hiere.',
    check: (a) => (tag(a, 'luz') && last(a, 'sombra')) || (tag(a, 'sombra') && last(a, 'luz')),
    run: (a) => {
      for (const e of a.enemies) a.hurt(e, Math.round(a.attacker.mag * 1.35));
      a.hurt(a.attacker, Math.round(a.attacker.maxHp * 0.1));
    },
  },
  {
    id: 'llama_sagrada', name: 'Llama sagrada', when: 'hit',
    hint: 'La luz purifica lo que arde.', desc: 'Luz contra un enemigo quemado: curas a tu grupo.',
    check: (a) => tag(a, 'luz') && a.has(a.target, 'quemadura'),
    run: (a) => {
      for (const al of a.allies) a.heal(al, Math.round(a.dmg * 0.3));
    },
  },
  {
    id: 'sobrecarga', name: 'Sobrecarga', when: 'hit',
    hint: 'Electricidad sobre electricidad.', desc: 'Rayo contra un electrizado: queda aturdido y un arco salta a otro enemigo.',
    check: (a) => tag(a, 'rayo') && a.has(a.target, 'electrizado'),
    run: (a) => {
      a.apply(a.target, 'aturdido', 1);
      const others = a.enemies.filter((e) => e !== a.target && e.hp > 0);
      if (others.length) a.hurt(others[0], Math.round(a.dmg * 0.4));
    },
  },
  {
    id: 'agua_curativa', name: 'Aguas curativas', when: 'cast',
    hint: 'El agua también sana.', desc: 'Curar justo después de usar agua: regeneración a todo el grupo.',
    check: (a) => tag(a, 'curacion') && last(a, 'agua'),
    run: (a) => {
      for (const al of a.allies) a.apply(al, 'regeneracion', 3, Math.round(a.attacker.mag * 0.4));
    },
  },
  {
    id: 'muralla', name: 'Muralla viva', when: 'cast',
    hint: 'La piedra refuerza cualquier escudo.', desc: 'Escudo justo después de usar tierra: escudo doble.',
    check: (a) => tag(a, 'escudo') && last(a, 'tierra'),
    run: (a) => a.apply(a.attacker, 'escudo', 3, Math.round(a.attacker.def * 3 + a.attacker.mag)),
  },
  {
    id: 'viento_cortante', name: 'Viento cortante', when: 'hit',
    hint: 'El viento lleva la sangre lejos.', desc: 'Viento contra un enemigo sangrando: todos sangran.',
    check: (a) => tag(a, 'viento') && a.has(a.target, 'sangrado'),
    run: (a) => {
      for (const e of a.enemies) a.apply(e, 'sangrado', 3, Math.max(3, Math.round(a.dmg * 0.2)));
    },
  },
  {
    id: 'trampa_helada', name: 'Trampa helada', when: 'cast',
    hint: 'Una trampa fría no se suelta.', desc: 'Trampa justo después de usar hielo: congela al objetivo.',
    check: (a) => tag(a, 'trampa') && last(a, 'hielo'),
    run: (a) => a.apply(a.target, 'congelado', 2),
  },
  {
    id: 'sombras_hambrientas', name: 'Sombras hambrientas', when: 'hit',
    hint: 'La oscuridad se alimenta del débil.', desc: 'Sombra contra un enemigo débil: robas vida.',
    check: (a) => tag(a, 'sombra') && a.has(a.target, 'debil'),
    run: (a) => a.heal(a.attacker, Math.round(a.dmg * 0.35)),
  },
  {
    id: 'combustion', name: 'Combustión', when: 'hit',
    hint: 'Lo que arde, al caer, estalla.', desc: 'Rematar a un enemigo quemado: explota y hiere a los demás.',
    // Se resuelve al confirmarse la muerte (checkDeath en combat.ts): así cuenta tras escudos,
    // con daño periódico y en cadena, con una sola explosión por criatura.
    check: () => false,
    run: () => {},
  },
  {
    id: 'plaga', name: 'Plaga', when: 'hit',
    hint: 'La oscuridad propaga la enfermedad.', desc: 'Sombra contra un enemigo envenenado: el veneno contagia a todos.',
    check: (a) => tag(a, 'sombra') && a.has(a.target, 'veneno'),
    run: (a) => {
      for (const e of a.enemies) if (e !== a.target && e.hp > 0) a.apply(e, 'veneno', 3, Math.max(4, Math.round(a.dmg * 0.2)));
    },
  },
  {
    id: 'luz_reflejada', name: 'Luz reflejada', when: 'hit',
    hint: 'La luz rebota en lo marcado.', desc: 'Luz contra un enemigo marcado: la luz rebota y golpea a todos.',
    check: (a) => tag(a, 'luz') && a.has(a.target, 'marca'),
    run: (a) => {
      for (const e of a.enemies) if (e !== a.target && e.hp > 0) a.hurt(e, Math.round(a.dmg * 0.4));
    },
  },
  {
    id: 'oleaje', name: 'Oleaje', when: 'cast',
    hint: 'Tras la ola, la tormenta.', desc: 'Ataque en área justo después de mojar a todos: +40 % de daño en área durante el combate.',
    check: (a) => tag(a, 'area') && a.enemies.filter((e) => e.hp > 0).every((e) => a.has(e, 'mojado')) && last(a, 'agua'),
    run: (a) => {
      a.mods.area = 1.4;
    },
  },
  // ===== Mecánicas =====
  {
    id: 'hemorragia_ardiente', name: 'Hemorragia ardiente', when: 'hit',
    hint: 'La sangre también arde.', desc: 'Fuego contra un enemigo sangrando: el sangrado se duplica.',
    check: (a) => tag(a, 'fuego') && a.has(a.target, 'sangrado'),
    run: (a) => {
      const s = a.target.statuses.find((x) => x.id === 'sangrado');
      if (s) s.power *= 2;
    },
  },
  {
    id: 'veneno_letal', name: 'Toxina hemorrágica', when: 'hit',
    hint: 'Veneno en la herida abierta.', desc: 'Veneno y sangrado a la vez: el golpe hace +50 %.',
    check: (a) => a.has(a.target, 'veneno') && a.has(a.target, 'sangrado'),
    run: (a) => (a.dmg *= 1.5),
  },
  {
    id: 'golpe_gracia', name: 'Golpe de gracia', when: 'hit',
    hint: 'Quien no se mueve no se defiende.', desc: 'Crítico contra un aturdido: daño ×2.',
    check: (a) => !!a.crit && a.has(a.target, 'aturdido'),
    run: (a) => (a.dmg *= 2),
  },
  {
    id: 'perforar_marca', name: 'Tiro marcado', when: 'hit',
    hint: 'Lo marcado no puede esconderse.', desc: 'Perforar o distancia contra un marcado: +50 % de daño.',
    check: (a) => (tag(a, 'perforar') || tag(a, 'distancia')) && a.has(a.target, 'marca'),
    run: (a) => (a.dmg *= 1.5),
  },
  {
    id: 'cazadores_marca', name: 'Jauría', when: 'hit',
    hint: 'Las bestias huelen la marca.', desc: 'Tus invocaciones hacen +60 % a enemigos marcados.',
    check: (a) => a.attacker.role === 'summon' && a.has(a.target, 'marca'),
    run: (a) => (a.dmg *= 1.6),
  },
  {
    id: 'mil_cortes', name: 'Mil cortes', when: 'hit',
    hint: 'Muchos golpes en una herida abierta.', desc: 'Golpes múltiples contra un sangrado: cada golpe aumenta el sangrado.',
    check: (a) => tag(a, 'multigolpe') && a.has(a.target, 'sangrado'),
    run: (a) => {
      const s = a.target.statuses.find((x) => x.id === 'sangrado');
      if (s) {
        s.power += Math.max(2, Math.round(a.dmg * 0.1));
        s.turns = Math.max(s.turns, 2);
      }
    },
  },
  {
    id: 'purga_total', name: 'Purga', when: 'hit',
    hint: 'Purificar a quien sufre duele más.', desc: 'Purificar contra un enemigo con 3+ estados: daño ×2.',
    check: (a) => tag(a, 'purificar') && a.target.statuses.length >= 3,
    run: (a) => (a.dmg *= 2),
  },
  {
    id: 'emboscada', name: 'Emboscada', when: 'hit',
    hint: 'Desde las sombras se ve mejor.', desc: 'Sombra en sigilo: crítico y sangrado.',
    check: (a) => tag(a, 'sombra') && a.has(a.attacker, 'sigilo'),
    run: (a) => {
      a.dmg *= 1.5;
      a.apply(a.target, 'sangrado', 3, Math.round(a.dmg * 0.2));
    },
  },
  {
    id: 'sacrificio_oscuro', name: 'Pacto oscuro', when: 'cast',
    hint: 'Lo que se entrega vuelve.', desc: 'Sacrificar tras usar sombra: te curas y te fortaleces.',
    check: (a) => tag(a, 'sacrificio') && last(a, 'sombra'),
    run: (a) => {
      a.heal(a.attacker, Math.round(a.attacker.maxHp * 0.25));
      a.apply(a.attacker, 'fortalecido', 3);
    },
  },
  {
    id: 'escudo_espinas', name: 'Escudo de espinas', when: 'cast',
    hint: 'Defensa y castigo.', desc: 'Contraataque justo tras levantar un escudo: quedas fortalecido 2 turnos.',
    check: (a) => tag(a, 'contraataque') && last(a, 'escudo'),
    run: (a) => a.apply(a.attacker, 'fortalecido', 2),
  },
  // ===== Clase × afinidad (al empezar el combate) =====
  {
    id: 'bastion_piedra', name: 'Bastión de piedra', when: 'start',
    hint: 'Un muro de carne y roca.', desc: 'Guerrero con Tierra: empiezas cada combate con escudo.',
    check: (a) => a.classId === 'guerrero' && a.affinities.includes('tierra'),
    run: (a) => a.apply(a.player, 'escudo', 3, Math.round(a.player.def * 3)),
  },
  {
    id: 'paso_sombrio', name: 'Paso sombrío', when: 'start',
    hint: 'El asesino perfecto es una sombra.', desc: 'Asesino con Sombra: empiezas en sigilo.',
    check: (a) => a.classId === 'asesino' && a.affinities.includes('sombra'),
    run: (a) => a.apply(a.player, 'sigilo', 2),
  },
  {
    id: 'santo', name: 'Santo', when: 'start',
    hint: 'La luz guía las manos que curan.', desc: 'Sanador con Luz: curaciones +30 %.',
    check: (a) => a.classId === 'sanador' && a.affinities.includes('luz'),
    run: (a) => (a.mods.heal = (a.mods.heal ?? 1) * 1.3),
  },
  {
    id: 'dualidad', name: 'Dualidad arcana', when: 'start',
    hint: 'Un mago con más de un elemento…', desc: 'Mago con 2+ afinidades: +15 % de daño mágico por afinidad extra.',
    check: (a) => a.classId === 'mago' && a.affinities.length >= 2,
    run: (a) => (a.mods.mag = (a.mods.mag ?? 1) * (1 + 0.15 * (a.affinities.length - 1))),
  },
  {
    id: 'legion', name: 'Legión', when: 'start',
    hint: 'Las sombras no se cansan.', desc: 'Invocador con Sombra: tus invocaciones duran el doble.',
    check: (a) => (a.classId === 'invocador' || a.classId === 'nigromante') && a.affinities.includes('sombra'),
    run: (a) => (a.mods.summonTurns = 2),
  },
  {
    id: 'vendaval', name: 'Flecha del vendaval', when: 'start',
    hint: 'El viento empuja cada flecha.', desc: 'Tirador con Viento: +20 % de crítico.',
    check: (a) => a.classId === 'tirador' && a.affinities.includes('viento'),
    run: (a) => (a.player.crit += 20),
  },
  {
    id: 'piromano', name: 'Brasa interior', when: 'start',
    hint: 'Un guerrero que arde por dentro.', desc: 'Guerrero o Danzarín con Fuego: empiezas fortalecido.',
    check: (a) => (a.classId === 'guerrero' || a.classId === 'danzarin') && a.affinities.includes('fuego'),
    run: (a) => a.apply(a.player, 'fortalecido', 3),
  },
  {
    id: 'trueno_veloz', name: 'Reflejos de trueno', when: 'start',
    hint: 'Rayo en las venas de quien ya es rápido.', desc: 'Asesino o Tirador con Rayo: +15 % de evasión.',
    check: (a) => (a.classId === 'asesino' || a.classId === 'tirador') && a.affinities.includes('rayo'),
    run: (a) => (a.player.evasion += 15),
  },
  {
    id: 'invierno_mago', name: 'Corazón helado', when: 'start',
    hint: 'Un mago frío nunca pierde la calma.', desc: 'Mago o Sanador con Hielo: empiezas con escudo de escarcha.',
    check: (a) => (a.classId === 'mago' || a.classId === 'sanador') && a.affinities.includes('hielo'),
    run: (a) => a.apply(a.player, 'escudo', 3, Math.round(a.player.mag * 2)),
  },
  {
    id: 'erupcion', name: 'Erupción', when: 'start',
    hint: 'Un mago que vive en la lava.', desc: 'Mago con Fuego: tus ataques en área hacen +15 %.',
    check: (a) => a.classId === 'mago' && a.affinities.includes('fuego'),
    run: (a) => (a.mods.area = (a.mods.area ?? 1) * 1.15),
  },
  {
    id: 'marea_curativa', name: 'Marea curativa', when: 'start',
    hint: 'El agua también cura.', desc: 'Sanador con Agua: tu grupo empieza regenerándose.',
    check: (a) => a.classId === 'sanador' && a.affinities.includes('agua'),
    run: (a) => { for (const c of a.allies) a.apply(c, 'regeneracion', 3, Math.round(a.player.mag * 0.25)); },
  },
  {
    id: 'hoja_errante', name: 'Hoja errante', when: 'start',
    hint: 'Un guerrero ligero como el aire.', desc: 'Guerrero con Viento: +10 % de evasión y +8 % de crítico.',
    check: (a) => a.classId === 'guerrero' && a.affinities.includes('viento'),
    run: (a) => { a.player.evasion += 10; a.player.crit += 8; },
  },
  {
    id: 'filo_gelido', name: 'Filo gélido', when: 'start',
    hint: 'Una daga que congela la sangre.', desc: 'Asesino con Hielo: los enemigos empiezan con escarcha.',
    check: (a) => a.classId === 'asesino' && a.affinities.includes('hielo'),
    run: (a) => { for (const e of a.enemies) a.apply(e, 'escarcha', 3, 1); },
  },
  {
    id: 'flecha_sagrada', name: 'Flecha sagrada', when: 'start',
    hint: 'La luz señala a la presa.', desc: 'Tirador con Luz: el enemigo más fuerte empieza marcado.',
    check: (a) => a.classId === 'tirador' && a.affinities.includes('luz'),
    run: (a) => { const t = [...a.enemies].sort((x, y) => y.maxHp - x.maxHp)[0]; if (t) a.apply(t, 'marca', 3); },
  },
  {
    id: 'guardianes_piedra', name: 'Guardianes de piedra', when: 'start',
    hint: 'Las criaturas de la tierra aguantan más.', desc: 'Invocador con Tierra: tus invocaciones empiezan con escudo.',
    check: (a) => (a.classId === 'invocador' || a.classId === 'bestias') && a.affinities.includes('tierra'),
    run: (a) => { for (const c of a.allies) if (c.role === 'summon') a.apply(c, 'escudo', 3, Math.round(c.maxHp * 0.3)); a.mods.summonShield = 1; },
  },
  {
    id: 'grimorio', name: 'Grimorio prohibido', when: 'start',
    hint: 'Magia que nace de la oscuridad.', desc: 'Mago con Sombra: los enemigos empiezan débiles.',
    check: (a) => a.classId === 'mago' && a.affinities.includes('sombra'),
    run: (a) => { for (const e of a.enemies) a.apply(e, 'debil', 2); },
  },
  {
    id: 'carga_relampago', name: 'Carga relámpago', when: 'start',
    hint: 'Un guerrero que llega antes que el trueno.', desc: 'Guerrero o Paladín con Rayo: empiezas con 2 de Impulso.',
    check: (a) => (a.classId === 'guerrero' || a.classId === 'paladin') && a.affinities.includes('rayo'),
    run: (a) => (a.mods.impulseStart = 2),
  },
  {
    id: 'sombra_eterna', name: 'Sombra eterna', when: 'start',
    hint: 'El asesino perfecto vuelve a desaparecer.', desc: 'Asesino o Acechador con Sombra: cada baja te devuelve al sigilo.',
    check: (a) => (a.classId === 'asesino' || a.classId === 'acechador' || a.classId === 'sombras') && a.affinities.includes('sombra'),
    run: (a) => (a.mods.stealthKill = 1),
  },
  {
    id: 'sol_curativo', name: 'Sol del sanador', when: 'start',
    hint: 'El fuego también purifica.', desc: 'Sanador con Fuego: tus curaciones queman a un enemigo.',
    check: (a) => a.classId === 'sanador' && a.affinities.includes('fuego'),
    run: (a) => (a.mods.healBurn = 1),
  },
  {
    id: 'triple_afinidad', name: 'Trinidad elemental', when: 'start',
    hint: 'Tres elementos en un solo cuerpo.', desc: 'Con 3+ afinidades: +20 % a todo el daño.',
    check: (a) => a.affinities.length >= 3,
    run: (a) => {
      a.mods.mag = (a.mods.mag ?? 1) * 1.2;
      a.mods.atk = (a.mods.atk ?? 1) * 1.2;
    },
  },
];

export const SYNERGY_BY_ID: Record<string, SynergyDef> = Object.fromEntries(SYNERGIES.map((s) => [s.id, s]));
