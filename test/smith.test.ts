import { beforeAll, describe, expect, it } from 'vitest';

beforeAll(() => {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage;
});

import { Game } from '../src/core/game';
import { defaultMeta } from '../src/core/meta';
import { makeEquipment, makeMaterial } from '../src/core/loot';
import { TEST_QUESTIONS } from '../src/data/test-questions';

function newGame(): Game {
  const answers = TEST_QUESTIONS.slice(0, 8).map((q) => ({ question: q.id, answer: 0 }));
  return Game.create(defaultMeta(), { name: 'T', portrait: 0, affinity: 'fuego', answers: answers as never, seed: 42 });
}

describe('herrero', () => {
  it('encanta el arma con una gema y la armadura protege', () => {
    const g = newGame();
    g.p.gold = 5000;
    g.addItem(makeMaterial(g.uid('i'), 'gema_veneno', 1), true);
    g.addItem(makeMaterial(g.uid('i'), 'gema_congelado', 1), true);
    const w = g.p.equipment.arma!;
    g.enchant(w, 'gema_veneno');
    expect(w.effect).toBe('veneno');
    expect(w.effectLv).toBe(1);
    const a = g.p.equipment.armadura!;
    g.enchant(a, 'gema_congelado');
    expect(a.ward).toBe('congelado');
    expect(g.countItem('gema_veneno')).toBe(0);
  });

  it('pule tres gemas en una pulida', () => {
    const g = newGame();
    g.p.gold = 5000;
    g.addItem(makeMaterial(g.uid('i'), 'gema_quemadura', 3), true);
    g.polishGem('quemadura');
    expect(g.countItem('gema_quemadura')).toBe(0);
    expect(g.countItem('gema_quemadura_2')).toBe(1);
    g.enchant(g.p.equipment.arma!, 'gema_quemadura_2');
    expect(g.p.equipment.arma!.effectLv).toBe(2);
    expect(g.p.equipment.arma!.tag).toBe('fuego');
  });

  it('fusiona el arma equipada con otra de la mochila y la deja equipada', () => {
    const g = newGame();
    g.p.gold = 5000;
    const old = g.p.equipment.arma!;
    const other = makeEquipment(g.rng, g.uid('i'), 3, 'raro', { slot: 'arma' });
    g.addItem(other, true);
    g.fuse(old, other);
    const now = g.p.equipment.arma!;
    expect(now).toBeTruthy();
    expect(now.uid).not.toBe(old.uid);
    expect(g.p.bag.some((b) => b.uid === other.uid)).toBe(false);
  });
});
