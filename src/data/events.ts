// Eventos con elecciones. El motor solo guarda el id del evento y sus variables;
// la lógica está aquí. Cada `run` devuelve las líneas de texto del resultado.

import type { Game } from '../core/game';
import { startCombat, type EnemySpec } from '../core/combat';
import { itemName, makeConsumable, makeEquipment, makeMaterial, rollRarity } from '../core/loot';
import { rankAt, rankIndex, totalStats, formatStats, distribute, growthWeights } from '../core/player';
import { AFFINITIES } from './affinities';
import { SKILLS } from './skills';
import { BASE_CLASSES, CLASSES } from './classes';
import { SUMMONS } from './enemies';
import type { BaseClassId, Rank, StatKey } from '../core/types';

type Vars = Record<string, string | number>;

export interface EventChoice {
  label: string;
  hint?: string;
  visible?(g: Game, v: Vars): boolean;
  enabled?(g: Game, v: Vars): boolean;
  tone?: 'system' | 'good' | 'bad' | 'epic';
  run(g: Game, v: Vars): string[] | void;
}

export interface EventDef {
  id: string;
  context: 'city' | 'home' | 'training' | 'dungeon' | 'tower' | 'hidden' | 'system';
  title: string;
  text: string | string[] | ((g: Game, v: Vars) => string[]);
  character?: string;
  option?: string;
  optionDesc?: string;
  cost?: number;
  weight?: number;
  rare?: boolean;
  once?: boolean;
  repeatable?: boolean;
  minDay?: number;
  minRank?: Rank;
  maxRank?: Rank;
  condition?(g: Game): boolean;
  setup?(g: Game, v: Vars): void;
  choices: EventChoice[] | ((g: Game, v: Vars) => EventChoice[]);
  onWin?(g: Game): void;
  onLose?(g: Game): void;
}

// ===== Helpers =====

const per = (g: Game) => totalStats(g.p).per;
const stat = (g: Game, k: StatKey) => totalStats(g.p)[k];
const lvl = (g: Game) => g.p.level;

/** Enemigo coherente con el nombre (un matón es un humano, no una araña). */
const NAME_DEF: Record<string, string> = {
  'Matón': 'maton', 'Asaltante': 'asaltante', 'Sectario': 'sectario', 'Cazador rival': 'cazador',
  'Campeón del sótano': 'luchador', 'Guardia': 'guardia', 'Estatua': 'golem_piedra',
};
/** Ilustración para personajes humanos que reutilizan estadísticas de otro enemigo. */
const NAME_ART: Record<string, string> = {
  'Thomas Andre': 'luchador', 'Hwang Dong-Soo': 'cazador', 'Kang Tae-Shik': 'asesino', 'Caballero de sangre': 'caballero',
  'Estatua': 'estatua', 'El Dios de piedra': 'estatua',
};

function fight(g: Game, eventId: string, specs: EnemySpec[], opts: { nonLethal?: boolean; names?: string[]; flee?: boolean; winFlag?: string } = {}): void {
  specs = specs.map((s, i) => (!s.def && opts.names?.[i] && NAME_DEF[opts.names[i]] ? { ...s, def: NAME_DEF[opts.names[i]] } : s));
  startCombat(g, specs, { type: 'event', eventId, winFlag: opts.winFlag, nonLethal: opts.nonLethal }, opts.flee ?? !opts.nonLethal);
  if (opts.names && g.run.combat) {
    g.run.combat.enemies.forEach((e, i) => {
      const n = opts.names![i];
      if (!n) return;
      e.name = n;
      if (NAME_ART[n]) e.art = NAME_ART[n];
      if (n.startsWith('Eco de')) e.art = 'eco';
      if (['Thomas Andre', 'Hwang Dong-Soo', 'Kang Tae-Shik'].includes(n) || n.startsWith('Eco de')) e.tags = [...e.tags.filter((t) => t !== 'nomuerto'), 'humano'];
    });
    g.run.combat.log = [`¡${opts.names.join(', ')} se enfrenta a ti!`];
  }
}

function spec(g: Game, rankOffset = 0, opts: Partial<EnemySpec> = {}): EnemySpec {
  const rank = rankAt(rankIndex(g.p.rank) + rankOffset);
  return { def: '', level: g.enemyLevel(rank), rank, ...opts };
}

function reward(g: Game, kind: 'gold' | 'item' | 'consumable' | 'exp' | 'stats', amount = 1): string {
  switch (kind) {
    case 'gold':
      return `+${g.gainGold(amount)} de oro`;
    case 'exp':
      return `+${g.gainExp(amount)} EXP`;
    case 'item': {
      const it = makeEquipment(g.rng, g.uid('i'), Math.max(1, g.p.level + amount), rollRarity(g.rng, g.p.rank, 0.3 * amount), { prefer: g.topInclination() });
      g.addItem(it);
      return `Obtienes: ${itemName(it)}`;
    }
    case 'consumable': {
      const ids = ['pocion_m', 'eter', 'tonico', 'bomba_humo', 'llave', 'pocion_l'];
      const it = makeConsumable(g.uid('i'), g.rng.pick(ids), 1);
      g.addItem(it);
      return `Obtienes: ${itemName(it)}`;
    }
    case 'stats': {
      const s = distribute(growthWeights(g.p), amount, () => g.rng.next());
      g.addStats(s);
      return formatStats(s);
    }
  }
}

/** Se puede comprar: hay oro y hueco en el inventario. */
const canBuy = (g: Game, id: string, price: number) => g.p.gold >= price && g.canAdd(makeConsumable('tmp', id, 1));

const leave: EventChoice = { label: 'Marcharse', run: () => ['Decides no meterte.'] };

// ===================================================================
export const EVENTS: EventDef[] = [
  // ===================================================================
  // SISTEMA (no salen al azar)
  // ===================================================================
  {
    id: 'guild', context: 'system', title: 'Gremio',
    text: (g) => [
      'El tablón del gremio está lleno de anuncios. Varios cazadores buscan grupo.',
      g.run.companions.length ? `Tu grupo: ${g.run.companions.map((c) => `${c.name} (lealtad ${c.loyalty})`).join(', ')}.` : 'Ahora mismo vas solo.',
    ],
    setup: (g) => {
      if (!g.run.guildRecruits) {
        const names = ['Min-Su', 'Ji-Ho', 'Dae-Hyun', 'Seo-Yeon', 'Hana', 'Kenji', 'Mara', 'Iker', 'Lucía', 'Bora', 'Tae-Yang', 'Nuria'];
        g.run.guildRecruits = Array.from({ length: 3 }, () => {
          const cls = g.rng.pick(BASE_CLASSES);
          const rank = rankAt(rankIndex(g.p.rank) + g.rng.int(-1, 0));
          const c = g.makeCompanion(cls, rank, Math.max(1, g.p.level + g.rng.int(-3, 1)), g.rng.pick(names));
          c.loyalty = g.rng.int(35, 75);
          return c;
        });
      }
    },
    choices: (g) => [
      ...(g.run.guildRecruits ?? []).map((c): EventChoice => {
        const cost = 60 + c.level * 20 + rankIndex(c.rank) * 80;
        return {
          label: `Reclutar a ${c.name} (${CLASSES[c.classId].name}, rango ${c.rank})`,
          hint: `${cost} de oro · salario ${c.wage}/día`,
          enabled: (gg) => gg.p.gold >= cost && gg.run.companions.length < 2,
          run: (gg) => {
            gg.p.gold -= cost;
            gg.recruit(c);
            gg.run.guildRecruits = gg.run.guildRecruits!.filter((x) => x !== c);
            return [`${c.name} se une a tu grupo.`, 'Cuida su lealtad: un compañero descontento puede traicionarte.'];
          },
        };
      }),
      {
        label: 'Aceptar un encargo de caza',
        hint: 'Combate · oro',
        run: (gg) => {
          fight(gg, 'guild', [spec(gg, 0), spec(gg, 0)]);
          gg.setFlag('guild_job');
          return ['Aceptas el encargo: una pareja de monstruos ha escapado de un portal.'];
        },
      },
      ...(g.run.companions.length
        ? [{
          label: 'Invitar a tu grupo a cenar', hint: '−50 de oro · +lealtad',
          enabled: (gg: Game) => gg.p.gold >= 50,
          run: (gg: Game) => {
            gg.p.gold -= 50;
            for (const c of gg.run.companions) c.loyalty = Math.min(100, c.loyalty + 12);
            return ['Una buena cena une al grupo.'];
          },
        }]
        : []),
      leave,
    ],
    onWin: (g) => {
      if (g.flag('guild_job')) {
        g.setFlag('guild_job', 0);
        g.say('GREMIO', ['Encargo cumplido.', reward(g, 'gold', 80 + g.p.level * 12)], 'good');
      }
    },
  },
  {
    id: 'portal_doble', context: 'system', title: 'Mazmorra doble',
    text: ['Al caer el jefe, el suelo tiembla. Una puerta que no estaba antes se abre al fondo de la sala.', 'Una mazmorra dentro de la mazmorra…'],
    choices: [
      {
        label: 'Entrar en la mazmorra oculta', hint: 'Más difícil, mucho mejor botín', tone: 'epic',
        run: (g) => {
          const dg = g.run.dungeon;
          if (!dg) return [];
          dg.hidden = true;
          dg.bossDefeated = false;
          dg.rank = rankAt(rankIndex(dg.rank) + 1);
          dg.totalRooms = dg.room + 4;
          g.resonance(6);
          return [`Cruzas la puerta. Rango ${dg.rank}. Aquí dentro el aire pesa.`];
        },
      },
      {
        label: 'Salir con lo conseguido',
        run: (g) => {
          g.exitDungeon(true);
          return [];
        },
      },
    ],
  },
  {
    id: 'traicion', context: 'system', title: 'Traición',
    text: (_g, v) => [`${v.name} se queda atrás mientras recoges el botín del jefe.`, 'Cuando te giras, te está apuntando con su arma.'],
    choices: (g, v) => [
      {
        label: 'Luchar', tone: 'bad',
        run: (gg) => {
          const c = gg.run.companions.find((x) => x.uid === v.uid);
          gg.run.companions = gg.run.companions.filter((x) => x.uid !== v.uid);
          startCombat(gg, [{ def: '', level: (c?.level ?? gg.p.level) + 1, rank: c?.rank ?? gg.p.rank, elite: true }], { type: 'betrayal', companionUid: String(v.uid) }, false);
          if (gg.run.combat) gg.run.combat.enemies[0].name = String(v.name);
          return [];
        },
      },
      {
        label: 'Dejar que se lleve parte del botín', hint: '−35 % de oro',
        run: (gg) => {
          gg.p.gold = Math.round(gg.p.gold * 0.65);
          gg.run.companions = gg.run.companions.filter((x) => x.uid !== v.uid);
          return [`${v.name} se marcha con tu oro.`];
        },
      },
      {
        label: 'Convencerle', hint: 'Requiere PER 20', enabled: () => per(g) >= 20,
        run: (gg) => {
          const c = gg.run.companions.find((x) => x.uid === v.uid);
          if (c) c.loyalty = 55;
          gg.align(-1);
          return [`Hablas con ${v.name}. Baja el arma, avergonzado.`, 'Su lealtad se recupera.'];
        },
      },
    ],
  },
  {
    id: 'repartir_botin', context: 'system', title: 'Reparto del botín',
    text: (g) => [`Tu grupo (${g.run.companions.map((c) => c.name).join(', ')}) espera su parte del botín del jefe.`],
    choices: [
      {
        label: 'Repartir a partes iguales', hint: '−15 % de oro · +lealtad',
        run: (g) => {
          g.p.gold = Math.round(g.p.gold * 0.85);
          for (const c of g.run.companions) c.loyalty = Math.min(100, c.loyalty + 15);
          g.align(-1);
          return ['Repartes el botín. Tu grupo te mira con respeto.'];
        },
      },
      {
        label: 'Quedarte con todo', hint: '−lealtad',
        run: (g) => {
          for (const c of g.run.companions) c.loyalty -= 14;
          g.align(1);
          return ['Te lo quedas todo. Nadie dice nada… de momento.'];
        },
      },
    ],
  },
  {
    id: 'torre_oferta', context: 'system', title: 'La Torre',
    text: ['Has derrotado al Señor del Gran Portal.', 'Sobre las ruinas aparece una torre que atraviesa las nubes. 100 pisos. Nadie ha llegado arriba.', 'Lo que consigas aquí será tu legado para la siguiente run.'],
    choices: [
      { label: 'Entrar en la Torre', tone: 'epic', run: (g) => { g.enterTower(); return []; } },
      { label: 'Terminar la run', run: (g) => { g.run.phase = 'ended'; return []; } },
    ],
  },

  // ===================================================================
  // CIUDAD
  // ===================================================================
  {
    id: 'callejon', context: 'city', title: 'Gritos en un callejón', option: 'Investigar unos gritos', optionDesc: 'Algo pasa en un callejón. 0 días.', cost: 0, weight: 1.2,
    text: ['Dos cazadores de bajo rango están robando a un civil a punta de cuchillo.'],
    choices: [
      { label: 'Intervenir', hint: 'Combate', run: (g) => { g.align(-2); g.resonance(2); fight(g, 'callejon', [spec(g, -1), spec(g, -1)], { names: ['Matón', 'Matón'], flee: true, winFlag: 'callejon_win' }); return []; } },
      { label: 'Unirte a ellos', hint: 'Despiadado', run: (g) => { g.align(3); return ['Te llevas tu parte.', reward(g, 'gold', 60 + lvl(g) * 6)]; } },
      leave,
    ],
    onWin: (g) => g.say('CALLEJÓN', ['El civil te da las gracias entre lágrimas.', reward(g, 'gold', 40 + lvl(g) * 5)], 'good'),
  },
  {
    id: 'brecha', context: 'city', title: 'Brecha de portal', option: '¡Brecha de portal en la ciudad!', optionDesc: 'Monstruos sueltos. 1 día.', cost: 1, minDay: 4, weight: 0.8,
    text: ['Un portal ha roto su ciclo. Los monstruos salen a la calle y la gente huye.'],
    choices: [
      { label: 'Contener la brecha', hint: 'Combate difícil', tone: 'epic', run: (g) => { g.align(-2); fight(g, 'brecha', [spec(g, 0), spec(g, 0), spec(g, 0, { elite: true })], { flee: true }); return []; } },
      { label: 'Evacuar civiles', run: (g) => { g.align(-2); g.resonance(3); return ['Ayudas a evacuar el barrio.', reward(g, 'exp', 40 + lvl(g) * 10)]; } },
      { label: 'Huir', run: (g) => { g.align(1); return ['Te alejas mientras otros luchan.']; } },
    ],
    onWin: (g) => {
      g.resonance(8);
      g.say('BRECHA CONTENIDA', ['La Asociación te felicita públicamente.', reward(g, 'gold', 150 + lvl(g) * 15), reward(g, 'item', 1)], 'epic');
    },
  },
  {
    id: 'rival', context: 'city', title: 'Un rival', option: 'Un cazador te desafía', optionDesc: 'Duelo amistoso. 0 días.', cost: 0,
    text: ['Un cazador de tu mismo rango se planta delante de ti. «Dicen que eres prometedor. Demuéstralo.»'],
    choices: [
      { label: 'Aceptar el duelo', hint: 'No mortal', run: (g) => { fight(g, 'rival', [spec(g, 0, { elite: true, level: lvl(g) + 1 })], { nonLethal: true, names: ['Cazador rival'] }); return []; } },
      leave,
    ],
    onWin: (g) => { g.resonance(3); g.say('DUELO', ['Tu rival se inclina.', reward(g, 'gold', 50 + lvl(g) * 8), reward(g, 'stats', 1)], 'good'); },
  },
  {
    id: 'apuesta', context: 'city', title: 'Casa de apuestas', option: 'Casa de apuestas de cazadores', optionDesc: 'Arriesgar oro. 0 días.', cost: 0, weight: 0.8,
    text: ['Se apuesta sobre qué cazador volverá vivo del próximo portal.'],
    choices: [
      { label: 'Apostar 100 de oro', enabled: (g) => g.p.gold >= 100, run: (g) => { g.p.gold -= 100; if (g.rng.chance(0.45 + per(g) / 400)) { g.p.gold += 220; return ['¡Has ganado! +220 de oro.']; } return ['Has perdido.']; } },
      { label: 'Apostar 300 de oro', enabled: (g) => g.p.gold >= 300, run: (g) => { g.p.gold -= 300; if (g.rng.chance(0.4 + per(g) / 400)) { g.p.gold += 700; g.resonance(3); return ['¡Gran victoria! +700 de oro.']; } return ['Lo pierdes todo.']; } },
      leave,
    ],
  },
  {
    id: 'biblioteca', context: 'city', title: 'Biblioteca de la Asociación', option: 'Estudiar en la biblioteca', optionDesc: '+INT, posible habilidad. 1 día.', cost: 1,
    text: ['Estanterías infinitas de tratados sobre portales, maná y monstruos.'],
    choices: [
      {
        label: 'Estudiar teoría del maná', run: (g) => {
          g.addStats({ int: 2 });
          g.p.inclination.mago += 2;
          const lines = ['+2 INT'];
          for (const a of g.p.affinities) g.addMastery(a, 6);
          if (g.rng.chance(0.05)) { const a = g.randomNewAffinity(); if (a) g.addAffinity(a); }
          return lines;
        },
      },
      {
        label: 'Estudiar monstruos', run: (g) => { g.addStats({ per: 2 }); g.p.inclination.tirador += 1; return ['+2 PER', reward(g, 'exp', 30 + lvl(g) * 6)]; },
      },
    ],
  },
  {
    id: 'hospital', context: 'city', title: 'Hospital de cazadores', option: 'Voluntariado en el hospital', optionDesc: 'Ayudar a los heridos. 1 día.', cost: 1,
    text: ['Las camas están llenas de cazadores heridos en el último portal.'],
    choices: [
      { label: 'Ayudar a curar', run: (g) => { g.align(-2); g.resonance(2); g.p.inclination.sanador += 3; g.addStats({ vit: 1, int: 1 }); return ['Pasas el día ayudando.', '+1 VIT, +1 INT']; } },
      { label: 'Robar suministros', run: (g) => { g.align(3); g.addItem(makeConsumable(g.uid('i'), 'pocion_m', 2)); return ['Te llevas un par de pociones sin que nadie se dé cuenta.']; } },
    ],
  },
  {
    id: 'pelea', context: 'city', title: 'Pelea clandestina', option: 'Pelea clandestina', optionDesc: 'Combate por dinero. 1 día.', cost: 1, minDay: 3,
    text: ['En un sótano se apuesta por peleas entre cazadores. Sin reglas.'],
    choices: [
      { label: 'Pelear', hint: 'No mortal · oro', run: (g) => { fight(g, 'pelea', [spec(g, 0, { elite: true, level: lvl(g) + 2 })], { nonLethal: true, names: ['Campeón del sótano'] }); return []; } },
      leave,
    ],
    onWin: (g) => g.say('PELEA', ['La multitud ruge tu nombre.', reward(g, 'gold', 120 + lvl(g) * 15)], 'good'),
  },
  {
    id: 'anciano', context: 'city', title: 'Un anciano misterioso', option: 'Un anciano te llama', optionDesc: 'Un desconocido te hace señas desde un callejón.', cost: 0, rare: true, weight: 0.5,
    text: ['Un anciano con los ojos blancos te agarra de la muñeca. «Tú… tú no eres como los demás.»'],
    choices: [
      {
        label: 'Escucharle', run: (g) => {
          if (g.rng.chance(0.6 + per(g) / 200)) {
            g.addItem(makeConsumable(g.uid('i'), 'piedra_despertar'));
            g.resonance(6);
            return ['Te entrega una piedra que late como un corazón.', 'Obtienes: Piedra del despertar'];
          }
          g.addTempMod('per', -2, 2, 'Maldición');
          return ['Te susurra algo ininteligible. Sientes un escalofrío: −2 PER durante 2 días.'];
        },
      },
      leave,
    ],
  },
  {
    id: 'entrega', context: 'city', title: 'Entrega urgente', option: 'Encargo de transporte', optionDesc: 'Oro fácil… quizá. 1 día.', cost: 1,
    text: ['Un empresario necesita llevar un maletín de piedras de maná a otra ciudad.'],
    choices: [
      {
        label: 'Aceptar', run: (g) => {
          if (g.rng.chance(0.3)) {
            fight(g, 'entrega', [spec(g, 0), spec(g, 0)], { names: ['Asaltante', 'Asaltante'] });
            return ['A mitad de camino os asaltan.'];
          }
          return ['Entrega sin incidentes.', reward(g, 'gold', 90 + lvl(g) * 10)];
        },
      },
      { label: 'Abrir el maletín y quedártelo', run: (g) => { g.align(3); g.addItem(makeMaterial(g.uid('i'), 'esencia_c', 3)); return ['Te quedas las piedras de maná.', 'Obtienes: Esencia ×3']; } },
      leave,
    ],
    onWin: (g) => g.say('ENTREGA', ['Completas la entrega a pesar del asalto.', reward(g, 'gold', 160 + lvl(g) * 12)], 'good'),
  },
  {
    id: 'recompensa', context: 'city', title: 'Cartel de recompensa', option: 'Cazar una recompensa', optionDesc: 'Monstruo élite. 1 día.', cost: 1, minRank: 'D',
    text: ['«SE BUSCA: monstruo escapado de un portal. Peligroso.»'],
    choices: [
      { label: 'Cazarlo', run: (g) => { fight(g, 'recompensa', [spec(g, 0, { elite: true })]); return []; } },
      leave,
    ],
    onWin: (g) => g.say('RECOMPENSA', ['Cobras la recompensa.', reward(g, 'gold', 140 + lvl(g) * 12), reward(g, 'item', 1)], 'good'),
  },
  {
    id: 'herido', context: 'city', title: 'Cazador herido', option: 'Un cazador herido en la calle', optionDesc: '0 días.', cost: 0,
    text: ['Un cazador sangra apoyado en una pared. Te mira suplicando.'],
    choices: [
      {
        label: 'Darle una poción', enabled: (g) => g.countItem('pocion_s') + g.countItem('pocion_m') > 0, run: (g) => {
          if (!g.consume('pocion_s')) g.consume('pocion_m');
          g.align(-2);
          g.resonance(2);
          if (g.rng.chance(0.5)) return ['Te lo agradece y te da algo que encontró en un portal.', reward(g, 'item', 1)];
          return ['Te lo agradece de corazón.'];
        },
      },
      { label: 'Registrarle', run: (g) => { g.align(3); return ['Le quitas lo que lleva.', reward(g, 'gold', 40 + lvl(g) * 4)]; } },
      leave,
    ],
  },
  {
    id: 'mentor', context: 'city', title: 'Un mentor', option: 'Un veterano ofrece enseñarte', optionDesc: 'Aprender una habilidad. 1 día.', cost: 1, weight: 0.9,
    text: ['Un cazador retirado te observa. «Tienes potencial. Puedo enseñarte algo… si me pagas.»'],
    setup: (g, v) => {
      const opts = g.skillOptions(3);
      opts.forEach((o, i) => (v[`s${i}`] = o));
    },
    choices: (_g, v) => [
      ...[0, 1, 2]
        .filter((i) => v[`s${i}`])
        .map((i): EventChoice => {
          const sk = SKILLS[String(v[`s${i}`])];
          return {
            label: `Aprender ${sk.name}`,
            hint: `${sk.desc} · 80 de oro`,
            enabled: (gg) => gg.p.gold >= 80,
            run: (gg) => {
              gg.p.gold -= 80;
              if (gg.skillsFull()) {
                gg.grantSkill(sk.id);
                return [`Aprendes ${sk.name}. (Tienes más habilidades de la cuenta: puedes olvidar alguna en tu ficha.)`];
              }
              gg.learnSkill(sk.id);
              return [`Aprendes ${sk.name}.`];
            },
          };
        }),
      leave,
    ],
  },
  {
    id: 'luna_roja', context: 'city', title: 'Luna roja', option: 'La luna se ha teñido de rojo', optionDesc: 'Un portal rojo de rango superior (entrar en él cuesta 1 día).', cost: 0, minDay: 8, rare: true, weight: 0.5,
    text: ['Esta noche la luna es roja. Un portal se abre en el parque, rojo como la sangre.'],
    choices: [
      { label: 'Entrar', hint: 'Portal rojo · rango +1', tone: 'bad', run: (g) => { g.run.flags.pendingDays = (g.run.flags.pendingDays ?? 0) + 1; g.enterDungeon(rankAt(rankIndex(g.p.rank) + 1), 'rojo'); return []; } },
      leave,
    ],
  },
  {
    id: 'cristal', context: 'city', title: 'Cristal de maná', option: 'Un cristal de maná brilla en un solar', optionDesc: '0 días.', cost: 0,
    text: ['Encuentras un cristal de maná puro entre los escombros.'],
    choices: [
      { label: 'Absorberlo', run: (g) => { g.addMastery(g.p.primaryAffinity, 15); if (g.rng.chance(0.2)) { const d = g.hurt(0.2); return ['El maná te quema por dentro.', `−${d} de vida, pero tu afinidad se fortalece.`]; } return ['El maná fluye por tus venas. Tu afinidad se fortalece.']; } },
      { label: 'Venderlo', run: (g) => [reward(g, 'gold', 70 + lvl(g) * 6)] },
    ],
  },
  {
    id: 'caja_sistema', context: 'city', title: 'Recompensa del sistema', option: '[Sistema] Caja aleatoria', optionDesc: '¿Qué habrá dentro? 0 días.', cost: 0, rare: true, weight: 0.4,
    text: ['[SISTEMA] Has recibido una caja aleatoria por tu esfuerzo.'],
    choices: [
      {
        label: 'Abrir', tone: 'epic', run: (g) => {
          const r = g.rng.next();
          if (r < 0.08) { g.addItem(makeConsumable(g.uid('i'), 'runa_afinidad')); return ['¡Una runa elemental!']; }
          if (r < 0.25) { g.addItem(makeConsumable(g.uid('i'), 'resurreccion')); return ['¡Un pergamino de resurrección!']; }
          if (r < 0.6) return [reward(g, 'item', 2)];
          return [reward(g, 'consumable'), reward(g, 'gold', 100)];
        },
      },
    ],
  },
  {
    id: 'secta', context: 'city', title: 'La secta', option: 'Unos encapuchados te siguen', optionDesc: '1 día.', cost: 1, condition: (g) => g.flag('muerte') + g.flag('sombra') > 0 || g.p.affinities.includes('sombra'),
    text: ['Te llevan a un sótano lleno de velas negras. «Sabemos lo que eres. La muerte te llama.»'],
    choices: [
      { label: 'Escucharles', run: (g) => { g.incFlag('muerte'); g.align(2); g.p.inclination.invocador += 3; return ['Te hablan de altares en lo profundo de los portales, donde los muertos responden.', 'Algo ha cambiado en ti.']; } },
      { label: 'Destruir el lugar', run: (g) => { g.align(-2); fight(g, 'secta', [spec(g, 0), spec(g, 0)], { names: ['Sectario', 'Sectario'] }); return []; } },
    ],
    onWin: (g) => g.say('SECTA', ['Los sectarios huyen.', reward(g, 'item', 1)], 'good'),
  },
  {
    id: 'robo_tienda', context: 'city', title: 'Tienda descuidada', option: 'El tendero se ha dormido', optionDesc: '0 días.', cost: 0,
    text: ['El tendero de pociones ronca detrás del mostrador.'],
    choices: [
      { label: 'Robar algo', run: (g) => { g.align(3); if (g.rng.chance(0.25 - stat(g, 'agi') / 400)) { g.p.gold = Math.max(0, g.p.gold - 120); return ['¡Te pillan! Pagas una multa de 120 de oro.']; } return ['Sales con los bolsillos llenos.', reward(g, 'consumable')]; } },
      { label: 'Despertarle', run: (g) => { g.align(-1); return ['Te lo agradece con un descuento… que no llega a nada.', reward(g, 'gold', 15)]; } },
    ],
  },

  // ===================================================================
  // PERSONAJES DE LA SERIE
  // ===================================================================
  {
    id: 'c_cha', context: 'city', character: 'cha-hae-in', title: 'Cha Hae-In', option: 'Una cazadora de rango S te observa', optionDesc: '0 días.', cost: 0, minRank: 'C', rare: true, weight: 0.5,
    text: ['Cha Hae-In, la mejor espadachina del país, te mira fijamente. «Tu maná… huele distinto. No es desagradable.»'],
    choices: [
      { label: 'Pedirle que entrene contigo', run: (g) => { g.addStats({ agi: 2, fue: 1 }); g.p.inclination.guerrero += 2; return ['Entrenáis juntos. Es increíblemente rápida.', '+2 AGI, +1 FUE', reward(g, 'exp', 80 + lvl(g) * 12)]; } },
      {
        label: 'Proponerle una incursión juntos', hint: 'Se une 4 días', enabled: (g) => g.run.companions.length < 2, run: (g) => {
          g.recruit(g.makeCompanion('guerrero', 'S', Math.max(lvl(g) + 8, 30), 'Cha Hae-In', { characterId: 'cha-hae-in', loyalty: 90, daysLeft: 4, wage: 0 }));
          g.resonance(5);
          return ['Acepta con una pequeña sonrisa. Cha Hae-In se une a tu grupo durante 4 días.'];
        },
      },
      leave,
    ],
  },
  {
    id: 'c_go', context: 'city', character: 'go-gun-hee', title: 'Go Gun-Hee', option: 'El presidente de la Asociación quiere verte', optionDesc: '0 días.', cost: 0, minDay: 5, rare: true, weight: 0.5,
    text: ['Go Gun-Hee te recibe en su despacho. «Sé que tu rango no refleja tu poder real. Necesito gente como tú.»'],
    choices: [
      {
        label: 'Pedir una reevaluación directa', hint: 'Examen inmediato', visible: (g) => g.p.rank !== 'S',
        run: (g) => {
          const to = rankAt(rankIndex(g.p.rank) + 1);
          startCombat(g, [{ def: 'examinador', level: Math.max(lvl(g) + 1, 4), rank: to, boss: true }], { type: 'exam', toRank: to }, false);
          return [`Go Gun-Hee sonríe. «Veamos si mereces el rango ${to}.»`];
        },
      },
      { label: 'Aceptar su apoyo', run: (g) => { g.align(-1); return ['Te entrega fondos de la Asociación.', reward(g, 'gold', 250 + lvl(g) * 10), reward(g, 'consumable')]; } },
    ],
  },
  {
    id: 'c_baek', context: 'city', character: 'baek-yoon-ho', title: 'Baek Yoon-Ho', option: 'El maestro del Tigre Blanco te busca', optionDesc: '0 días.', cost: 0, minRank: 'D', rare: true, weight: 0.5,
    text: ['Baek Yoon-Ho te mira con ojos de bestia. «Únete al Tigre Blanco. Te pagaremos bien.»'],
    choices: [
      { label: 'Aceptar un contrato', run: (g) => { g.run.buffs.oro_reliquia = 10; return ['Firmas un contrato temporal: +10 % de oro durante 10 días.', reward(g, 'gold', 200)]; } },
      { label: 'Pedirle consejo', run: (g) => { g.addStats({ fue: 2, vit: 1 }); return ['«Deja salir a la bestia que llevas dentro.»', '+2 FUE, +1 VIT']; } },
      leave,
    ],
  },
  {
    id: 'c_choi', context: 'city', character: 'choi-jong-in', title: 'Choi Jong-In', option: 'Un mago de fuego de rango S da una charla', optionDesc: '1 día.', cost: 1, minRank: 'D', rare: true, weight: 0.5,
    text: ['Choi Jong-In, el mago de fuego más poderoso del país, ofrece una clase magistral.'],
    choices: [
      {
        label: 'Asistir', run: (g) => {
          if (g.p.affinities.includes('fuego')) { g.addMastery('fuego', 25); g.addStats({ int: 2 }); return ['Tu fuego arde con más fuerza.', '+2 INT, gran dominio de Fuego']; }
          if (g.rng.chance(0.3)) { g.addAffinity('fuego'); return ['Algo se enciende dentro de ti.']; }
          g.addStats({ int: 2 });
          return ['Aprendes mucho, aunque el fuego no responde a tu llamada.', '+2 INT'];
        },
      },
    ],
  },
  {
    id: 'c_thomas', context: 'city', character: 'thomas-andre', title: 'Thomas Andre', option: 'El Goliat quiere probarte', optionDesc: 'Duelo. 0 días.', cost: 0, minRank: 'B', rare: true, weight: 0.4,
    text: ['Thomas Andre, cazador de nivel nacional, se cruje los nudillos. «Me han hablado de ti. Enséñame lo que vales.»'],
    choices: [
      { label: 'Aceptar el duelo', hint: 'No mortal · muy difícil', tone: 'epic', run: (g) => { fight(g, 'c_thomas', [{ def: 'jefe_orco', level: lvl(g) + 6, rank: 'S', boss: true }], { nonLethal: true, names: ['Thomas Andre'] }); return []; } },
      { label: 'Rechazar con respeto', run: () => ['«Sabia decisión.» Se ríe y se marcha.'] },
    ],
    onWin: (g) => { g.resonance(25); g.say('THOMAS ANDRE', ['Thomas Andre escupe sangre y se ríe a carcajadas. «¡Eres un monstruo!»', reward(g, 'stats', 5), reward(g, 'item', 3)], 'epic'); g.checkMega(); },
    onLose: (g) => g.say('THOMAS ANDRE', ['«No está mal para un novato.» Te deja una tarjeta de visita.', reward(g, 'exp', 100 + lvl(g) * 10)]),
  },
  {
    id: 'c_liu', context: 'city', character: 'liu-zhigang', title: 'Liu Zhigang', option: 'Un cazador nacional chino entrena en la azotea', optionDesc: '1 día.', cost: 1, minRank: 'A', rare: true, weight: 0.4,
    text: ['Liu Zhigang mueve su espada a una velocidad imposible.'],
    choices: [
      { label: 'Pedirle que te enseñe', run: (g) => { g.addStats({ agi: 3, per: 2 }); g.resonance(6); return ['Aprendes a ver los huecos en la defensa del rival.', '+3 AGI, +2 PER']; } },
    ],
  },
  {
    id: 'c_jinho', context: 'city', character: 'yoo-jin-ho', title: 'Yoo Jin-Ho', option: 'Un chico rico quiere hablar contigo', optionDesc: '0 días.', cost: 0, rare: true, weight: 0.6,
    text: ['Yoo Jin-Ho, heredero del grupo Yoojin, te hace una reverencia exagerada. «¡Hyung-nim! ¡Déjame ir contigo a los portales!»'],
    choices: [
      {
        label: 'Aceptarle en tu grupo', hint: 'Compañero leal, sin salario', enabled: (g) => g.run.companions.length < 2, run: (g) => {
          g.recruit(g.makeCompanion('guerrero', 'D', Math.max(1, lvl(g) - 2), 'Yoo Jin-Ho', { characterId: 'yoo-jin-ho', loyalty: 100, wage: 0 }));
          g.align(-1);
          return ['Yoo Jin-Ho se une a tu grupo. Te seguirá a donde sea.', reward(g, 'gold', 300)];
        },
      },
      { label: 'Pedirle que financie tu equipo', run: (g) => [reward(g, 'gold', 400 + lvl(g) * 10)] },
    ],
  },
  {
    id: 'c_hwang', context: 'city', character: 'hwang-dong-soo', title: 'Hwang Dong-Soo', option: 'Un cazador de rango S te corta el paso', optionDesc: 'Peligro. 0 días.', cost: 0, minRank: 'C', minDay: 10, rare: true, weight: 0.3,
    text: ['Hwang Dong-Soo te mira con odio. «Has llamado demasiado la atención.»'],
    choices: [
      { label: 'Luchar', hint: 'Mortal · muy difícil', tone: 'bad', run: (g) => { fight(g, 'c_hwang', [{ def: 'caballero_maldito', level: lvl(g) + 5, rank: 'S', boss: true }], { names: ['Hwang Dong-Soo'] }); return []; } },
      { label: 'Huir', hint: 'Requiere AGI 25', enabled: (g) => stat(g, 'agi') >= 25, run: () => ['Te escabulles entre la multitud.'] },
      { label: 'Pagar para que te deje en paz', hint: '−50 % de oro', run: (g) => { g.p.gold = Math.round(g.p.gold / 2); return ['Se ríe y se guarda tu dinero.']; } },
    ],
    onWin: (g) => { g.resonance(20); g.align(1); g.say('HWANG DONG-SOO', ['Hwang Dong-Soo cae de rodillas, incrédulo.', reward(g, 'item', 3), reward(g, 'stats', 4)], 'epic'); g.checkMega(); },
  },
  {
    id: 'c_kang', context: 'city', character: 'kang-tae-shik', title: 'Kang Tae-Shik', option: 'Un inspector te invita a una incursión', optionDesc: '1 día.', cost: 1, minRank: 'D', rare: true, weight: 0.5,
    text: ['Kang Tae-Shik, inspector de la Asociación, sonríe demasiado. «Una incursión sencilla. Solo tú y yo.»'],
    choices: [
      {
        label: 'Acompañarle', run: (g) => {
          if (per(g) >= 20) return ['Notas su intención asesina a tiempo y te alejas. No era una incursión: era una trampa.'];
          fight(g, 'c_kang', [{ def: 'elfo_oscuro', level: lvl(g) + 3, rank: g.p.rank, boss: true }], { names: ['Kang Tae-Shik'] });
          return ['A mitad de la mazmorra, desaparece… y reaparece detrás de ti con un cuchillo.'];
        },
      },
      leave,
    ],
    onWin: (g) => { g.resonance(12); g.say('KANG TAE-SHIK', ['El asesino cae. Entre sus cosas hay de todo.', reward(g, 'item', 2), reward(g, 'gold', 300)], 'epic'); },
  },
  {
    id: 'c_woo', context: 'city', character: 'woo-jin-chul', title: 'Woo Jin-Chul', option: 'La vigilancia de la Asociación te visita', optionDesc: '0 días.', cost: 0, minDay: 6, rare: true, weight: 0.5,
    text: (g) => [g.run.alignment > 5 ? 'Woo Jin-Chul te mira con desconfianza. «Han llegado quejas sobre ti.»' : 'Woo Jin-Chul asiente. «Hemos oído cosas buenas de ti.»'],
    choices: [
      {
        label: 'Escuchar', run: (g) => {
          if (g.run.alignment > 5) { const f = Math.min(g.p.gold, 150); g.p.gold -= f; return [`Te pone una multa de ${f} de oro.`]; }
          g.addItem(makeConsumable(g.uid('i'), 'pocion_m', 2));
          return ['Te entrega un lote de pociones de la Asociación.'];
        },
      },
    ],
  },
  {
    id: 'c_joohee', context: 'dungeon', character: 'lee-joo-hee', title: 'Lee Joo-Hee', rare: true, weight: 0.5,
    text: ['Una sanadora de rango B está atrapada tras una roca. «¡Por favor, ayúdame!»'],
    choices: [
      { label: 'Ayudarla', run: (g) => { g.align(-2); g.fullHeal(); g.resonance(3); return ['Te cura todas las heridas en agradecimiento.']; } },
      { label: 'Seguir tu camino', run: (g) => { g.align(2); return ['Sus gritos se apagan a tu espalda.']; } },
    ],
  },
  {
    id: 'c_jinwoo', context: 'city', character: 'sung-jin-woo', title: 'Un hombre de negro', option: 'Una sombra te observa desde un tejado', optionDesc: 'Alguien de negro no te quita la vista de encima.', cost: 0, minDay: 12, rare: true, weight: 0.12,
    text: ['Un hombre con un abrigo negro te mira desde lo alto. Su sombra se mueve sola.', '«Así que tú también lo oyes… al sistema.»'],
    choices: [
      {
        label: 'Pedirle consejo', tone: 'epic', run: (g) => {
          g.resonance(30);
          g.addStats({ fue: 3, agi: 3, int: 3, vit: 3, per: 3 });
          const lines = ['«Sigue subiendo de nivel. Nunca te detengas.»', '+3 a todos tus stats'];
          if (g.p.affinities.includes('sombra') && g.p.shadows.length < 6) {
            g.p.shadows.push('sombra_caballero');
            lines.push(`Una de sus sombras se queda contigo: ${SUMMONS.sombra_caballero.name}.`);
          }
          g.checkMega();
          return lines;
        },
      },
      { label: 'Desafiarle', run: (g) => { g.hurt(0.9); return ['No llegas a ver el golpe. Te despiertas en el suelo horas después.', 'Él ya no está.']; } },
    ],
  },

  // ===================================================================
  // CASA
  // ===================================================================
  {
    id: 'h_pesadilla', context: 'home', title: 'Pesadilla',
    text: ['Sueñas con un trono de piedra y miles de ojos brillando en la oscuridad.'],
    choices: [
      { label: 'Intentar recordar', run: (g) => { g.incFlag('sistema'); g.addStats({ per: 1 }); return ['Te despiertas empapado. +1 PER', 'Algo te está buscando.']; } },
      { label: 'Volver a dormir', run: () => ['Descansas, pero sin paz.'] },
    ],
  },
  {
    id: 'h_carta', context: 'home', title: 'Una carta',
    text: ['Te llega una carta de tu familia. Están orgullosos de ti, aunque preocupados.'],
    choices: [
      { label: 'Enviarles dinero', enabled: (g) => g.p.gold >= 100, run: (g) => { g.p.gold -= 100; g.align(-2); g.resonance(3); return ['Les envías 100 de oro. Te sientes mejor.']; } },
      { label: 'Guardarla', run: () => ['La guardas en un cajón.'] },
    ],
  },
  {
    id: 'h_meditacion', context: 'home', title: 'Silencio',
    text: ['La casa está en silencio. Sientes tu maná con claridad.'],
    choices: [
      { label: 'Meditar', run: (g) => { for (const a of g.p.affinities) g.addMastery(a, 8); return ['Tu dominio de las afinidades crece.']; } },
    ],
  },
  {
    id: 'h_vecina', context: 'home', title: 'La vecina',
    text: ['La vecina llama a tu puerta: su nieto ha desaparecido cerca de un portal cerrado.'],
    choices: [
      { label: 'Ir a buscarle', run: (g) => { g.align(-2); fight(g, 'h_vecina', [spec(g, -1), spec(g, -1)], { flee: true }); return ['Le encuentras rodeado de monstruos.']; } },
      { label: 'Llamar a la Asociación', run: () => ['Llamas. Esperas que lleguen a tiempo.'] },
    ],
    onWin: (g) => { g.resonance(4); g.say('VECINA', ['Devuelves al niño sano y salvo. La vecina te da un amuleto familiar.', reward(g, 'item', 1)], 'good'); },
  },

  // ===================================================================
  // ENTRENAMIENTO
  // ===================================================================
  {
    id: 't_record', context: 'training', title: 'Nuevo récord',
    text: ['Hoy todo te sale bien. Superas tu récord personal.'],
    choices: [{ label: 'Seguir', run: (g) => [reward(g, 'stats', 2)] }],
  },
  {
    id: 't_ojeador', context: 'training', title: 'Un ojeador',
    text: ['Un ojeador de un gremio te ha visto entrenar.'],
    choices: [
      { label: 'Hablar con él', run: (g) => [`«Tienes madera.» Te da un adelanto.`, reward(g, 'gold', 80 + lvl(g) * 5)] },
      { label: 'Ignorarle', run: (g) => { g.resonance(2); return ['Sigues a lo tuyo. Tu foco no se rompe.']; } },
    ],
  },
  {
    id: 't_limite', context: 'training', title: 'Al límite',
    text: ['Tu cuerpo te pide parar. Algo dentro te dice que sigas.'],
    choices: [
      { label: 'Seguir', run: (g) => { const d = g.hurt(0.25); g.resonance(3); return [`−${d} de vida.`, reward(g, 'exp', 60 + lvl(g) * 10), reward(g, 'stats', 1)]; } },
      { label: 'Parar', run: () => ['Escuchas a tu cuerpo.'] },
    ],
  },

  // ===================================================================
  // MAZMORRA
  // ===================================================================
  {
    id: 'd_atrapado', context: 'dungeon', title: 'Cazador atrapado',
    text: ['Un cazador está atrapado bajo una roca. Lleva una bolsa llena.'],
    choices: [
      {
        label: 'Liberarle', run: (g) => {
          g.align(-2);
          if (g.run.companions.length < 2 && g.rng.chance(0.5)) {
            const c = g.makeCompanion(g.rng.pick(BASE_CLASSES), g.p.rank, Math.max(1, lvl(g) - 1), 'Cazador rescatado', { loyalty: 80, daysLeft: 5, wage: 0 });
            g.recruit(c);
            return ['Te lo agradece y se une a ti unos días.'];
          }
          return ['Te lo agradece.', reward(g, 'consumable')];
        },
      },
      { label: 'Quedarte su bolsa', run: (g) => { g.align(3); return [reward(g, 'item', 1), reward(g, 'gold', 50)]; } },
    ],
  },
  {
    id: 'd_altar', context: 'dungeon', title: 'Altar de sangre',
    text: ['Un altar antiguo pide una ofrenda de sangre.'],
    choices: [
      { label: 'Ofrecer tu sangre', hint: '−25 % de vida', run: (g) => { const d = g.hurt(0.25); g.align(1); return [`−${d} de vida.`, reward(g, 'stats', 3)]; } },
      { label: 'Rezar', run: (g) => { g.heal(0.3); return ['Una calma extraña te cura un poco.']; } },
      leave,
    ],
  },
  {
    id: 'd_estatua', context: 'dungeon', title: 'La estatua',
    text: ['Una estatua sostiene una tablilla con un acertijo. Sus ojos te siguen.'],
    choices: [
      {
        label: 'Resolver el acertijo', hint: 'PER / INT', run: (g) => {
          if (g.rng.chance((per(g) + stat(g, 'int')) / 80)) { g.resonance(4); return ['La estatua se aparta y revela un hueco.', reward(g, 'item', 2)]; }
          const d = g.hurt(0.2);
          return [`Respuesta equivocada. Un rayo sale de sus ojos: −${d} de vida.`];
        },
      },
      leave,
    ],
  },
  {
    id: 'd_fuente', context: 'dungeon', title: 'Fuente',
    text: ['Una fuente de agua brillante en mitad de la sala.'],
    choices: [
      {
        label: 'Beber', run: (g) => {
          const r = g.rng.next();
          if (r < 0.45) { g.fullHeal(); return ['El agua te restaura por completo.']; }
          if (r < 0.7) { g.addMastery(g.p.primaryAffinity, 12); return ['Sientes tu afinidad vibrar.']; }
          if (r < 0.78) { const a = g.randomNewAffinity(); if (a) { g.addAffinity(a); return ['¡El agua despierta algo nuevo en ti!']; } }
          g.addTempMod('vit', -2, 2, 'Envenenamiento');
          return ['El agua estaba envenenada. −2 VIT durante 2 días.'];
        },
      },
      { label: 'Llenar una botella', run: (g) => { g.addItem(makeConsumable(g.uid('i'), 'pocion_s')); return ['Obtienes: Poción pequeña']; } },
    ],
  },
  {
    id: 'd_maldito', context: 'dungeon', title: 'Cofre negro',
    text: ['Un cofre negro rodeado de un aura inquietante.'],
    choices: [
      {
        label: 'Abrirlo', run: (g) => {
          const lv = lvl(g) + 3;
          const rarity = g.rng.chance(0.4) ? 'legendario' : 'epico';
          const it = makeEquipment(g.rng, g.uid('i'), lv, rarity, { cursed: g.rng.chance(0.5), prefer: g.topInclination() });
          g.addItem(it);
          g.resonance(3);
          return [`Obtienes: ${itemName(it)}`, it.cursed ? 'Sientes una maldición en él.' : 'Parece limpio.'];
        },
      },
      leave,
    ],
  },
  {
    id: 'd_restos', context: 'dungeon', title: 'Restos de un cazador',
    text: ['Los restos de un cazador que no tuvo suerte. Su mochila sigue intacta.'],
    choices: [
      { label: 'Registrar la mochila', run: (g) => [reward(g, 'consumable'), reward(g, 'gold', 30 + lvl(g) * 4)] },
      { label: 'Darle sepultura', run: (g) => { g.align(-1); g.resonance(2); return ['Le entierras como puedes. Sientes que alguien te lo agradece.']; } },
    ],
  },
  {
    id: 'd_dormido', context: 'dungeon', title: 'Bestia dormida',
    text: ['Una bestia enorme duerme sobre un montón de tesoros.'],
    choices: [
      {
        label: 'Robar en silencio', hint: 'AGI', run: (g) => {
          if (g.rng.chance(stat(g, 'agi') / (stat(g, 'agi') + 25))) return ['Te llevas parte del tesoro sin despertarla.', reward(g, 'item', 2)];
          fight(g, 'd_dormido', [spec(g, 0, { elite: true })]);
          return ['¡Se despierta!'];
        },
      },
      { label: 'Atacar por sorpresa', run: (g) => { fight(g, 'd_dormido', [spec(g, 0, { elite: true })]); if (g.run.combat) g.run.combat.enemies[0].statuses.push({ id: 'aturdido', turns: 1, power: 0 }); return []; } },
      leave,
    ],
    onWin: (g) => g.say('TESORO', ['El tesoro es tuyo.', reward(g, 'item', 2)], 'good'),
  },
  {
    id: 'd_cristal_el', context: 'dungeon', title: 'Cristal elemental',
    text: (g) => [`Un cristal enorme irradia maná ${g.run.dungeon?.element ? `de ${AFFINITIES[g.run.dungeon.element].name}` : 'puro'}.`],
    choices: [
      {
        label: 'Tocarlo', run: (g) => {
          const el = g.run.dungeon?.element;
          if (el) {
            if (!g.p.affinities.includes(el) && g.rng.chance(0.3)) { g.addAffinity(el); return []; }
            g.addMastery(el, 15);
            return ['El maná del cristal se funde con el tuyo.'];
          }
          if (g.rng.chance(0.08)) { const a = g.randomNewAffinity(); if (a) { g.addAffinity(a); return []; } }
          g.addMastery(g.p.primaryAffinity, 10);
          return ['Tu afinidad se fortalece.'];
        },
      },
      { label: 'Romperlo y venderlo', run: (g) => { g.addItem(makeMaterial(g.uid('i'), 'esencia_c', 2)); return ['Obtienes: Esencia ×2']; } },
    ],
  },
  {
    id: 'd_mercader', context: 'dungeon', title: 'Mercader de mazmorra', weight: 0.6,
    text: ['Un mercader encapuchado vende pociones… dentro de una mazmorra.'],
    choices: [
      { label: 'Comprar Poción (120)', enabled: (g) => canBuy(g, 'pocion_m', 120), run: (g) => { g.p.gold -= 120; g.addItem(makeConsumable(g.uid('i'), 'pocion_m')); return ['Compras una poción a precio de oro.']; } },
      { label: 'Comprar Éter (90)', enabled: (g) => canBuy(g, 'eter', 90), run: (g) => { g.p.gold -= 90; g.addItem(makeConsumable(g.uid('i'), 'eter')); return ['Compras un éter.']; } },
      leave,
    ],
  },
  {
    id: 'd_altar_muertos', context: 'dungeon', title: 'Altar de huesos',
    condition: (g) => !g.flag('nigro_1') && g.p.classId !== 'nigromante' && g.p.classId !== 'sombras' && (g.flag('muerte') > 0 || g.rng.chance(0.15)),
    text: ['Un altar hecho de huesos. Cuando te acercas, oyes susurros: «Los muertos te esperan… ¿aceptas su llamada?»'],
    choices: [
      { label: 'Aceptar la llamada', tone: 'epic', run: (g) => { g.setFlag('nigro_1'); g.align(2); g.resonance(8); return ['[SISTEMA] Se ha desbloqueado una misión oculta: «La Prueba del Umbral».', 'Requisito: nivel 12.']; } },
      { label: 'Destruir el altar', run: (g) => { g.align(-2); return ['Los huesos se convierten en polvo.', reward(g, 'exp', 50 + lvl(g) * 8)]; } },
    ],
  },
  {
    id: 'd_templo', context: 'dungeon', title: 'Templo de las estatuas',
    condition: (g) => !!g.run.dungeon?.hidden && !g.flag('sombras_1') && (g.flag('sistema') > 0 || g.flag('debil') > 0 || g.p.classId === 'nigromante'),
    weight: 6,
    text: ['Una sala colosal con estatuas de piedra. En el centro, una estatua gigante sostiene una tablilla:', '«Primero: adora a Dios. Segundo: alaba a Dios. Tercero: demuestra tu fe.»', 'Las puertas se cierran detrás de ti.'],
    choices: [
      { label: 'Arrodillarte ante la estatua', tone: 'epic', run: (g) => { fight(g, 'd_templo', [spec(g, 1, { elite: true }), spec(g, 1, { elite: true }), { def: 'golem_piedra', level: lvl(g) + 4, rank: g.p.rank, boss: true }], { names: ['Estatua', 'Estatua', 'El Dios de piedra'] }); return ['Las estatuas cobran vida a tu alrededor. Sobrevive.']; } },
    ],
    onWin: (g) => {
      g.setFlag('sombras_1');
      g.resonance(25);
      g.addStats({ fue: 2, agi: 2, int: 2, vit: 2, per: 2 });
      g.say('SISTEMA', ['Has sobrevivido al templo.', '[SISTEMA] Has cumplido las condiciones para ser Jugador.', '+2 a todos tus stats. Se ha desbloqueado una misión oculta (requisito: nivel 18 y 3 misiones diarias cumplidas).'], 'epic');
      g.checkMega();
    },
  },

  // ===================================================================
  // MISIONES OCULTAS (opciones del día)
  // ===================================================================
  {
    id: 'x_umbral', context: 'hidden', title: 'La Prueba del Umbral', option: '[Misión oculta] La Prueba del Umbral', optionDesc: 'Cambio de clase oculto. 1 día.', cost: 1,
    condition: (g) => !!g.flag('nigro_1') && !g.flag('nigro_done') && g.p.level >= 12 && g.p.classId !== 'nigromante' && g.p.classId !== 'sombras',
    text: ['Bajas a una cripta. Una puerta de hueso se abre: dentro te esperan soldados muertos que no deberían moverse.'],
    choices: [
      { label: 'Afrontar la prueba', tone: 'epic', run: (g) => { fight(g, 'x_umbral', [{ def: 'esqueleto', level: lvl(g) + 2, rank: g.p.rank, elite: true }, { def: 'esqueleto', level: lvl(g) + 2, rank: g.p.rank, elite: true }, { def: 'caballero_maldito', level: lvl(g) + 3, rank: g.p.rank, boss: true }]); return []; } },
      { label: 'Aún no', run: () => ['Te das la vuelta. La puerta seguirá ahí.'] },
    ],
    onWin: (g) => { g.setFlag('nigro_done'); g.startEvent('x_umbral_premio'); },
  },
  {
    id: 'x_umbral_premio', context: 'system', title: 'Cambio de clase oculto',
    text: (g) => ['[SISTEMA] Has superado la Prueba del Umbral.', `¿Quieres cambiar tu clase${g.p.classId ? ` (${CLASSES[g.p.classId].name})` : ''} por la clase oculta NIGROMANTE?`],
    choices: [
      { label: 'Aceptar: convertirte en Nigromante', tone: 'epic', run: (g) => { g.setClass('nigromante'); g.resonance(10); return ['Los muertos se inclinan ante ti.', 'Clase: Nigromante.']; } },
      { label: 'Rechazar', run: (g) => [reward(g, 'stats', 4)] },
    ],
  },
  {
    id: 'x_sombras', context: 'hidden', title: 'Misión de cambio de clase', option: '[Misión oculta] El cambio de clase', optionDesc: 'Algo te llama desde la oscuridad. 1 día.', cost: 1,
    condition: (g) => !!g.flag('sombras_1') && g.p.level >= 18 && g.run.counters.questsDone >= 3 && g.p.classId !== 'sombras',
    text: ['[SISTEMA] Misión de cambio de clase. Sobrevive y derrota al caballero que guarda el castillo.', 'Un caballero de armadura roja te espera con la espada desenvainada.'],
    choices: [
      { label: 'Aceptar la misión', tone: 'epic', run: (g) => { fight(g, 'x_sombras', [{ def: 'jefe_caballero', level: lvl(g) + 4, rank: g.p.rank, boss: true }, { def: 'caballero_maldito', level: lvl(g), rank: g.p.rank }, { def: 'caballero_maldito', level: lvl(g), rank: g.p.rank }], { names: ['Caballero de sangre', 'Guardia', 'Guardia'] }); return []; } },
      { label: 'Aún no', run: () => ['La llamada se debilita… por ahora.'] },
    ],
    onWin: (g) => g.startEvent('x_sombras_premio'),
  },
  {
    id: 'x_sombras_premio', context: 'system', title: 'El Monarca de las Sombras',
    text: ['[SISTEMA] Has completado la misión de cambio de clase.', 'El caballero se arrodilla. Su sombra tiembla, esperando tu orden.', '¿Aceptas convertirte en MONARCA DE LAS SOMBRAS?'],
    choices: [
      {
        label: '«Levántate»', tone: 'epic', run: (g) => {
          g.setClass('sombras');
          if (!g.p.shadows.includes('sombra_caballero_rojo')) g.p.shadows.push('sombra_caballero_rojo');
          g.resonance(30);
          g.checkMega();
          return ['La sombra del caballero se alza: Igris se une a tu ejército.', 'Clase oculta: Monarca de las Sombras.', 'Usa «Extracción de sombras» tras derrotar enemigos para ampliar tu ejército.'];
        },
      },
      { label: 'Rechazar el poder', run: (g) => [reward(g, 'stats', 6), reward(g, 'item', 3)] },
    ],
  },

  // ===================================================================
  // TORRE
  // ===================================================================
  {
    id: 'tw_altar', context: 'tower', title: 'Altar de la Torre',
    text: ['Un altar flotante ofrece una bendición.'],
    choices: [
      { label: 'Bendición de fuerza', run: (g) => [reward(g, 'stats', 2)] },
      { label: 'Bendición de vida', run: (g) => { g.fullHeal(); return ['Vida y maná al máximo.']; } },
    ],
  },
  {
    id: 'tw_eco', context: 'tower', title: 'Eco del pasado',
    text: ['Una figura idéntica a ti aparece en la sala. Te imita cada movimiento.'],
    choices: [
      { label: 'Luchar contra tu eco', run: (g) => { fight(g, 'tw_eco', [{ def: 'elfo_oscuro', level: lvl(g) + 1, rank: g.towerRank(g.run.tower?.floor ?? 1), elite: true }], { names: [`Eco de ${g.p.name}`] }); return []; } },
      { label: 'Ignorarlo', run: () => ['El eco se desvanece.'] },
    ],
    onWin: (g) => g.say('ECO', ['Te superas a ti mismo.', reward(g, 'stats', 3)], 'good'),
  },
  {
    id: 'tw_mercader', context: 'tower', title: 'Mercader de la Torre',
    text: ['Un mercader de otro mundo vende pociones a cambio de oro.'],
    choices: [
      { label: 'Poción mayor (250)', enabled: (g) => canBuy(g, 'pocion_l', 250), run: (g) => { g.p.gold -= 250; g.addItem(makeConsumable(g.uid('i'), 'pocion_l')); return ['Compras una poción mayor.']; } },
      { label: 'Elixir (450)', enabled: (g) => canBuy(g, 'elixir', 450), run: (g) => { g.p.gold -= 450; g.addItem(makeConsumable(g.uid('i'), 'elixir')); return ['Compras un elixir.']; } },
      leave,
    ],
  },
];

// Comprobación: evita ids duplicados durante el desarrollo.
if (import.meta.env?.DEV) {
  const seen = new Set<string>();
  for (const e of EVENTS) {
    if (seen.has(e.id)) console.error('Evento duplicado', e.id);
    seen.add(e.id);
  }
}

export type { BaseClassId };
