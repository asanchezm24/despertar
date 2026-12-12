import { EQUIP_BASES, ITEM_PREFIXES, RARITY_INFO, CONSUMABLES, MATERIALS } from '../data/items';
import { TAG_EFFECT, WEAPON_EFFECTS } from '../data/progression';
import type { Rng } from './rng';
import { rankIndex } from './player';
import {
  RARITIES, STAT_KEYS,
  type Consumable, type Equipment, type ExtraKey, type Item, type Material, type Rank, type Rarity, type Stats, type BaseClassId,
} from './types';

const BASE_RARITY_W = [70, 22, 6.5, 1.3, 0.2];

/** Tira la rareza según el rango del portal y un bono (PER, legado…). */
export function rollRarity(rng: Rng, rank: Rank, bonus = 0): Rarity {
  const ri = rankIndex(rank);
  const shift = 1 + ri * 0.55 + bonus;
  return rng.weighted(
    RARITIES.map((r, i) => ({ value: r, weight: BASE_RARITY_W[i] * Math.pow(shift, i) })),
  );
}

export const RANK_LEVEL: Record<Rank, [number, number]> = {
  E: [1, 6],
  D: [5, 13],
  C: [12, 21],
  B: [20, 29],
  A: [28, 37],
  S: [36, 48],
};

const EXTRA_KEYS: ExtraKey[] = ['crit', 'evasion', 'vida', 'mana', 'robo', 'oro', 'exp'];

export function makeEquipment(
  rng: Rng,
  uid: string,
  level: number,
  rarity: Rarity,
  opts: { slot?: Equipment['slot']; prefer?: BaseClassId | null; cursed?: boolean; baseId?: string } = {},
): Equipment {
  let pool = EQUIP_BASES.filter((b) => !opts.slot || b.slot === opts.slot);
  if (opts.prefer && rng.chance(0.55)) {
    const pref = pool.filter((b) => b.for?.includes(opts.prefer!));
    if (pref.length) pool = pref;
  }
  const base = (opts.baseId && EQUIP_BASES.find((b) => b.id === opts.baseId)) || rng.pick(pool);
  const info = RARITY_INFO[rarity];
  const power = (5 + level * 1.7) * info.mul;
  const bonus: Partial<Stats> = {};
  const extras: Equipment['extras'] = {};
  const nAff = info.affixes + (rng.chance(0.25) ? 1 : 0);
  for (let i = 0; i < nAff; i++) {
    if (rng.chance(0.6)) {
      const k = rng.pick(STAT_KEYS);
      bonus[k] = (bonus[k] ?? 0) + Math.max(1, Math.round((1 + level / 6) * (0.6 + rng.next() * 0.8)));
    } else {
      const k = rng.pick(EXTRA_KEYS);
      extras[k] = (extras[k] ?? 0) + rng.int(3, 8);
    }
  }
  let cursed = false;
  if (opts.cursed) {
    cursed = true;
    const k = rng.pick(STAT_KEYS);
    bonus[k] = (bonus[k] ?? 0) - Math.max(2, Math.round(level / 4));
  }
  const fem = !!base.fem;
  const agree = (w: string) => (fem && !/^del? /.test(w) && w.endsWith('o') ? `${w.slice(0, -1)}a` : w);
  const prefix = agree(rng.pick(ITEM_PREFIXES[rarity]));
  const tagRoll = rarity !== 'comun' && rng.chance(0.25);
  const tag = tagRoll ? rng.pick(['fuego', 'agua', 'rayo', 'tierra', 'viento', 'hielo', 'luz', 'sombra']) : undefined;
  // Efecto al golpear: solo armas no comunes. La afinidad decide el efecto; si no, veneno o sangrado.
  let effect: string | undefined;
  if (base.slot === 'arma' && rarity !== 'comun' && rng.chance(base.id === 'daga' ? 0.45 : 0.3)) {
    effect = tag ? TAG_EFFECT[tag] : base.id === 'daga' && rng.chance(0.6) ? 'veneno' : rng.pick(['veneno', 'sangrado']);
  }
  const fxAdj = effect ? ` ${agree(WEAPON_EFFECTS[effect].adj)}` : '';
  return {
    uid,
    kind: 'equipo',
    baseId: base.id,
    name: `${base.name} ${prefix}${fxAdj}${cursed ? (fem ? ' (maldita)' : ' (maldito)') : ''}`,
    slot: base.slot,
    rarity,
    plus: 0,
    atk: Math.round(power * base.atk),
    mag: Math.round(power * base.mag),
    def: Math.round(power * base.def * 0.8),
    bonus,
    extras,
    cursed,
    tag,
    effect,
    value: Math.round((10 + level * 4) * info.mul * info.mul * (cursed ? 0.3 : 1)),
  };
}

/** Ajusta el adjetivo del efecto en el nombre de un arma tras cambiar `it.effect` (fusión, reforja). */
export function renameForEffect(it: Equipment, oldEffect: string | undefined): void {
  const fem = !!EQUIP_BASES.find((b) => b.id === it.baseId)?.fem;
  const agree = (w: string) => (fem && !/^del? /.test(w) && w.endsWith('o') ? `${w.slice(0, -1)}a` : w);
  const suffix = / \(maldit[oa]\)$/.exec(it.name)?.[0] ?? '';
  let core = suffix ? it.name.slice(0, -suffix.length) : it.name;
  if (oldEffect && WEAPON_EFFECTS[oldEffect]) {
    const adj = ` ${agree(WEAPON_EFFECTS[oldEffect].adj)}`;
    if (core.endsWith(adj)) core = core.slice(0, -adj.length);
  }
  const fx = it.effect && WEAPON_EFFECTS[it.effect] ? ` ${agree(WEAPON_EFFECTS[it.effect].adj)}` : '';
  it.name = `${core}${fx}${suffix}`;
}

export function makeConsumable(uid: string, id: string, qty = 1): Consumable {
  return { uid, kind: 'consumible', id, qty };
}

export function makeMaterial(uid: string, id: string, qty = 1): Material {
  return { uid, kind: 'material', id, qty };
}

export function materialForRank(rank: Rank): string {
  const i = rankIndex(rank);
  return i <= 1 ? 'esencia_e' : i <= 3 ? 'esencia_c' : 'esencia_a';
}

/** Consumible aleatorio ponderado por rareza y rango. */
export function randomConsumableId(rng: Rng, rank: Rank): string {
  const ri = rankIndex(rank);
  const w: Record<Rarity, number> = { comun: 60, raro: 25 + ri * 4, epico: 6 + ri * 3, legendario: 1 + ri, mitico: 0.15 + ri * 0.1 };
  return rng.weighted(Object.values(CONSUMABLES).map((c) => ({ value: c.id, weight: w[c.rarity] })));
}

export function itemName(it: Item): string {
  if (it.kind === 'equipo') return `${it.name}${it.plus ? ` +${it.plus}` : ''}`;
  if (it.kind === 'consumible') return CONSUMABLES[it.id]?.name ?? it.id;
  return MATERIALS[it.id]?.name ?? it.id;
}

export function itemIcon(it: Item): string {
  if (it.kind === 'equipo') return it.slot === 'arma' ? '⚔️' : it.slot === 'armadura' ? '🛡️' : '💍';
  if (it.kind === 'consumible') return CONSUMABLES[it.id]?.icon ?? '•';
  return MATERIALS[it.id]?.icon ?? '•';
}

export function itemValue(it: Item): number {
  if (it.kind === 'equipo') return Math.round(it.value * (1 + it.plus * 0.25));
  if (it.kind === 'consumible') return Math.round((CONSUMABLES[it.id]?.price ?? 10) * 0.4) * it.qty;
  return (MATERIALS[it.id]?.price ?? 5) * it.qty;
}
