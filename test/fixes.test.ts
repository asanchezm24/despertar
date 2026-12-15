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
import { bestWeekly, defaultMeta } from '../src/core/meta';
import { makeEquipment, makeMaterial } from '../src/core/loot';
import { GEMS } from '../src/data/gems';
import { TEST_QUESTIONS } from '../src/data/test-questions';

function newGame(seed = 42): Game {
  const answers = TEST_QUESTIONS.slice(0, 8).map((q) => ({ question: q.id, answer: 0 }));
  return Game.create(defaultMeta(), { name: 'T', portrait: 0, affinity: 'fuego', answers: answers as never, seed });
}

describe('correcciones de la revisión 3', () => {
  it('una sombra no se repite y da XP si ya la tienes', () => {
    const g = newGame();
    expect(g.addShadow('sombra_caballero')).toBe(true);
    expect(g.addShadow('sombra_caballero')).toBe(false);
    expect(g.p.shadows.filter((s) => s === 'sombra_caballero').length).toBe(1);
    expect(g.p.shadowXp?.sombra_caballero).toBe(5);
  });

  it('los guardados con sombras repetidas se limpian al cargar', () => {
    const g = newGame();
    g.p.shadows = ['sombra_caballero', 'sombra_caballero', 'sombra_hormiga'];
    const g2 = new Game(structuredClone(g.run), g.meta);
    expect(g2.p.shadows).toEqual(['sombra_caballero', 'sombra_hormiga']);
  });

  it('las runs con Amenaza antigua pasan a su Pacto', () => {
    const g = newGame();
    g.run.pact = undefined;
    g.run.threat = 4;
    const g2 = new Game(structuredClone(g.run), g.meta);
    expect(g2.pact('nivel')).toBe(1);
    expect(g2.pact('descanso')).toBe(1);
  });

  it('una copia antigua no rebaja el récord semanal', () => {
    const win = { week: '2026-W50', result: 'win' as const, day: 35, level: 22 };
    const lose = { week: '2026-W50', result: 'lose' as const, day: 12, level: 10 };
    expect(bestWeekly(win, lose)).toBe(win);
    expect(bestWeekly(lose, win)).toBe(win);
  });

  it('la fusión de armas con gemas hereda una gema entera y coherente', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = newGame(seed);
      g.p.gold = 99999;
      const a = g.p.equipment.arma!;
      const b = makeEquipment(g.rng, g.uid('i'), 3, 'raro', { slot: 'arma' });
      g.addItem(b, true);
      g.addItem(makeMaterial(g.uid('i'), 'gema_quemadura', 1), true);
      g.addItem(makeMaterial(g.uid('i'), 'gema_congelado', 1), true);
      g.enchant(a, 'gema_quemadura');
      g.enchant(b, 'gema_congelado');
      g.fuse(a, b);
      const w = g.p.equipment.arma!;
      expect(['quemadura', 'congelado']).toContain(w.effect);
      expect(w.tag).toBe(GEMS[w.effect!].affinity);
    }
  });

  it('Inflación encarece también la herrería', () => {
    const g = newGame();
    const w = g.p.equipment.arma!;
    const base = [g.enchantCost(w), g.polishCost(), g.forgeCost().gold];
    g.run.pact = ['precios:1'];
    const inf = [g.enchantCost(w), g.polishCost(), g.forgeCost().gold];
    inf.forEach((v, i) => expect(v).toBeGreaterThan(base[i]));
  });
});
