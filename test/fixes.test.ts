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
import { EVENTS } from '../src/data/events';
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

  it('la tienda mejora con los días y sube precios', () => {
    const g = newGame();
    const ids = () => g.shopStock().filter((i) => i.kind === 'consumible').map((i) => i.id);
    expect(ids()).toContain('pocion_s');
    const p1 = g.priceOf(g.shopStock().find((i) => i.id === 'pocion_m')!);
    g.run.day = 24;
    g.run.shopStock = undefined;
    expect(ids()).not.toContain('pocion_s');
    expect(ids()).toContain('pocion_l');
    expect(g.priceOf(g.shopStock().find((i) => i.id === 'pocion_l')!)).toBeGreaterThan(p1);
  });

  it('la oferta del día es fija en el día y se compra una vez', () => {
    const g = newGame();
    g.p.gold = 99999;
    const a = g.dailyOffer();
    expect(g.dailyOffer()).toBe(a);
    g.buyOffer();
    expect(g.dailyOffer().sold).toBe(true);
    expect(g.buyOffer()).toContain('vendida');
    g.run.day++;
    expect(g.dailyOffer()).not.toBe(a);
  });

  it('el herrero vende materiales y solo un núcleo al día', () => {
    const g = newGame();
    g.p.gold = 99999;
    g.run.day = 12;
    expect(g.smithMaterials().map((m) => m.id)).toContain('nucleo');
    g.buyMaterial('nucleo');
    expect(g.countItem('nucleo')).toBe(1);
    expect(g.buyMaterial('nucleo')).toContain('núcleos');
  });
});

describe('Cacería, némesis y abandonos', () => {
  /** Pasa los días sin hacer nada, ganando cada combate de la Cacería. */
  function hunted(seed: number, maxDays: number, rival: boolean) {
    const g = newGame(seed);
    g.run.maxDays = maxDays;
    g.run.nemesis!.met = 0;
    g.run.hunt = { by: 'monarca', stage: 0, wins: 0, lord: 'el Monarca de la Plaga', rivalName: rival ? g.run.nemesis!.name : 'el Heraldo del Monarca', rivalAff: 'fuego', last: 0 };
    const seen: { id: string; day: number }[] = [];
    while (g.run.day < maxDays) {
      g.run.queue = [];
      g.run.combat = null; // sin castigos por misiones: aquí solo cuenta el calendario
      g.run.quest = null;
      g.advanceDays(1);
      const sc = g.run.queue.find((s) => s.type === 'event');
      if (sc?.type !== 'event') continue;
      seen.push({ id: sc.eventId, day: g.run.day });
      if (sc.eventId.startsWith('hunt_')) EVENTS.find((e) => e.id === sc.eventId)!.onWin!(g);
      if (sc.eventId.startsWith('nem_')) g.run.nemesis!.met++;
    }
    return seen;
  }
  it('la Cacería siempre llega al rival con margen antes del final', () => {
    for (const maxDays of [30, 32, 35]) for (let seed = 1; seed <= 40; seed++) {
      const seen = hunted(seed, maxDays, false).filter((s) => s.id.startsWith('hunt_'));
      expect(seen.map((s) => s.id), `semilla ${seed}`).toEqual(['hunt_horda', 'hunt_horda', 'hunt_subdito', 'hunt_rival']);
      expect(seen[3].day, `semilla ${seed}`).toBeLessThanOrEqual(maxDays - 4);
    }
  });
  it('el mal presentimiento sobre el otro cazador sale como mucho una vez', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const seen = hunted(seed, 35, true);
      const rival = seen.findIndex((s) => s.id === 'hunt_rival');
      expect(seen.slice(0, rival).filter((s) => s.id === 'nem_decision').length, `semilla ${seed}`).toBeLessThanOrEqual(1);
    }
  });
  it('abandonar no desbloquea la Torre, pero terminar runs sí', () => {
    const play = (abandon: boolean) => {
      const meta = { ...defaultMeta(), runsFinished: 9 };
      const g = newGame(3);
      g.meta = meta;
      if (abandon) g.abandon();
      else g.endRun('lose');
      return g.meta;
    };
    expect(play(true)).toMatchObject({ runsFinished: 10, abandons: 1, towerUnlocked: false, winStreak: 0 });
    expect(play(false)).toMatchObject({ runsFinished: 10, towerUnlocked: true });
  });
});
