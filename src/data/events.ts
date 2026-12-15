// Eventos con elecciones. El motor solo guarda el id del evento y sus variables;
// la lógica está aquí. Cada `run` devuelve las líneas de texto del resultado.

import type { Game } from '../core/game';
import { makeSummon, startCombat, type EnemySpec } from '../core/combat';
import { itemName, makeConsumable, makeEquipment, makeMaterial, rollRarity } from '../core/loot';
import { rankAt, rankIndex, totalStats, formatStats, distribute, growthWeights } from '../core/player';
import { AFFINITIES, AFFINITY_IDS, awakeningFor } from './affinities';
import { FUSIONS } from './fusions';
import { CHARACTERS } from './characters';
import { BLESSINGS, BLESSING_BY_ID, BOND_BLESS, BOND_DUO } from './blessings';
import { SKILLS } from './skills';
import { BASE_CLASSES, CLASSES, isHiddenClass } from './classes';
import { SUMMONS } from './enemies';
import type { BaseClassId, Contract, Rank, StatKey } from '../core/types';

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

/** Encargos especiales del gremio: se ofrecen con buena reputación, una vez por run. */
interface SpecialMission { id: string; name: string; hint: string; ok: (g: Game) => boolean }
const SPECIAL_MISSIONS: SpecialMission[] = [
  { id: 'jeju', name: 'Incursión de Jeju', hint: 'Viaje de 3 días a la isla de las hormigas', ok: (g) => (g.run.guildRep ?? 0) >= 30 && rankIndex(g.p.rank) >= rankIndex('B') },
  { id: 'escuela', name: 'Puerta roja en la escuela', hint: 'Rescate de estudiantes', ok: (g) => (g.run.guildRep ?? 0) >= 15 && rankIndex(g.p.rank) >= rankIndex('D') },
  { id: 'kamish', name: 'La cacería de Kamish', hint: 'Dragón legendario · rango S', ok: (g) => (g.run.guildRep ?? 0) >= 50 && g.p.rank === 'S' },
  { id: 'escolta', name: 'Escolta del presidente', hint: 'Protege a Go Gun-Hee: si cae, fallas', ok: (g) => (g.run.guildRep ?? 0) >= 25 && rankIndex(g.p.rank) >= rankIndex('C') },
  { id: 'itarim', name: 'Investigación de Itarim', hint: 'El origen del polvo estelar', ok: (g) => (g.run.guildRep ?? 0) >= 35 && (g.p.stardust ?? 0) >= 1 },
  { id: 'torneo', name: 'Torneo de gremios', hint: '3 duelos seguidos', ok: (g) => (g.run.guildRep ?? 0) >= 20 },
];

function specialMissions(g: Game): SpecialMission[] {
  const avail = SPECIAL_MISSIONS.filter((m) => !g.flag(`mis_${m.id}`) && m.ok(g));
  if (!avail.length) return [];
  // Aparece uno al azar (fijo para el día).
  const i = (g.run.day * 7 + avail.length) % avail.length;
  return (g.run.day + avail.length) % 3 === 0 ? [] : [avail[i]];
}

function torneoDuel(g: Game, round: number): void {
  const cls = g.rng.pick(BASE_CLASSES);
  const aff = g.rng.pick(AFFINITY_IDS);
  fight(g, `torneo_${round}`, [{ def: '', level: lvl(g) + round, rank: g.p.rank, elite: round === 3, hunter: { cls, aff } }], { names: [round === 3 ? 'El campeón' : `Duelista ${round}`], nonLethal: true });
}

/** Cadena de clase oculta: indicio → misión oculta (día) → premio (sacrificio). */
interface HiddenChain {
  cls: string;
  hint: { context: 'dungeon' | 'city'; title: string; text: string[]; cond: (g: Game) => boolean; option?: string; weight?: number };
  level: number;
  mission: { title: string; text: string[]; specs: (g: Game) => EnemySpec[]; names?: string[]; nonLethal?: boolean };
  prize: string[];
}

function hiddenChain(c: HiddenChain): EventDef[] {
  const f1 = `${c.cls}_1`;
  const done = `${c.cls}_done`;
  const free = (g: Game) => !isHiddenClass(g.p.classId);
  return [
    {
      id: `hc_${c.cls}_pista`, context: c.hint.context, title: c.hint.title, once: true, weight: c.hint.weight ?? 1.5,
      option: c.hint.option, optionDesc: c.hint.option ? '0 días.' : undefined, cost: 0,
      condition: (g) => free(g) && !g.flag(f1) && c.hint.cond(g),
      text: c.hint.text,
      choices: [
        { label: 'Aceptar la llamada', tone: 'epic', run: (g) => { g.setFlag(f1); g.resonance(8); return [`[SISTEMA] Misión oculta desbloqueada: «${c.mission.title}».`, `Requisito: nivel ${c.level}.`, '⚠ Las clases ocultas exigen un sacrificio.']; } },
        { label: 'Ignorarla', run: () => ['La voz se apaga. Quizá vuelva.'] },
      ],
    },
    {
      id: `hc_${c.cls}`, context: 'hidden', title: c.mission.title, option: `[Misión oculta] ${c.mission.title}`, optionDesc: 'Cambio de clase oculto. 1 día.', cost: 1,
      condition: (g) => free(g) && !!g.flag(f1) && !g.flag(done) && g.p.level >= c.level,
      text: c.mission.text,
      choices: [
        { label: 'Afrontar la prueba', tone: 'epic', run: (g) => { fight(g, `hc_${c.cls}`, c.mission.specs(g), { names: c.mission.names, nonLethal: c.mission.nonLethal }); return []; } },
        { label: 'Aún no', run: () => ['La prueba seguirá esperando.'] },
      ],
      onWin: (g) => { g.setFlag(done); g.startEvent(`hc_${c.cls}_premio`); },
    },
    {
      id: `hc_${c.cls}_premio`, context: 'system', title: CLASSES[c.cls].name,
      text: (g) => [...c.prize, `¿Aceptas convertirte en ${CLASSES[c.cls].name.toUpperCase()}?`, CLASSES[c.cls].passiveText ?? '', sacrificeLine(g)],
      choices: [
        { label: `Aceptar: ${CLASSES[c.cls].name}`, tone: 'epic', run: (g) => { g.setClass(c.cls); g.resonance(15); return [`Clase oculta: ${CLASSES[c.cls].name}.`]; } },
        { label: 'Rechazar el poder', run: (g) => [reward(g, 'stats', 5), 'Sigues siendo tú. El poder se disipa.'] },
      ],
    },
  ];
}

const themeIs = (g: Game, id: string) => g.run.dungeon?.theme === id;
const hasAff = (g: Game, ...a: string[]) => g.p.affinities.some((x) => a.includes(x));
const clsIn = (g: Game, ...c: string[]) => !!g.p.classId && c.includes(g.p.classId);

const HIDDEN_CHAINS: HiddenChain[] = [
  {
    cls: 'llamas_blancas', level: 18,
    hint: { context: 'dungeon', title: 'Un trono de llamas blancas', cond: (g) => themeIs(g, 'castillo_demonio') && hasAff(g, 'fuego', 'rayo'), weight: 6, text: ['En lo más alto del castillo hay un trono vacío rodeado de llamas blancas.', 'Una voz grave resuena: «Tu fuego me resulta familiar, humano. ¿Quieres saber lo que es arder de verdad?»'] },
    mission: { title: 'El rey de los demonios', text: ['Baran, el Monarca de las Llamas Blancas, te espera en su trono. A su alrededor, su legión.'], specs: (g) => [{ def: 'jefe_demonio', level: lvl(g) + 4, rank: rankAt(rankIndex(g.p.rank) + 1), boss: true, story: true }, { def: 'demonio', level: lvl(g), rank: g.p.rank, minion: true }, { def: 'demonio', level: lvl(g), rank: g.p.rank, minion: true }], names: ['Baran', 'Demonio', 'Demonio'] },
    prize: ['Baran cae de rodillas y se ríe entre las llamas.', '«Interesante… Toma mi fuego. Veamos qué haces con él.»'],
  },
  {
    cls: 'frio_eterno', level: 16,
    hint: { context: 'dungeon', title: 'Un corazón de hielo', cond: (g) => (themeIs(g, 'tundra') || !!g.flag('baruka')) && hasAff(g, 'hielo', 'agua'), weight: 6, text: ['En el centro de la ventisca late un corazón de hielo azul.', 'Al tocarlo, una voz helada: «El frío no se domina. Se hereda.»'] },
    mission: { title: 'El invierno eterno', text: ['El Monarca del Frío Eterno despierta de su sueño de mil años.'], specs: (g) => [{ def: 'jefe_hielo', level: lvl(g) + 4, rank: rankAt(rankIndex(g.p.rank) + 1), boss: true, story: true }, { def: 'elfo_hielo', level: lvl(g), rank: g.p.rank, minion: true }], names: ['Monarca del Frío Eterno', 'Elfo de las nieves'] },
    prize: ['El monarca se rompe en mil pedazos de hielo. Uno de ellos se posa en tu pecho.'],
  },
  {
    cls: 'colmillos', level: 16,
    hint: { context: 'dungeon', title: 'Huellas gigantes', cond: (g) => themeIs(g, 'bosque_lobos') && (clsIn(g, 'asesino', 'guerrero', 'danzarin', 'bestias') || hasAff(g, 'viento')), weight: 6, text: ['Huellas de garras del tamaño de un coche. Los lobos se apartan a tu paso.', 'Un aullido lejano: Rakan, el rey de las bestias, te ha olido.'] },
    mission: { title: 'El rey de las bestias', text: ['Rakan salta desde la oscuridad. Es más rápido que cualquier cosa que hayas visto.'], specs: (g) => [{ def: 'jefe_lobo', level: lvl(g) + 4, rank: rankAt(rankIndex(g.p.rank) + 1), boss: true, story: true }, { def: 'lobo_colmillo', level: lvl(g), rank: g.p.rank, minion: true }, { def: 'lobo_colmillo', level: lvl(g), rank: g.p.rank, minion: true }], names: ['Rakan', 'Lobo', 'Lobo'] },
    prize: ['Rakan se tumba, herido. «Pocos han sido más rápidos que yo. Corre conmigo.»'],
  },
  {
    cls: 'plaga', level: 16,
    hint: { context: 'dungeon', title: 'El nido real', cond: (g) => themeIs(g, 'nido') && (clsIn(g, 'invocador', 'asesino', 'espectros', 'pastor') || g.p.skills.some((x) => SKILLS[x]?.tags.includes('veneno'))), weight: 6, text: ['Las paredes del nido zumban. Miles de insectos te observan sin atacar.', 'Una voz que son mil voces: «Eres pequeño… pero sabes envenenar. Ven a verme.»'] },
    mission: { title: 'La reina de los insectos', text: ['Querehsha, la reina de la plaga, despliega sus alas.'], specs: (g) => [{ def: 'jefe_reina_plaga', level: lvl(g) + 4, rank: rankAt(rankIndex(g.p.rank) + 1), boss: true, story: true }, { def: 'insecto_plaga', level: lvl(g), rank: g.p.rank, minion: true }, { def: 'insecto_plaga', level: lvl(g), rank: g.p.rank, minion: true }], names: ['Querehsha', 'Insecto', 'Insecto'] },
    prize: ['La reina cae. El enjambre entero gira hacia ti… y se inclina.'],
  },
  {
    cls: 'fragmento', level: 18,
    hint: { context: 'dungeon', title: 'Una luz que habla', cond: (g) => themeIs(g, 'santuario_luz') && (hasAff(g, 'luz') || g.p.awakening?.faction === 'fragmento'), weight: 6, text: ['El santuario se ilumina. Una luz cálida te envuelve sin quemar.', '«Necesitamos un recipiente. Tu cuerpo podría aguantarlo… o no.»'] },
    mission: { title: 'El recipiente del Gobernante', text: ['La luz se condensa en un guerrero alado: la prueba del Gobernante.'], specs: (g) => [{ def: 'jefe_heraldo', level: lvl(g) + 4, rank: rankAt(rankIndex(g.p.rank) + 1), boss: true, story: true }, { def: 'soldado_luz', level: lvl(g), rank: g.p.rank, minion: true }], names: ['Prueba del Gobernante', 'Soldado de luz'] },
    prize: ['La luz entra en tu cuerpo. Duele. Después, calma.', '«Ahora llevas un fragmento de nosotros.»'],
  },
  {
    cls: 'estelar', level: 18,
    hint: { context: 'dungeon', title: 'Las estrellas te llaman', cond: (g) => (g.p.stardust ?? 0) >= 3, weight: 5, text: ['Ves estrellas aunque cierres los ojos. El polvo de tus venas canta.', '«Ya casi eres uno de los nuestros. Termina el camino.»'] },
    mission: { title: 'La llamada de Itarim', text: ['El cielo se abre sobre ti. Un heraldo de Itarim desciende para juzgarte.'], specs: (g) => [{ def: 'heraldo_itarim', level: lvl(g) + 5, rank: rankAt(rankIndex(g.p.rank) + 1), boss: true, story: true }, { def: 'engendro_estelar', level: lvl(g) + 1, rank: g.p.rank, minion: true }], names: ['Heraldo de Itarim', 'Engendro estelar'] },
    prize: ['El heraldo se disuelve en tu interior. Ya no sabes dónde acabas tú y dónde empieza el polvo.'],
  },
  {
    cls: 'coloso', level: 20,
    hint: { context: 'city', title: 'Una llamada desde Nueva York', option: 'Thomas Andre te llama', cond: (g) => !!g.flag('viaje_eeuu') && (clsIn(g, 'guerrero', 'paladin', 'runico', 'bestias') || totalStats(g.p).vit >= 30), weight: 2, text: ['«Eh, coreano. Tienes un cuerpo que aguanta. Si de verdad quieres saber lo que es ser un Goliat, ven a pelear conmigo en serio.»'] },
    mission: { title: 'El Goliat', text: ['Thomas Andre se quita las gafas de sol. «Sin contenerme esta vez.»'], specs: (g) => [{ def: '', level: lvl(g) + 6, rank: 'S', boss: true, story: true, hunter: { cls: 'guerrero', aff: 'tierra' } }], names: ['Thomas Andre'], nonLethal: true },
    prize: ['Thomas Andre se levanta del cráter riéndose. «¡Por fin alguien que pega como yo!»'],
  },
];

/** Personajes con buena relación que aún no te han bendecido. */
function blessCandidates(g: Game): string[] {
  const mine = g.p.blessings ?? [];
  return Object.keys(g.run.bonds ?? {}).filter((c) => g.bondOf(c) >= BOND_BLESS
    && BLESSINGS.some((b) => !b.duo && b.from[0] === c) && !BLESSINGS.some((b) => !b.duo && b.from[0] === c && mine.includes(b.id)));
}

/** Bendiciones dobles posibles (una por run). */
function duoCandidates(g: Game): typeof BLESSINGS {
  const mine = g.p.blessings ?? [];
  if (BLESSINGS.some((b) => b.duo && mine.includes(b.id))) return [];
  return BLESSINGS.filter((b) => b.duo && b.from.every((c) => g.bondOf(c) >= BOND_DUO));
}

/** Aviso del sacrificio de las clases ocultas. */
function sacrificeLine(g: Game): string {
  if (!g.p.awakening) return '⚠ Una clase oculta ocupa el lugar de un despertar: si aceptas, ya no podrás despertar. A cambio, su bendición: +3 a todo y +15 % de daño.';
  const aw = awakeningFor(g.p.awakening.affinity, g.p.awakening.faction);
  return `⚠ SACRIFICIO: perderás tu despertar (${aw.title}) y sus ataques. A cambio, la bendición de la clase: +3 a todo y +15 % de daño.`;
}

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
      ...specialMissions(g).map((m): EventChoice => ({
        label: `⭐ Encargo especial: ${m.name}`, hint: `${m.hint} · gasta 1 día`, tone: 'epic',
        run: (gg) => { gg.spendDays(1); gg.setFlag(`mis_${m.id}`); gg.startEvent(`mis_${m.id}`); return []; },
      })),
      {
        label: 'Comprar un tomo de técnicas (200)', hint: 'Revela una receta de fusión que no conoces',
        visible: (gg) => FUSIONS.some((f) => !gg.meta.recipes.includes(f.id)),
        enabled: (gg) => gg.p.gold >= 200,
        run: (gg) => {
          const unk = FUSIONS.filter((f) => !gg.meta.recipes.includes(f.id));
          // Prioriza recetas con algún ataque que ya llevas.
          const mine = unk.filter((f) => gg.p.skills.includes(f.a) || gg.p.skills.includes(f.b));
          const f = gg.rng.pick(mine.length ? mine : unk);
          gg.p.gold -= 200;
          gg.meta.recipes.push(f.id);
          return ['Un viejo cazador te vende un tomo gastado.', `🧪 Receta: ${SKILLS[f.a].name} + ${SKILLS[f.b].name} → ${SKILLS[f.result].name}.`, 'Queda apuntada en el Códice.'];
        },
      },
      {
        label: 'Ver el tablón de encargos con plazo', hint: `${(g.run.contracts ?? []).length}/2 aceptados · reputación ${g.run.guildRep ?? 0}`,
        enabled: (gg) => (gg.run.contracts ?? []).length < 2,
        run: (gg) => { gg.startEvent('guild_encargos'); return []; },
      },
      {
        label: 'Aceptar un encargo de caza (1 día)',
        hint: 'Combate · oro · gasta el día',
        run: (gg) => {
          gg.spendDays(1);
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
      { label: 'Pedirle que entrene contigo', run: (g) => { g.setFlag('cha_1'); g.addStats({ agi: 2, fue: 1 }); g.p.inclination.guerrero += 2; return ['Entrenáis juntos. Es increíblemente rápida.', '+2 AGI, +1 FUE', reward(g, 'exp', 80 + lvl(g) * 12)]; } },
      {
        label: 'Proponerle una incursión juntos', hint: 'Se une 4 días', enabled: (g) => g.run.companions.length < 2, run: (g) => {
          g.setFlag('cha_1');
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
          g.setFlag('jinwoo_1');
          g.resonance(30);
          g.addStats({ fue: 3, agi: 3, int: 3, vit: 3, per: 3 });
          const lines = ['«Sigue subiendo de nivel. Nunca te detengas.»', '+3 a todos tus stats'];
          if (g.p.affinities.includes('sombra') && g.p.shadows.length < 6) {
            if (g.addShadow('sombra_caballero')) lines.push(`Una de sus sombras se queda contigo: ${SUMMONS.sombra_caballero.name}.`);
            else lines.push(`Tu ${SUMMONS.sombra_caballero.name} aprende de él (+5 XP de sombra).`);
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
  {
    id: 'h_portal_calle', context: 'home', title: 'Un portal en tu calle', minDay: 3,
    text: ['Desde la ventana ves abrirse un portal azul justo en tu calle.', 'La gente corre. Todavía no ha llegado nadie de la Asociación.'],
    choices: [
      { label: 'Bajar a cerrarlo tú', tone: 'epic', run: (g) => { g.align(-1); fight(g, 'h_portal_calle', [spec(g, 0), spec(g, 0)], { flee: true }); return ['Bajas las escaleras de dos en dos. Ya salen los primeros monstruos.']; } },
      { label: 'Avisar a la Asociación', run: (g) => { g.run.guildRep = (g.run.guildRep ?? 0) + 3; return ['Llegan en diez minutos y lo cierran. Te dan las gracias por el aviso.', '+3 de reputación en el gremio']; } },
      { label: 'Observar desde la ventana', run: (g) => { g.addStats({ per: 1 }); return ['Estudias cómo se mueven los monstruos y cómo trabajan los cazadores. +1 PER']; } },
    ],
    onWin: (g) => { g.run.guildRep = (g.run.guildRep ?? 0) + 5; g.say('PORTAL CERRADO', ['Los vecinos aplauden desde los balcones.', reward(g, 'gold', 60 + g.p.level * 12), reward(g, 'item', 1), '+5 de reputación en el gremio'], 'good'); },
  },
  {
    id: 'h_visita_cazador', context: 'home', title: 'Una visita',
    text: ['Llaman a la puerta: es un antiguo compañero de clase. Ahora también es cazador.', '«Me he enterado de que te va bien. ¿Echamos un combate de práctica?»'],
    choices: [
      { label: 'Entrenar con él', run: (g) => { g.addStress(5, 'Entrenamiento extra'); return ['Entrenáis en el parque hasta el anochecer.', reward(g, 'exp', 40 + g.p.level * 10)]; } },
      { label: 'Charlar un rato', run: (g) => { g.addStress(-15); return ['Recordáis viejos tiempos. Te ríes como hacía semanas que no te reías.', '−15 de estrés']; } },
    ],
  },
  {
    id: 'h_repartidor', context: 'home', title: 'Un paquete sin remitente', minDay: 4,
    text: ['Un repartidor con la gorra muy calada deja un paquete con tu nombre y se va sin esperar a que firmes.'],
    choices: [
      {
        label: 'Abrirlo', run: (g) => {
          const r = g.rng.next();
          if (r < 0.55) return ['Dentro hay provisiones de cazador.', reward(g, 'consumable', 1)];
          if (r < 0.85) { const gem = g.randomGem(0.15); g.addItem(gem); return ['Una gema envuelta en terciopelo.', `Obtienes: ${itemName(gem)}`]; }
          const dmg = g.hurt(0.15);
          g.addStress(8, 'Un paquete trampa');
          return ['¡Es una trampa de maná! Te estalla en las manos.', `−${dmg} de vida`];
        },
      },
      { label: 'Llevarlo a la Asociación', run: (g) => { g.align(-1); g.run.guildRep = (g.run.guildRep ?? 0) + 2; return ['Lo analizan con cuidado. Te agradecen la prudencia.', '+2 de reputación en el gremio']; } },
    ],
  },
  {
    id: 'h_ladron', context: 'home', title: 'Ruido en la cocina', minDay: 5, condition: (g) => g.p.gold >= 200,
    text: ['De madrugada oyes pasos en la cocina. Alguien está registrando tus cajones.'],
    choices: [
      { label: 'Enfrentarte a él', run: (g) => { fight(g, 'h_ladron', [spec(g, -1, { def: 'asaltante' })], { names: ['Ladrón'], nonLethal: true }); return ['Enciendes la luz. Un ladrón con una daga se gira hacia ti.']; } },
      { label: 'Tenderle una trampa (PER 30)', enabled: (g) => per(g) >= 30, run: (g) => { g.run.guildRep = (g.run.guildRep ?? 0) + 2; return ['Le esperas en la oscuridad y lo inmovilizas sin hacer ruido.', 'La policía se lo lleva y te dan una recompensa.', reward(g, 'gold', 80 + g.p.level * 6)]; } },
      { label: 'Hacerte el dormido', run: (g) => { const lost = Math.min(500, Math.round(g.p.gold * 0.15)); g.p.gold -= lost; g.addStress(6, 'Un robo en casa'); return ['Esperas a que se vaya. Por la mañana falta dinero.', `−${lost} de oro`]; } },
    ],
    onWin: (g) => { g.say('LADRÓN', ['Lo reduces y llamas a la policía. Llevaba encima lo robado en otras casas.', reward(g, 'gold', 50 + g.p.level * 5)], 'good'); },
  },
  {
    id: 'h_noticias', context: 'home', title: 'Las noticias',
    text: (g) => [`La televisión habla de una oleada de portales de ${AFFINITIES[g.p.primaryAffinity].name.toLowerCase()} por todo el país.`, 'Entrevistan a cazadores de rango alto sobre cómo los afrontan.'],
    choices: [
      { label: 'Tomar notas', run: (g) => { g.addMastery(g.p.primaryAffinity, 6); return ['Aprendes un par de trucos que no conocías.', 'Tu dominio de afinidad crece.']; } },
      { label: 'Apagar la tele y dormir', run: (g) => { g.addStress(-10); return ['Duermes de un tirón. −10 de estrés']; } },
    ],
  },
  {
    id: 'h_llamada_gremio', context: 'home', title: 'Una llamada urgente', minDay: 6,
    text: ['Suena el teléfono a medianoche. Es el gremio: «Una brecha en el puerto. No llegamos a tiempo. ¿Puedes ir?»'],
    choices: [
      { label: 'Ir ahora', tone: 'epic', run: (g) => { g.addStress(10, 'Una noche sin dormir'); fight(g, 'h_llamada_gremio', [spec(g, 0, { elite: true }), spec(g, 0)], { flee: true }); return ['Llegas al puerto en taxi. El agua hierve de monstruos.']; } },
      { label: 'Decir que no', run: (g) => { g.run.guildRep = (g.run.guildRep ?? 0) - 2; return ['«Entendido.» Cuelgan sin despedirse.', '−2 de reputación en el gremio']; } },
    ],
    onWin: (g) => { g.run.guildRep = (g.run.guildRep ?? 0) + 6; g.say('GREMIO', ['Contienes la brecha hasta que llegan los refuerzos.', reward(g, 'gold', 120 + g.p.level * 15), reward(g, 'consumable', 1), '+6 de reputación en el gremio'], 'good'); },
  },
  {
    id: 'h_familia', context: 'home', title: 'Comida casera',
    text: ['Tu familia se presenta sin avisar con una cazuela de comida casera.', '«Comes fatal desde que eres cazador.»'],
    choices: [
      { label: 'Comer con ellos', run: (g) => { g.addStress(-20); g.addTempMod('vit', 2, 3, 'Comida casera'); return ['Hacía mucho que no te sentabas a la mesa con ellos.', '−20 de estrés y +2 VIT durante 3 días']; } },
      { label: 'Contarles lo de los portales', run: (g) => { g.resonance(3); g.addStress(-8); return ['Te escuchan en silencio. Al final tu madre te abraza fuerte.', '−8 de estrés']; } },
    ],
  },
  {
    id: 'h_azotea', context: 'home', title: 'Insomnio',
    text: ['No consigues dormir. Subes a la azotea; la ciudad brilla y el aire es frío.'],
    choices: [
      { label: 'Entrenar bajo la luna', run: (g) => { g.addStress(4); return ['Repites tus movimientos hasta que te arden los brazos.', reward(g, 'stats', 1)]; } },
      { label: 'Contemplar la ciudad', run: (g) => { g.addStress(-10); return ['Respiras hondo. Mañana será otro día. −10 de estrés']; } },
    ],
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
    id: 'd_templo_puerta', context: 'dungeon', title: 'Una puerta que no estaba ahí', weight: 0.5, once: true,
    condition: (g) => !g.flag('sombras_1') && !isHiddenClass(g.p.classId) && g.run.day >= 2 && g.run.day <= 14,
    text: ['Al fondo del portal, una grieta da a una escalera que baja hacia la oscuridad.', 'Notas algo que no sabes explicar: como si alguien te estuviera esperando ahí abajo.'],
    choices: [
      { label: 'Bajar', tone: 'epic', run: (g) => { g.startEvent('d_templo'); return ['Bajas. La grieta se cierra detrás de ti.']; } },
      { label: 'No arriesgarte', run: () => ['Das media vuelta. La sensación desaparece… casi.'] },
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
      g.say('SISTEMA', ['Has sobrevivido al templo.', '[SISTEMA] Has cumplido las condiciones para ser Jugador.', '+2 a todos tus stats.', '🌑 MARCA DEL JUGADOR: tras vencer a un jefe o una élite podrás intentar extraer su sombra (1 intento, máximo 2 sombras).', 'Se ha desbloqueado una misión oculta (requisito: nivel 14 y 2 misiones diarias cumplidas).'], 'epic');
      g.checkMega();
    },
  },

  // ===================================================================
  // MISIONES OCULTAS (opciones del día)
  // ===================================================================
  {
    id: 'x_umbral', context: 'hidden', title: 'La Prueba del Umbral', option: '[Misión oculta] La Prueba del Umbral', optionDesc: 'Cambio de clase oculto. 1 día.', cost: 1,
    condition: (g) => !!g.flag('nigro_1') && !g.flag('nigro_done') && g.p.level >= 12 && !isHiddenClass(g.p.classId),
    text: ['Bajas a una cripta. Una puerta de hueso se abre: dentro te esperan soldados muertos que no deberían moverse.'],
    choices: [
      { label: 'Afrontar la prueba', tone: 'epic', run: (g) => { fight(g, 'x_umbral', [{ def: 'esqueleto', level: lvl(g) + 2, rank: g.p.rank, elite: true }, { def: 'esqueleto', level: lvl(g) + 2, rank: g.p.rank, elite: true }, { def: 'caballero_maldito', level: lvl(g) + 3, rank: g.p.rank, boss: true }]); return []; } },
      { label: 'Aún no', run: () => ['Te das la vuelta. La puerta seguirá ahí.'] },
    ],
    onWin: (g) => { g.setFlag('nigro_done'); g.startEvent('x_umbral_premio'); },
  },
  {
    id: 'x_umbral_premio', context: 'system', title: 'Cambio de clase oculto',
    text: (g) => ['[SISTEMA] Has superado la Prueba del Umbral.', `¿Quieres cambiar tu clase${g.p.classId ? ` (${CLASSES[g.p.classId].name})` : ''} por la clase oculta NIGROMANTE?`, sacrificeLine(g)],
    choices: [
      { label: 'Aceptar: convertirte en Nigromante', tone: 'epic', run: (g) => { g.setClass('nigromante'); g.resonance(10); return ['Los muertos se inclinan ante ti.', 'Clase: Nigromante.']; } },
      { label: 'Rechazar', run: (g) => [reward(g, 'stats', 4)] },
    ],
  },
  {
    id: 'x_sombras', context: 'hidden', title: 'Misión de cambio de clase', option: '[Misión oculta] El cambio de clase', optionDesc: 'Algo te llama desde la oscuridad. 1 día.', cost: 1,
    condition: (g) => !!g.flag('sombras_1') && g.p.level >= 14 && g.run.counters.questsDone >= 2 && !isHiddenClass(g.p.classId),
    text: ['[SISTEMA] Misión de cambio de clase. Sobrevive y derrota al caballero que guarda el castillo.', 'Un caballero de armadura roja te espera con la espada desenvainada.'],
    choices: [
      { label: 'Aceptar la misión', tone: 'epic', run: (g) => { fight(g, 'x_sombras', [{ def: 'jefe_caballero', level: lvl(g) + 4, rank: g.p.rank, boss: true }, { def: 'caballero_maldito', level: lvl(g), rank: g.p.rank }, { def: 'caballero_maldito', level: lvl(g), rank: g.p.rank }], { names: ['Caballero de sangre', 'Guardia', 'Guardia'] }); return []; } },
      { label: 'Aún no', run: () => ['La llamada se debilita… por ahora.'] },
    ],
    onWin: (g) => g.startEvent('x_sombras_premio'),
  },
  {
    id: 'x_sombras_premio', context: 'system', title: 'El Monarca de las Sombras',
    text: (g) => ['[SISTEMA] Has completado la misión de cambio de clase.', 'El caballero se arrodilla. Su sombra tiembla, esperando tu orden.', '¿Aceptas convertirte en MONARCA DE LAS SOMBRAS?', sacrificeLine(g)],
    choices: [
      {
        label: '«Levántate»', tone: 'epic', run: (g) => {
          g.setClass('sombras');
          g.addShadow('sombra_caballero_rojo');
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
  {
    id: 'guild_encargos', context: 'system', title: 'Tablón de encargos',
    setup: (g, v) => { v.offers = JSON.stringify(g.contractOffers()); },
    text: (g) => ['Encargos con plazo. Si los cumples: oro, reputación y equipo. Si fallas: multa, reputación, lealtad de tu grupo y un golpe a tus stats.', ...(g.run.contracts ?? []).map((c) => `En curso: ${c.text} (${c.progress}/${c.goal}, hasta el día ${c.deadline})`)],
    choices: (g, v) => [
      ...(JSON.parse(String(v.offers ?? '[]')) as Contract[]).map((c): EventChoice => ({
        label: c.text, hint: `+${c.reward.gold} de oro · +${c.reward.rep} reputación${c.reward.item ? ` · objeto ${c.reward.item}` : ''}`,
        enabled: () => (g.run.contracts ?? []).length < 2,
        run: () => { g.acceptContract(c); return [`Aceptas: «${c.text}».`, `Plazo: día ${c.deadline}.`]; },
      })),
      leave,
    ],
  },

  ...HIDDEN_CHAINS.flatMap(hiddenChain),

  // ===================================================================
  // V5 · BENDICIONES DE LOS PERSONAJES
  // ===================================================================
  {
    id: 'bendicion', context: 'city', title: 'Alguien quiere hablar contigo', weight: 1.6,
    option: 'Un viejo conocido te busca', optionDesc: '0 días.', cost: 0,
    condition: (g) => blessCandidates(g).length > 0,
    setup: (g, v) => { v.char = g.rng.pick(blessCandidates(g)); },
    text: (_g, v) => [`${CHARACTERS[String(v.char)]?.name ?? v.char} te espera a la salida de la Asociación.`, '«Te he estado observando. Quiero ayudarte. Elige.»'],
    choices: (g, v) => [
      ...BLESSINGS.filter((b) => !b.duo && b.from[0] === v.char).map((b): EventChoice => ({
        label: `✦ ${b.name}`, hint: b.desc, tone: 'epic',
        run: (gg) => { gg.addBlessing(b.id); gg.bond(String(v.char), 10); gg.mark(`Bendición de ${CHARACTERS[String(v.char)]?.name}: ${b.name}`); return [`Bendición: ${b.name}.`, b.desc]; },
      })),
      { label: 'Ahora no', run: () => { g.bond(String(v.char), -5); return ['«Como quieras. La oferta sigue en pie.»']; } },
    ],
  },
  {
    id: 'bendicion_doble', context: 'city', title: 'Una alianza inesperada', weight: 1.2, rare: true,
    option: 'Dos personajes quieren verte a la vez', optionDesc: '0 días.', cost: 0,
    condition: (g) => duoCandidates(g).length > 0,
    setup: (g, v) => { v.duo = g.rng.pick(duoCandidates(g)).id; },
    text: (_g, v) => {
      const d = BLESSING_BY_ID[String(v.duo)];
      return [`${d.from.map((c) => CHARACTERS[c]?.name ?? c).join(' y ')} te esperan juntos.`, '«Hemos hablado. Si los dos confiamos en ti, podemos darte algo que nadie más tiene.»', `✦✦ BENDICIÓN DOBLE: ${d.name}`, d.desc];
    },
    choices: (_g, v) => [
      { label: `Aceptar: ${BLESSING_BY_ID[String(v.duo)].name}`, tone: 'epic', run: (g) => { const d = BLESSING_BY_ID[String(v.duo)]; g.addBlessing(d.id); g.resonance(15); g.mark(`Bendición doble: ${d.name}`); return [`Bendición doble: ${d.name}.`, d.desc]; } },
      { label: 'Rechazar', run: () => ['Se miran entre ellos, decepcionados.'] },
    ],
  },

  // ===================================================================
  // V5 · ENCARGOS ESPECIALES DEL GREMIO
  // ===================================================================
  {
    id: 'mis_jeju', context: 'system', title: 'Incursión de Jeju', character: 'choi-jong-in',
    text: ['Choi Jong-In en persona te llama. «La Asociación prepara la incursión de Jeju. Queremos a los mejores. ¿Vienes?»'],
    choices: [
      { label: 'Embarcar hacia Jeju', tone: 'epic', run: (g) => { g.startTravel('jeju'); if (!g.run.queue.some((q) => q.type === 'event' && q.eventId === 'tr_jeju')) g.startEvent('tr_jeju'); return []; } },
      { label: 'Rechazar', run: (g) => { g.run.guildRep = (g.run.guildRep ?? 0) - 5; return ['Choi cuelga decepcionado. −5 de reputación.']; } },
    ],
  },
  {
    id: 'mis_escuela', context: 'system', title: 'Puerta roja en la escuela',
    text: ['Un portal rojo se ha tragado un aula entera de un instituto. Dentro hace un frío mortal.', 'Hay estudiantes atrapados. Cada minuto cuenta.'],
    choices: [{ label: 'Entrar a por ellos', tone: 'epic', run: (g) => { fight(g, 'mis_escuela', [spec(g, 0, { theme: 'tundra' }), spec(g, 0, { theme: 'tundra' }), spec(g, 0, { theme: 'tundra', elite: true })]); return []; } }],
    onWin: (g) => g.startEvent('mis_escuela_2'),
  },
  {
    id: 'mis_escuela_2', context: 'system', title: 'El aula helada',
    text: ['Encuentras a los estudiantes acurrucados alrededor de una hoguera. Algo enorme se acerca entre la nieve.'],
    choices: [
      { label: 'Protegerlos', tone: 'epic', run: (g) => { fight(g, 'mis_escuela_fin', [{ def: 'jefe_hielo', level: lvl(g) + 3, rank: g.p.rank, boss: true, story: true }]); return []; } },
    ],
  },
  {
    id: 'mis_escuela_fin', context: 'system', title: 'Rescate', text: ['…'], choices: [leave],
    onWin: (g) => { g.run.guildRep = (g.run.guildRep ?? 0) + 10; g.align(-3); g.say('RESCATE', ['Sacas a todos los estudiantes con vida. Los padres lloran en la puerta.', '+10 de reputación', reward(g, 'gold', 250 + lvl(g) * 15), reward(g, 'stats', 3)], 'epic'); },
  },
  {
    id: 'mis_kamish', context: 'system', title: 'La cacería de Kamish',
    text: ['Hace años, el dragón Kamish arrasó una ciudad y mató a cinco cazadores de rango S.', 'Ha vuelto a aparecer. La Asociación te pide que lideres la cacería.'],
    choices: [
      { label: 'Cazar al dragón', tone: 'epic', run: (g) => { fight(g, 'mis_kamish', [{ def: 'jefe_dragon', level: lvl(g) + 6, rank: 'S', boss: true, story: true, name: 'Kamish' }, { def: 'wyvern', level: lvl(g) + 2, rank: 'S', minion: true }]); return []; } },
      { label: 'Todavía no', run: (g) => { g.setFlag('mis_kamish', 0); return ['Kamish puede esperar. Por ahora.']; } },
    ],
    onWin: (g) => { g.run.guildRep = (g.run.guildRep ?? 0) + 20; g.resonance(30); g.giveUniqueReward('colmillo_kamish'); g.say('KAMISH', ['El dragón cae. Todo el país lo ve en directo.', '+20 de reputación', reward(g, 'stats', 6)], 'epic'); },
  },
  {
    id: 'mis_escolta', context: 'system', title: 'Escolta del presidente', character: 'go-gun-hee',
    text: ['Go Gun-Hee tiene que inspeccionar un portal en persona. Está enfermo, pero no lo admite.', '«Confío en ti. Si caigo, que no sea por culpa de un monstruo.»'],
    choices: [
      {
        label: 'Escoltarle', tone: 'epic', run: (g) => {
          const c = g.makeCompanion('guerrero', 'S', lvl(g) + 2, 'Go Gun-Hee', { daysLeft: 0, wage: 0, loyalty: 100 });
          c.hp = Math.round(c.maxHp * 0.7);
          g.run.companions.push(c);
          g.setFlag('escolta_uid', 1);
          (g.run.portalAllies ??= []).push(c.uid);
          fight(g, 'mis_escolta', [spec(g, 0, { elite: true }), spec(g, 0), spec(g, 0)]);
          return [];
        },
      },
    ],
    onWin: (g) => {
      const c = g.run.companions.find((x) => x.name === 'Go Gun-Hee');
      g.run.companions = g.run.companions.filter((x) => x.name !== 'Go Gun-Hee');
      if (c && c.hp > 0) {
        g.run.guildRep = (g.run.guildRep ?? 0) + 12;
        g.say('ESCOLTA', ['Go Gun-Hee sale del portal por su propio pie. «Gracias, cazador.»', '+12 de reputación', reward(g, 'item', 3)], 'epic');
      } else {
        g.run.guildRep = (g.run.guildRep ?? 0) - 15;
        g.say('ESCOLTA', ['Has cerrado el portal, pero el presidente ha caído herido. La Asociación no lo olvidará.', '−15 de reputación'], 'bad');
      }
    },
    onLose: (g) => { g.run.companions = g.run.companions.filter((x) => x.name !== 'Go Gun-Hee'); },
  },
  {
    id: 'mis_itarim', context: 'system', title: 'Investigación de Itarim',
    text: ['La Asociación ha rastreado el polvo estelar hasta un portal sellado.', 'Dentro, las paredes están cubiertas de símbolos que no son de este mundo.'],
    choices: [{ label: 'Bajar al portal sellado', tone: 'epic', run: (g) => { fight(g, 'mis_itarim', [{ def: 'engendro_estelar', level: lvl(g) + 2, rank: g.p.rank, elite: true }, { def: 'engendro_estelar', level: lvl(g) + 1, rank: g.p.rank }]); return []; } }],
    onWin: (g) => g.startEvent('mis_itarim_2'),
  },
  {
    id: 'mis_itarim_2', context: 'system', title: 'Los símbolos',
    text: ['Los símbolos cuentan una historia: los Itarim no buscan conquistar este mundo. Buscan algo que dejaron aquí.', 'Al fondo, una puerta de luz se abre sola.'],
    choices: [
      { label: 'Cruzar la puerta', tone: 'epic', run: (g) => { fight(g, 'mis_itarim_fin', [{ def: 'heraldo_itarim', level: lvl(g) + 4, rank: rankAt(rankIndex(g.p.rank) + 1), boss: true, story: true }]); return []; } },
      { label: 'Salir y entregar el informe', run: (g) => { g.run.guildRep = (g.run.guildRep ?? 0) + 5; return ['Sales con lo que has visto. +5 de reputación.']; } },
    ],
  },
  {
    id: 'mis_itarim_fin', context: 'system', title: 'El origen', text: ['…'], choices: [leave],
    onWin: (g) => { g.p.stardust = Math.max(0, (g.p.stardust ?? 0) - 2); g.setFlag('itarim_origen'); g.resonance(20); g.run.guildRep = (g.run.guildRep ?? 0) + 15; g.say('ITARIM', ['El heraldo se deshace. Antes de desaparecer, susurra: «El Sistema no es vuestro. Es nuestro.»', 'Polvo estelar −2 · +15 de reputación', reward(g, 'item', 3)], 'epic'); },
  },
  {
    id: 'mis_torneo', context: 'system', title: 'Torneo de gremios',
    setup: (_g, v) => { v.round = 1; },
    text: ['El Gran Torneo de gremios: tres duelos seguidos, sin descanso, ante todo Seúl.'],
    choices: [{ label: 'Primer duelo', tone: 'epic', run: (g) => { torneoDuel(g, 1); return []; } }, { label: 'Retirarse', run: () => ['Mejor otro año.'] }],
  },
  {
    id: 'mis_torneo_2', context: 'system', title: 'Torneo · semifinal', text: ['La grada ruge. Tu siguiente rival ya te espera.'],
    choices: [{ label: 'Semifinal', tone: 'epic', run: (g) => { torneoDuel(g, 2); return []; } }],
  },
  {
    id: 'mis_torneo_3', context: 'system', title: 'Torneo · final', text: ['La final. El campeón del año pasado te mira con una sonrisa.'],
    choices: [{ label: 'Final', tone: 'epic', run: (g) => { torneoDuel(g, 3); return []; } }],
  },
  ...[1, 2, 3].map((r): EventDef => ({
    id: `torneo_${r}`, context: 'system', title: 'Duelo', text: ['…'], choices: [leave],
    onWin: (g) => {
      g.heal(0.3, 0.3);
      if (r < 3) { g.say('TORNEO', [`Ganas el duelo ${r}. Recuperas algo de aliento.`], 'good'); g.startEvent(`mis_torneo_${r + 1}`); return; }
      g.run.guildRep = (g.run.guildRep ?? 0) + 15;
      g.giveUniqueReward('medalla_torneo');
      g.say('TORNEO', ['¡Campeón del torneo de gremios!', '+15 de reputación', reward(g, 'gold', 300 + lvl(g) * 20)], 'epic');
    },
    onLose: (g) => g.say('TORNEO', [`Caes en el duelo ${r}. El público aplaude igualmente.`, reward(g, 'exp', 60 + lvl(g) * 10 * r)], 'system'),
  })),

  // ===================================================================
  // V4 · CACERÍA DE LA FACCIÓN RIVAL (hordas → súbditos → rival)
  // ===================================================================
  {
    id: 'hunt_horda', context: 'system', title: 'La Cacería',
    text: (g) => {
      const h = g.run.hunt!;
      return [
        h.wins === 0 ? '[SISTEMA] Algo te ha marcado. Un portal se abre sin aviso en tu calle.' : 'Otra vez. Huelen tu maná.',
        `Son criaturas del ejército de ${h.lord}. Vienen a por ti.`,
        h.by === 'monarca' ? 'Los Monarcas no perdonan a quien lleva la luz de los Gobernantes… o a quien podría hacerlo.' : 'Los Gobernantes no toleran a quien camina hacia la oscuridad… o a quien podría hacerlo.',
      ];
    },
    choices: [
      { label: 'Luchar', tone: 'epic', run: (g) => { fight(g, 'hunt_horda', g.huntSpecs(0)); return []; } },
      { label: 'Huir por los tejados', hint: 'Pierdes oro y vida', run: (g) => { const lost = Math.round(g.p.gold * 0.15); g.p.gold -= lost; const d = g.hurt(0.25); return [`Escapas por poco. −${d} de vida y −${lost} de oro.`, 'Volverán.']; } },
    ],
    onWin: (g) => {
      const h = g.run.hunt!;
      h.wins++;
      g.resonance(4);
      if (h.wins >= 2) {
        h.stage = 1;
        h.wins = 0;
        g.say('LA CACERÍA', ['Entre los cuerpos encuentras una marca: el sello de un súbdito.', 'La próxima vez no enviarán soldados rasos.'], 'bad');
      }
    },
  },
  {
    id: 'hunt_subdito', context: 'system', title: 'Un súbdito del señor',
    text: (g) => [`Un general de ${g.run.hunt!.lord} cruza el portal en persona.`, '«Mi señor quiere tu cabeza. Nada personal.»'],
    choices: (g) => [
      { label: 'Enfrentarte al súbdito', tone: 'epic', run: () => { fight(g, 'hunt_subdito', g.huntSpecs(1)); return []; } },
      {
        label: 'Pedir ayuda a tu facción', hint: g.p.awakening ? 'Tu despertar responde' : 'Necesitas haber despertado',
        enabled: () => !!g.p.awakening,
        run: () => {
          const specs = g.huntSpecs(1);
          fight(g, 'hunt_subdito', specs);
          const c = g.run.combat;
          if (c && g.p.awakening?.faction === 'monarca') {
            c.log.push('Sombras que no son tuyas se alzan a tu lado: el Monarca de las Sombras te presta a uno de sus caballeros.');
            makeSummon(g, c, 'sombra_caballero_rojo', 1);
          } else if (c) {
            c.log.push('Una luz cálida te envuelve: la bendición de los Gobernantes.');
            for (const a of c.allies) a.statuses.push({ id: 'escudo', turns: 3, power: Math.round(a.maxHp * 0.3) });
          }
          return [];
        },
      },
      { label: 'Huir', hint: 'Pierdes stats unos días', run: () => { g.addTempMod('vit', -3, 4, 'Herida de la Cacería'); return ['Huyes herido. −3 VIT durante 4 días.']; } },
    ],
    onWin: (g) => {
      const h = g.run.hunt!;
      h.stage = 2;
      g.resonance(10);
      g.giveUniqueReward(g.run.hunt!.by === 'monarca' ? 'colmillo_rey' : 'pluma_alba');
      g.say('LA CACERÍA', ['El súbdito cae. Antes de morir, ríe:', `«No importa. ${h.rivalName} ya viene a por ti.»`], 'epic');
    },
  },
  {
    id: 'hunt_rival', context: 'system', title: 'El rival',
    text: (g) => {
      const h = g.run.hunt!;
      const n = g.run.nemesis;
      const isNem = !!n && h.rivalName === n.name;
      if (isNem) n!.revealed = true;
      return isNem
        ? [`Es ${n!.name}. El cazador con el que te has cruzado todo este tiempo.`, `Sus ojos brillan con el poder de ${h.lord}.`, '«Lo siento. Me ofrecieron algo que no podía rechazar… y tú eres el precio.»']
        : [`${h.rivalName}, el elegido de ${h.lord}, aparece frente a ti.`, '«Eres tú, entonces. Esperaba algo más.»'];
    },
    choices: (g) => [
      { label: 'Luchar a muerte', tone: 'epic', run: () => { fight(g, 'hunt_rival', g.huntSpecs(2), { names: [g.run.hunt!.rivalName] }); return []; } },
      {
        label: `Apelar a ${g.nemesisName()}`, hint: 'Solo si confía en ti', visible: () => !!g.run.nemesis?.revealed && g.run.hunt!.rivalName === g.run.nemesis?.name,
        enabled: () => (g.run.nemesis?.trust ?? 0) >= 40,
        run: () => {
          g.run.hunt!.stage = 3;
          g.run.nemesis!.defeated = true;
          g.resonance(20);
          g.recruit(g.makeCompanion(g.run.nemesis!.cls, rankAt(rankIndex(g.p.rank) + 1), g.p.level + 3, g.run.nemesis!.name, { loyalty: 95, wage: 0 }));
          return ['Le recuerdas todo lo que habéis vivido. Duda… y rompe el sello de su señor.', `${g.run.nemesis!.name} se une a ti.`, reward(g, 'stats', 5)];
        },
      },
      { label: 'Huir (volverá)', run: () => { g.run.hunt!.last = g.run.day; g.hurt(0.3); return ['Escapas, pero no por mucho tiempo.']; } },
    ],
    onWin: (g) => {
      const h = g.run.hunt!;
      h.stage = 3;
      if (g.run.nemesis && h.rivalName === g.run.nemesis.name) g.run.nemesis.defeated = true;
      g.resonance(30);
      g.addStats({ fue: 3, agi: 3, int: 3, vit: 3, per: 3 });
      g.giveUniqueReward('espada_rival');
      g.say('LA CACERÍA', [`${h.rivalName} ha caído.`, `${h.lord} tendrá que buscar otro elegido.`, '+3 a todo.'], 'epic');
      g.checkMega();
    },
  },

  // ===================================================================
  // V4 · EL OTRO CAZADOR (némesis)
  // ===================================================================
  {
    id: 'nem_encuentro', context: 'system', title: 'Otro cazador',
    text: (g) => {
      const n = g.run.nemesis!;
      return [`En la puerta de la Asociación te cruzas con ${n.name}, ${CLASSES[n.cls].name.toLowerCase()} de afinidad ${AFFINITIES[n.aff].name.toLowerCase()}.`, 'Despertasteis el mismo día. Te mira como quien mide a un rival.'];
    },
    choices: [
      { label: 'Proponer cooperar', run: (g) => { const n = g.run.nemesis!; n.met++; n.trust += 25; return ['Os repartís información de los portales de la zona.', reward(g, 'gold', 60 + lvl(g) * 6)]; } },
      { label: 'Retarle a un duelo', run: (g) => { const n = g.run.nemesis!; n.met++; n.trust -= 10; fight(g, 'nem_duelo', [{ def: '', level: lvl(g) + 1, rank: g.p.rank, hunter: { cls: n.cls, aff: n.aff } }], { names: [n.name], nonLethal: true }); return []; } },
      { label: 'Ignorarle', run: (g) => { g.run.nemesis!.met++; return ['Pasas de largo. Notas su mirada en la espalda.']; } },
    ],
  },
  {
    id: 'nem_duelo', context: 'system', title: 'Duelo',
    text: ['…'], choices: [leave],
    onWin: (g) => { const n = g.run.nemesis!; n.trust += 10; g.say('DUELO', [`${n.name} se levanta del suelo y se ríe. «La próxima vez no tendrás tanta suerte.»`, reward(g, 'exp', 60 + lvl(g) * 10)], 'good'); },
    onLose: (g) => { const n = g.run.nemesis!; n.trust -= 5; g.say('DUELO', [`${n.name} te tiende la mano para levantarte. «Aún te falta.»`], 'bad'); },
  },
  {
    id: 'nem_portal', context: 'system', title: 'Un portal compartido',
    text: (g) => {
      const n = g.run.nemesis!;
      return n.trust >= 0
        ? [`${n.name} te llama de madrugada: hay un portal que no puede cerrar solo.`]
        : [`Te enteras de que ${n.name} ha reclamado el portal que tú habías encontrado… y ha vendido tu información.`];
    },
    choices: (g) => {
      const n = g.run.nemesis!;
      return n.trust >= 0
        ? [
          { label: 'Ir con él', tone: 'epic', run: () => { n.met++; n.trust += 20; fight(g, 'nem_juntos', [spec(g, 0, { elite: true }), spec(g, 0, { elite: true })]); g.run.combat?.allies.push({ uid: 'nem', name: n.name, side: 'ally', role: 'companion', refId: n.cls, level: lvl(g), hp: 60 + lvl(g) * 12, maxHp: 60 + lvl(g) * 12, atk: 8 + lvl(g) * 2.6, mag: 8 + lvl(g) * 2.6, def: lvl(g), agi: 12 + lvl(g), crit: 10, evasion: 5, statuses: [], tags: [] }); return []; } },
          { label: 'Decirle que no', run: () => { n.met++; n.trust -= 10; return ['Cuelga sin despedirse.']; } },
        ]
        : [
          { label: 'Ir a pedirle cuentas', tone: 'bad', run: () => { n.met++; n.trust -= 15; fight(g, 'nem_cuentas', [{ def: '', level: lvl(g) + 2, rank: g.p.rank, hunter: { cls: n.cls, aff: n.aff } }, { def: '', level: lvl(g), rank: g.p.rank, hunter: { cls: g.rng.pick(BASE_CLASSES), aff: g.rng.pick(['fuego', 'sombra', 'tierra']) } }], { names: [n.name, 'Su socio'], nonLethal: true }); return []; } },
          { label: 'Dejarlo pasar', run: () => { n.met++; n.trust += 5; return ['No merece la pena. Por ahora.']; } },
        ];
    },
  },
  {
    id: 'nem_juntos', context: 'system', title: 'Juntos', text: ['…'], choices: [leave],
    onWin: (g) => g.say('PORTAL', [`Salís del portal cubiertos de polvo. ${g.nemesisName()} sonríe por primera vez.`, reward(g, 'item', 1)], 'good'),
  },
  {
    id: 'nem_cuentas', context: 'system', title: 'Cuentas pendientes', text: ['…'], choices: [leave],
    onWin: (g) => { g.run.nemesis!.trust -= 10; g.say('CUENTAS', ['Le dejas en el suelo. Te mira con odio.', reward(g, 'gold', 120 + lvl(g) * 10)], 'good'); },
  },
  {
    id: 'nem_decision', context: 'system', title: 'El otro cazador',
    text: (g) => {
      const n = g.run.nemesis!;
      if (g.run.hunt && g.run.hunt.rivalName === n.name && g.run.hunt.stage < 3) return [`${n.name} lleva días sin aparecer. Dicen que alguien con mucho poder le ha hecho una oferta.`];
      return n.trust >= 30 ? [`${n.name} viene a verte. «He pensado mucho. Quiero luchar contigo, no contra ti.»`] : n.trust < 0 ? [`${n.name} te espera en un callejón con el arma desenvainada. «Solo puede quedar uno de los dos.»`] : [`${n.name} se despide: se marcha a otro país.`];
    },
    choices: (g) => {
      const n = g.run.nemesis!;
      if (g.run.hunt && g.run.hunt.rivalName === n.name && g.run.hunt.stage < 3) return [{ label: 'Tener un mal presentimiento', run: () => { n.met++; return []; } }];
      if (n.trust >= 30) return [
        { label: 'Aceptarle en tu grupo', enabled: () => g.run.companions.length < 2, run: () => { n.met++; n.defeated = true; g.recruit(g.makeCompanion(n.cls, g.p.rank, lvl(g) + 1, n.name, { loyalty: 90, wage: 0 })); return [`${n.name} se une a tu grupo. Lealtad 90.`]; } },
        { label: 'Seguir cada uno su camino', run: () => { n.met++; n.defeated = true; return ['Os dais la mano.', reward(g, 'stats', 3)]; } },
      ];
      if (n.trust < 0) return [
        { label: 'Luchar', tone: 'bad', run: () => { n.met++; fight(g, 'nem_final', [{ def: '', level: lvl(g) + 4, rank: rankAt(rankIndex(g.p.rank) + 1), boss: true, story: true, hunter: { cls: n.cls, aff: n.aff } }], { names: [n.name] }); return []; } },
        { label: 'Pagarle para que se vaya', enabled: () => g.p.gold >= 300, run: () => { n.met++; n.defeated = true; g.p.gold -= 300; return ['Coge el dinero y desaparece. Algo te dice que no será la última vez que oigas su nombre.']; } },
      ];
      return [{ label: 'Despedirse', run: () => { n.met++; n.defeated = true; return ['Buena suerte.']; } }];
    },
  },
  {
    id: 'nem_final', context: 'system', title: 'Solo uno', text: ['…'], choices: [leave],
    onWin: (g) => { g.run.nemesis!.defeated = true; g.resonance(15); g.giveUniqueReward('espada_rival'); g.say('NÉMESIS', [`${g.nemesisName()} cae. Ya no te perseguirá.`], 'epic'); },
  },

  // ===================================================================
  // V4 · ENCUENTROS EN MAZMORRA
  // ===================================================================
  {
    id: 'd_supervivientes', context: 'dungeon', title: 'Supervivientes', weight: 0.6,
    condition: (g) => g.run.companions.length < 3 && !g.run.portalAllies?.length,
    text: ['Dos cazadores heridos te apuntan con sus armas. Detrás de ellos, los cuerpos de su equipo.', '«¡No dispares! Nuestro grupo… no queda nadie. Déjanos ir contigo hasta el jefe.»'],
    choices: [
      {
        label: 'Que vengan contigo', run: (g) => {
          const names = ['Seo-Jin', 'Dong-Wook', 'Ha-Rin', 'Joon', 'Mi-Rae', 'Kyung'];
          const picked = g.rng.sample(names, 2);
          for (const nm of picked) {
            const c = g.makeCompanion(g.rng.pick(BASE_CLASSES), g.p.rank, Math.max(1, lvl(g) - 1), nm, { daysLeft: 0, wage: 0, loyalty: 50 });
            c.hp = Math.round(c.maxHp * 0.6);
            g.run.companions.push(c);
            (g.run.portalAllies ??= []).push(c.uid);
          }
          if (g.rng.chance(0.3)) g.setFlag('traidor', 1);
          return [`${picked.join(' y ')} se unen a ti hasta salir del portal.`];
        },
      },
      { label: 'Darles una poción y seguir solo', enabled: (g) => g.countItem('pocion_s') + g.countItem('pocion_m') > 0, run: (g) => { if (!g.consume('pocion_s')) g.consume('pocion_m'); g.align(2); return ['Te dan las gracias y se marchan hacia la salida.', reward(g, 'gold', 40 + lvl(g) * 4)]; } },
      { label: 'Ignorarlos', run: (g) => { g.align(-1); return ['Sigues adelante.']; } },
    ],
  },
  {
    id: 'd_traidor', context: 'dungeon', title: 'Un cuchillo en la espalda', weight: 4,
    condition: (g) => !!g.flag('traidor') && g.run.companions.some((c) => g.run.portalAllies?.includes(c.uid)),
    text: (g) => {
      const c = g.run.companions.find((x) => g.run.portalAllies?.includes(x.uid))!;
      return [`${c.name} se queda atrás. Cuando te giras, tiene el arma en alto.`, '«¿De verdad creías que su equipo murió por los monstruos?»'];
    },
    choices: [
      {
        label: 'Defenderte', tone: 'bad', run: (g) => {
          g.setFlag('traidor', 0);
          const c = g.run.companions.find((x) => g.run.portalAllies?.includes(x.uid))!;
          g.run.companions = g.run.companions.filter((x) => x !== c);
          startCombat(g, [{ def: '', level: lvl(g) + 2, rank: g.p.rank, elite: true, name: c.name, hunter: { cls: c.classId as BaseClassId, aff: g.rng.pick(['sombra', 'fuego', 'viento']) } }], { type: 'event', eventId: 'd_traidor_fin' }, false);
          return [];
        },
      },
    ],
  },
  {
    id: 'd_traidor_fin', context: 'system', title: 'Traición', text: ['…'], choices: [leave],
    onWin: (g) => { g.align(1); g.say('TRAICIÓN', ['El traidor cae. Llevaba encima el botín de su antiguo equipo.', reward(g, 'item', 2), reward(g, 'gold', 100 + lvl(g) * 8)], 'good'); },
  },
  {
    id: 'd_gremio_rival', context: 'dungeon', title: 'Gremio rival', weight: 1.1, minDay: 4,
    text: ['Un grupo con el emblema de un gremio rival te corta el paso.', '«Este portal es nuestro. Deja lo que hayas encontrado y lárgate.»'],
    choices: [
      { label: 'Pagar (25 % de tu oro)', run: (g) => { const n = Math.round(g.p.gold * 0.25); g.p.gold -= n; return [`Les das ${n} de oro. Se ríen y te dejan pasar.`]; } },
      { label: 'Negociar', hint: 'PER', enabled: () => true, run: (g) => per(g) >= 20 + rankIndex(g.p.rank) * 5 ? ['Les recuerdas que la Asociación vigila este portal. Se retiran refunfuñando.', reward(g, 'exp', 40 + lvl(g) * 6)] : ['No te creen. Te empujan contra la pared y se llevan algo de oro.', `−${(() => { const n = Math.round(g.p.gold * 0.15); g.p.gold -= n; return n; })()} de oro`] },
      { label: 'Luchar', tone: 'epic', run: (g) => { const r = g.p.rank; fight(g, 'd_gremio_rival_fin', [0, 1, 2].map((i) => ({ def: '', level: lvl(g) + (i === 0 ? 1 : 0), rank: r, hunter: { cls: g.rng.pick(BASE_CLASSES), aff: g.rng.pick(AFFINITY_IDS) } }))); return []; } },
    ],
  },
  {
    id: 'd_gremio_rival_fin', context: 'system', title: 'Gremio rival', text: ['…'], choices: [leave],
    onWin: (g) => g.say('GREMIO RIVAL', ['Huyen dejando atrás sus mochilas.', reward(g, 'gold', 120 + lvl(g) * 10), reward(g, 'consumable')], 'good'),
  },
  {
    id: 'd_cazadores_malvados', context: 'dungeon', title: 'Cazadores sin escrúpulos', weight: 1, minDay: 6,
    text: ['Oyes gritos. Dos cazadores están dejando atrás a un porteador herido como cebo para los monstruos.', '«Es lo que hay. Los porteadores son baratos.»'],
    choices: [
      { label: 'Intervenir', tone: 'epic', run: (g) => { g.align(3); fight(g, 'd_cazadores_fin', [0, 1].map(() => ({ def: '', level: lvl(g) + 1, rank: g.p.rank, hunter: { cls: g.rng.pick(BASE_CLASSES), aff: g.rng.pick(AFFINITY_IDS) } }))); return []; } },
      { label: 'Mirar a otro lado', run: (g) => { g.align(-3); return ['Te alejas. Los gritos se apagan.']; } },
    ],
  },
  {
    id: 'd_cazadores_fin', context: 'system', title: 'Rescate', text: ['…'], choices: [leave],
    onWin: (g) => { g.run.guildRep = (g.run.guildRep ?? 0) + 5; g.say('RESCATE', ['El porteador te da las gracias llorando. La Asociación sabrá de esto.', '+5 de reputación', reward(g, 'stats', 2)], 'good'); },
  },
  {
    id: 'd_rojo_historia', context: 'system', title: 'El portal rojo se alarga',
    setup: (g, v) => { v.story = g.rng.int(0, 2); },
    text: (_g, v) => [
      [
        '[SISTEMA] El portal ha cambiado. Ya no estás en una mazmorra: es un mundo de nieve infinita.',
        'Una aldea de elfos de las nieves se prepara para la guerra. Su jefe, Baruka, te ha visto.',
      ],
      [
        '[SISTEMA] El portal se expande. Bajo tus pies, una ciudad entera sumergida en la oscuridad.',
        'Cientos de ojos se abren en las ventanas. Algo grande reina en esta ciudad.',
      ],
      [
        '[SISTEMA] El portal te arrastra a un castillo que sube hasta el cielo.',
        'En cada piso, un demonio guarda la escalera. En lo más alto, alguien te espera.',
      ],
    ][Number(v.story)],
    choices: (g, v) => [
      { label: 'Avanzar hacia el corazón del portal', tone: 'epic', run: () => { if (Number(v.story) === 0) g.setFlag('baruka', 1); if (Number(v.story) === 2) g.setFlag('castillo', 1); return ['El portal tiene 3 salas más. No hay salida hasta el final.']; } },
      { label: 'Explorar con cuidado', run: () => [reward(g, 'consumable'), 'Encuentras provisiones de otro cazador que no tuvo tanta suerte.'] },
    ],
  },
  {
    id: 'd_baruka', context: 'dungeon', title: 'Baruka', weight: 8, once: true,
    condition: (g) => !!g.flag('baruka') && g.run.dungeon?.kind === 'rojo',
    text: ['El jefe de los elfos de las nieves salta desde un árbol. Su daga brilla con escarcha.', '«Humano. Has matado a mis hermanos. Tu sangre teñirá la nieve.»'],
    choices: [{ label: 'Luchar contra Baruka', tone: 'epic', run: (g) => { fight(g, 'd_baruka', [{ def: 'elfo_hielo', level: lvl(g) + 4, rank: g.p.rank, boss: true, story: true, name: 'Baruka' }, { def: 'elfo_hielo', level: lvl(g), rank: g.p.rank, minion: true }]); return []; } }],
    onWin: (g) => { g.giveUniqueReward('daga_baruka'); g.say('BARUKA', ['Baruka cae sobre la nieve. Su daga es tuya.'], 'epic'); },
  },
  {
    id: 'd_castillo_avaricia', context: 'dungeon', title: 'El tesoro del castillo', weight: 8, once: true,
    condition: (g) => !!g.flag('castillo') && g.run.dungeon?.kind === 'rojo',
    text: ['En una sala de oro, sobre un pedestal, flota un orbe negro que late como un corazón.', 'Un demonio con una corona de llamas lo protege.'],
    choices: [
      { label: 'Desafiar al guardián', tone: 'epic', run: (g) => { fight(g, 'd_castillo_avaricia', [{ def: 'jefe_demonio', level: lvl(g) + 3, rank: g.p.rank, boss: true, name: 'Guardián de la avaricia' }]); return []; } },
      { label: 'No tocar nada', run: () => ['A veces lo más sabio es no ser avaricioso.'] },
    ],
    onWin: (g) => { g.giveUniqueReward('orbe_avaricia'); g.say('CASTILLO', ['El orbe se posa en tu mano. Notas cómo tu magia se desborda.'], 'epic'); },
  },
  {
    id: 'd_polvo_estelar', context: 'dungeon', title: 'Polvo estelar', weight: 0.8, minDay: 8, minRank: 'D',
    text: (g) => [
      'Una grieta en la pared deja escapar un polvo que brilla como un cielo nocturno.',
      (g.p.stardust ?? 0) === 0 ? 'Los cazadores lo llaman «polvo estelar». Dicen que da un poder enorme. Dicen también que nadie lo ha usado dos veces y ha seguido siendo el mismo.' : `Ya lo has probado ${g.p.stardust} ${(g.p.stardust ?? 0) === 1 ? 'vez' : 'veces'}. Tu cuerpo lo pide.`,
    ],
    choices: [
      {
        label: 'Absorberlo', tone: 'bad', hint: 'Poder a cambio de vida; cada vez peor', run: (g) => {
          g.p.stardust = (g.p.stardust ?? 0) + 1;
          const n = g.p.stardust;
          g.addStats({ fue: 2, int: 2 });
          g.resonance(8);
          g.addTempMod('vit', -n, 5 + n, 'Polvo estelar');
          const lines = ['El polvo entra en tus venas. Todo brilla demasiado.', '+2 FUE, +2 INT, +6 % de daño permanente.', `−${n * 5} % de vida máxima permanente y −${n} VIT durante ${5 + n} días.`];
          if (n >= 3 && !g.flag('itarim')) { g.setFlag('itarim', 1); lines.push('[SISTEMA] Algo te observa desde más allá de las estrellas. Itarim sabe tu nombre.'); }
          return lines;
        },
      },
      { label: 'Guardarlo para venderlo', run: (g) => [reward(g, 'gold', 150 + lvl(g) * 10)] },
      { label: 'Sellar la grieta', run: (g) => { g.align(2); return ['Tapas la grieta con escombros.']; } },
    ],
  },
  {
    id: 'd_itarim', context: 'dungeon', title: 'El heraldo de Itarim', weight: 6, once: true,
    condition: (g) => !!g.flag('itarim'),
    text: ['La sala se llena de estrellas. Una figura sin rostro desciende del techo.', '«Has bebido de nosotros. Ahora nos perteneces… o demuéstranos que no.»'],
    choices: [
      { label: 'Luchar', tone: 'epic', run: (g) => { fight(g, 'd_itarim', [{ def: 'heraldo_itarim', level: lvl(g) + 4, rank: rankAt(rankIndex(g.p.rank) + 1), boss: true, story: true }, { def: 'engendro_estelar', level: lvl(g), rank: g.p.rank, minion: true }]); return []; } },
      { label: 'Aceptar su regalo', tone: 'bad', run: (g) => { g.giveUniqueReward('corona_estelar'); g.p.stardust = (g.p.stardust ?? 0) + 1; return ['Una corona de luz se posa en tu frente. Te sientes invencible. Duele.']; } },
    ],
    onWin: (g) => { g.p.stardust = Math.max(0, (g.p.stardust ?? 0) - 2); g.resonance(20); g.say('ITARIM', ['El heraldo se deshace en polvo. Parte de la corrupción abandona tu cuerpo.', 'Polvo estelar −2.', reward(g, 'item', 3)], 'epic'); },
  },

  // ===================================================================
  // V4 · VIAJES
  // ===================================================================
  {
    id: 'tr_eeuu', context: 'system', title: 'Nueva York', character: 'thomas-andre',
    text: ['Thomas Andre te recibe en la sede del gremio Scavenger con un apretón de manos que casi te rompe los dedos.', '«Así que tú eres el coreano del que habla todo el mundo. Demuéstralo.»'],
    choices: [
      { label: 'Entrenar con el Scavenger', run: (g) => { g.addStats({ fue: 2, vit: 2 }); return ['Entrenas con la élite de Estados Unidos.', '+2 FUE, +2 VIT']; } },
      { label: 'Pedir un portal difícil', tone: 'epic', run: (g) => { fight(g, 'tr_eeuu_portal', [{ def: 'grotesco', level: lvl(g) + 3, rank: rankAt(rankIndex(g.p.rank) + 1), elite: true }, { def: 'grotesco', level: lvl(g) + 2, rank: g.p.rank }]); return []; } },
    ],
  },
  {
    id: 'tr_eeuu_portal', context: 'system', title: 'El Scavenger', text: ['…'], choices: [leave],
    onWin: (g) => { g.giveUniqueReward('escudo_scavenger'); g.say('SCAVENGER', ['Thomas Andre aplaude. «Vale. Ahora sí.» Te regala la insignia del gremio.'], 'epic'); },
  },
  {
    id: 'tr_china', context: 'system', title: 'Pekín', character: 'liu-zhigang',
    text: ['Liu Zhigang te espera en lo alto de la Gran Muralla. Su espada no hace ruido al salir de la vaina.', '«Muéstrame tu esgrima.»'],
    choices: [
      { label: 'Combatir con él (amistoso)', tone: 'epic', run: (g) => { fight(g, 'tr_china_duelo', [{ def: '', level: lvl(g) + 6, rank: 'S', boss: true, hunter: { cls: 'guerrero', aff: 'viento' } }], { names: ['Liu Zhigang'], nonLethal: true }); return []; } },
      { label: 'Observar su entrenamiento', run: (g) => { g.addStats({ agi: 2, per: 2 }); return ['Ves cosas que no sabías posibles.', '+2 AGI, +2 PER']; } },
    ],
  },
  {
    id: 'tr_china_duelo', context: 'system', title: 'Liu Zhigang', text: ['…'], choices: [leave],
    onWin: (g) => { g.giveUniqueReward('pergamino_liu'); g.say('LIU ZHIGANG', ['Liu baja la espada, sorprendido. «Toma. Tú le darás mejor uso.»'], 'epic'); },
    onLose: (g) => g.say('LIU ZHIGANG', ['«No está mal. Vuelve cuando seas más fuerte.»', reward(g, 'exp', 80 + lvl(g) * 12)], 'system'),
  },
  {
    id: 'tr_japon', context: 'system', title: 'Tokio',
    text: ['Goto Ryuji, el cazador más fuerte de Japón, te recibe con frialdad.', '«Corea siempre ha ido por detrás. Veamos si tú eres distinto.»'],
    choices: [
      { label: 'Aceptar su prueba', tone: 'epic', run: (g) => { fight(g, 'tr_japon_prueba', [{ def: 'gigante_hielo', level: lvl(g) + 3, rank: rankAt(rankIndex(g.p.rank) + 1), elite: true }, { def: 'grotesco', level: lvl(g) + 3, rank: g.p.rank, elite: true }]); return []; } },
      { label: 'Visitar un santuario', run: (g) => { g.heal(1, 1); g.resonance(6); return ['Rezas en silencio. Te sientes en calma.']; } },
    ],
  },
  {
    id: 'tr_japon_prueba', context: 'system', title: 'Goto Ryuji', text: ['…'], choices: [leave],
    onWin: (g) => g.say('GOTO RYUJI', ['Goto asiente, por fin. «Retiro lo dicho.»', reward(g, 'item', 3), reward(g, 'stats', 3)], 'epic'),
  },
  {
    id: 'tr_europa', context: 'system', title: 'París',
    text: ['Élodie Marchand, caballera de la Orden de París, te lleva a Notre-Dame. Bajo el altar se abre un portal negro.', '«Llevamos meses conteniéndolo. Los muertos no paran de salir.»'],
    choices: [
      { label: 'Entrar con la Orden', tone: 'epic', run: (g) => { fight(g, 'tr_europa_portal', [{ def: 'caballero_maldito', level: lvl(g) + 2, rank: g.p.rank, elite: true }, { def: 'espectro_cripta', level: lvl(g) + 1, rank: g.p.rank }, { def: 'espectro_cripta', level: lvl(g) + 1, rank: g.p.rank }]); return []; } },
      { label: 'Estudiar en su biblioteca', run: (g) => { g.addStats({ int: 2, per: 2 }); return ['Lees sobre los Monarcas y los Gobernantes. +2 INT, +2 PER.', 'Hay un nombre que se repite: Ashborn.']; } },
    ],
  },
  {
    id: 'tr_europa_portal', context: 'system', title: 'La Orden de París', text: ['…'], choices: [leave],
    onWin: (g) => { g.giveUniqueReward('sello_orden'); g.say('LA ORDEN', ['Élodie te entrega el sello de la Orden. «Siempre serás bienvenido en París.»'], 'epic'); },
  },
  {
    id: 'tr_jeju', context: 'system', title: 'La incursión de Jeju', character: 'choi-jong-in',
    text: ['Decenas de cazadores de rango S esperan en el muelle. La isla, al fondo, está cubierta de nidos.', 'Choi Jong-In repasa el plan: «Primero las obreras. Luego, la reina.»'],
    choices: [
      { label: 'Ir en primera línea', tone: 'epic', run: (g) => { fight(g, 'tr_jeju_frente', [{ def: 'hormiga_alada', level: lvl(g) + 3, rank: g.p.rank, elite: true }, { def: 'hormiga', level: lvl(g) + 2, rank: g.p.rank }, { def: 'hormiga', level: lvl(g) + 2, rank: g.p.rank }]); return []; } },
      { label: 'Ir en retaguardia', run: (g) => [reward(g, 'exp', 100 + lvl(g) * 15)] },
    ],
  },
  {
    id: 'tr_jeju_frente', context: 'system', title: 'Primera línea', text: ['…'], choices: [leave],
    onWin: (g) => { g.resonance(12); g.say('JEJU', ['Abres camino para los demás. Los cazadores coreanos gritan tu nombre.', reward(g, 'item', 3), reward(g, 'stats', 3)], 'epic'); },
  },
  {
    id: 'tr_any_mercado', context: 'city', title: 'Mercado de reliquias', option: 'Mercado de reliquias local', optionDesc: 'Objetos de otro país. 0 días.', cost: 0,
    condition: (g) => !!g.run.travel,
    text: ['Un mercado lleno de objetos de portales que nunca has visto.'],
    choices: [
      { label: 'Comprar un objeto raro (250)', enabled: (g) => g.p.gold >= 250, run: (g) => { g.p.gold -= 250; return [reward(g, 'item', 2)]; } },
      { label: 'Comprar esencias (120)', enabled: (g) => g.p.gold >= 120, run: (g) => { g.p.gold -= 120; g.addItem(makeMaterial(g.uid('i'), 'esencia_c', 2)); return ['+2 esencias.']; } },
      leave,
    ],
  },
  {
    id: 'tr_any_cazadores', context: 'city', title: 'Cazadores locales', option: 'Un grupo local busca refuerzos', optionDesc: '1 día.', cost: 1,
    condition: (g) => !!g.run.travel,
    text: ['Un grupo de cazadores locales necesita a alguien más para un portal de su ciudad.'],
    choices: [
      { label: 'Ayudarles', tone: 'epic', run: (g) => { fight(g, 'tr_any_cazadores', [spec(g, 1, { elite: true }), spec(g, 0)]); return []; } },
      leave,
    ],
    onWin: (g) => g.say('CAZADORES LOCALES', ['Te invitan a cenar y te pagan bien.', reward(g, 'gold', 150 + lvl(g) * 12), reward(g, 'consumable')], 'good'),
  },

  // ===================================================================
  // V4 · PERSONAJES SEGÚN LA FACCIÓN Y CONTINUIDAD
  // ===================================================================
  {
    id: 'c_jinwoo_2', context: 'city', character: 'sung-jin-woo', title: 'El hombre de negro vuelve', repeatable: true, once: true,
    option: 'La sombra del tejado ha vuelto', optionDesc: '1 día.', cost: 1, minDay: 18, rare: true, weight: 2,
    condition: (g) => !!g.flag('jinwoo_1') && !g.flag('jinwoo_2'),
    text: ['El hombre de negro te espera junto a un portal que nadie más ve.', '«El día del Gran Portal no estarás solo. Pero antes quiero ver de qué estás hecho.»'],
    choices: [
      { label: 'Entrar con él', tone: 'epic', run: (g) => { fight(g, 'c_jinwoo_2', [spec(g, 1, { elite: true }), spec(g, 1, { elite: true }), spec(g, 1, { boss: true })]); g.run.combat?.allies.push(...[0, 1].map((i) => ({ uid: `jw${i}`, name: i ? 'Beru' : 'Igris', side: 'ally' as const, role: 'summon' as const, refId: i ? 'sombra_hormiga' : 'sombra_caballero_rojo', level: lvl(g), hp: 80 + lvl(g) * 14, maxHp: 80 + lvl(g) * 14, atk: 10 + lvl(g) * 3, mag: 10 + lvl(g) * 3, def: lvl(g), agi: 20 + lvl(g), crit: 15, evasion: 10, statuses: [], tags: ['sombra'], summonTurns: 999 }))); return []; } },
      { label: 'Aún no estás preparado', run: () => ['«Lo estarás.» Desaparece en su sombra.'] },
    ],
    onWin: (g) => { g.setFlag('jinwoo_2', 1); g.resonance(20); g.say('SUNG JIN-WOO', ['«Bien. El último día, mira tu sombra.»', '[SISTEMA] Sung Jin-Woo te ayudará en el Gran Portal.'], 'epic'); },
  },
  {
    id: 'c_cha_2', context: 'city', character: 'cha-hae-in', title: 'Cha Hae-In te busca', repeatable: true, once: true,
    option: 'Cha Hae-In quiere volver a verte', optionDesc: '0 días.', cost: 0, minDay: 12, rare: true, weight: 1.5,
    condition: (g) => !!g.flag('cha_1') && !g.flag('cha_2'),
    text: ['«La última vez me salvaste la espalda. El gremio de los Cazadores prepara una incursión grande. Te quiero allí.»'],
    choices: [
      { label: 'Aceptar', run: (g) => { g.setFlag('cha_2', 1); g.addStats({ agi: 3, fue: 2 }); return ['La incursión sale bien. Cha Hae-In te regala su confianza… y un consejo de esgrima.', '+3 AGI, +2 FUE', reward(g, 'item', 2)]; } },
      leave,
    ],
  },
  {
    id: 'c_faccion', context: 'city', title: 'La llamada de tu facción', once: true,
    option: 'Tu despertar resuena con alguien', optionDesc: '0 días.', cost: 0, minDay: 10, weight: 1.2,
    condition: (g) => !!g.p.awakening,
    text: (g) => g.p.awakening!.faction === 'monarca'
      ? ['Tu sombra se alarga sola hasta un callejón. Allí, un caballero de armadura negra hinca la rodilla.', '«Mi señor me envía. Los Monarcas cuidan de los suyos.»']
      : ['Go Gun-Hee, el presidente de la Asociación, te recibe en su despacho. Sus ojos brillan con una luz que no es humana.', '«Un Gobernante me habla. Y me ha hablado de ti.»'],
    choices: (g) => g.p.awakening!.faction === 'monarca'
      ? [
        { label: 'Aceptar al caballero', tone: 'epic', enabled: () => g.p.shadows.length < 6 && !g.p.shadows.includes('sombra_caballero'), run: () => { g.addShadow('sombra_caballero'); return ['Un caballero de sombra se une a ti de forma permanente.']; } },
        { label: 'Pedirle que te entrene', run: () => [reward(g, 'stats', 5)] },
      ]
      : [
        { label: 'Recibir la bendición', tone: 'epic', run: () => { g.addStats({ vit: 3, int: 3 }); g.heal(1, 1); return ['La luz te atraviesa. +3 VIT, +3 INT.']; } },
        { label: 'Pedir información sobre los Monarcas', run: () => { if (g.run.hunt) g.run.hunt.last = g.run.day + 3; return ['«Te dejarán en paz unos días. Aprovecha.»', reward(g, 'exp', 80 + lvl(g) * 10)]; } },
      ],
  },
  {
    id: 'c_eco', context: 'city', title: 'Un eco del pasado', rare: true, weight: 0.6, once: true,
    option: 'Alguien con un rostro familiar te espera', optionDesc: '0 días.', cost: 0, minDay: 5,
    condition: (g) => (g.meta.echoes ?? []).length > 0,
    setup: (g, v) => { const e = g.rng.pick(g.meta.echoes); v.name = e.name; v.aff = e.affinity; v.res = e.result; v.lvl = e.level; },
    text: (_g, v) => [`Un cazador llamado ${v.name} te mira como si te conociera de otra vida.`, v.res === 'win' ? '«Yo crucé el Gran Portal. Te diré cómo.»' : '«Yo no lo conseguí. No cometas mis errores.»'],
    choices: (_g, v) => [
      { label: 'Escuchar su consejo', run: (g) => [v.res === 'win' ? reward(g, 'stats', 4) : reward(g, 'exp', 100 + lvl(g) * 12)] },
      { label: 'Batirte con su eco', tone: 'epic', run: (g) => { fight(g, 'c_eco', [{ def: '', level: Math.max(lvl(g) + 2, Number(v.lvl)), rank: g.p.rank, hunter: { cls: g.rng.pick(BASE_CLASSES), aff: String(v.aff) as 'fuego' } }], { names: [`Eco de ${v.name}`], nonLethal: true }); return []; } },
    ],
    onWin: (g) => g.say('ECO', ['El eco se disuelve con una sonrisa.', reward(g, 'item', 2)], 'good'),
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
