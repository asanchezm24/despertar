// @vitest-environment happy-dom
// Tutorial: cuándo sale, que solo explica y que se puede saltar y repetir.
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ui/audio', async (orig) => {
  const m = await orig<typeof import('../src/ui/audio')>();
  return { ...m, sfx: Object.fromEntries(Object.keys(m.sfx).map((k) => [k, vi.fn()])) };
});

import { TEST_QUESTIONS } from '../src/data/test-questions';
import { startCombat } from '../src/core/combat';
import { Game } from '../src/core/game';
import { defaultMeta } from '../src/core/meta';
import { read } from '../src/core/save';
import type { Meta } from '../src/core/types';
import { App } from '../src/ui/app';

const answers = TEST_QUESTIONS.slice(0, 8).map((q) => q.answers[0]);
function start(over: Partial<Meta> = {}): App {
  const app = new App(document.body.appendChild(document.createElement('div')));
  const g = Game.create({ ...defaultMeta(), ...over }, { name: 'Vera', portrait: 0, affinity: 'fuego', answers, seed: 7 });
  g.run.queue = [];
  app.newGame(g);
  return app;
}
const card = () => document.querySelector<HTMLElement>('.tut-card');
const press = (label: string) => [...card()!.querySelectorAll('button')].find((b) => b.textContent === label)!.click();
/** Pasa todas las páginas del tema abierto y devuelve sus títulos. */
function readAll(): string[] {
  const out: string[] = [];
  for (let i = 0; card() && i < 30; i++) {
    out.push(card()!.querySelector('.sys-title')!.textContent!);
    const next = [...card()!.querySelectorAll('button')].at(-1)!;
    const last = next.textContent === 'Entendido';
    next.click();
    if (last) break;
  }
  return out;
}

beforeEach(() => {
  localStorage.clear();
  document.body.replaceChildren();
});

describe('tutorial', () => {
  it('sale en la primera run y no en las siguientes ni si ya se vio', () => {
    start();
    expect(card()?.textContent).toContain('BIENVENIDA');
    for (const over of [{ runsFinished: 1 }, { tutorial: 'done' }] as Partial<Meta>[]) {
      localStorage.clear();
      document.body.replaceChildren();
      start(over);
      expect(card()).toBeNull();
    }
  });

  it('una run abandonada no cuenta como jugada', () => {
    start({ runsFinished: 1, abandons: 1 });
    expect(card()).toBeTruthy();
  });

  it('recorre ciudad, portal, combate y los días 2 y 3 sin repetirse ni tocar la partida', () => {
    const app = start();
    const state = () => { const { flags: _, ...r } = structuredClone(app.g!.run); return r; };
    const before = state();
    const city = readAll();
    expect(city[0]).toBe('BIENVENIDA');
    expect(city).toContain('PORTALES');
    expect(state()).toEqual(before);
    expect(card()).toBeNull();
    expect(app.root.inert).toBeFalsy();
    expect(read().run!.flags.tut_ciudad).toBe(1);

    app.act((g) => { g.enterDungeon('E', 'normal'); g.run.queue = []; });
    expect(readAll()[0]).toBe('DENTRO DEL PORTAL');
    app.act((g) => startCombat(g, [{ def: 'goblin', level: 1, rank: 'E' }], { type: 'event', eventId: 'pelea' }));
    expect(readAll()).toEqual(['COMBATE', 'TU OBJETIVO', 'HABILIDADES', 'OTRAS ACCIONES']);
    expect(card()).toBeNull();
    app.act((g) => { g.run.combat!.impulse = 2; });
    expect(readAll()).toEqual(['IMPULSO']);
    app.act((g) => { g.run.combat!.allies[0].hp = 1; });
    expect(readAll()).toEqual(['VIDA BAJA']);

    app.act((g) => { g.run.combat = null; g.run.dungeon = null; g.run.phase = 'day'; g.p.bag = []; g.run.day = 2; g.run.queue = [{ type: 'levelup', level: 2, options: ['patada_baja'] }]; });
    expect(readAll()).toEqual(['SUBES DE NIVEL']);
    app.act((g) => { g.run.queue = []; });
    expect(readAll()[0]).toBe('DESCANSAR');
    app.act((g) => { g.run.day = 3; });
    expect(readAll()).toEqual(['TU CAMINO', 'FIN DEL TUTORIAL']);
    expect(read().meta!.tutorial).toBe('done');
    app.render();
    expect(card()).toBeNull();
  });

  it('se puede saltar y repetir desde Ajustes', () => {
    const app = start();
    press('Saltar tutorial');
    expect(card()).toBeNull();
    expect(read().meta!.tutorial).toBe('done');
    app.act((g) => { g.enterDungeon('E', 'normal'); g.run.queue = []; });
    expect(card()).toBeNull();
    app.go('settings');
    [...app.root.querySelectorAll('button')].find((b) => b.textContent === 'Repetir tutorial')!.click();
    expect(card()?.textContent).toContain('DENTRO DEL PORTAL');
    app.go('title');
    expect(card()).toBeNull();
  });

  it('sin partida en curso, repetirlo lo deja para la próxima', () => {
    const app = new App(document.body.appendChild(document.createElement('div')));
    app.meta.runsFinished = 3;
    app.repeatTutorial();
    const g = Game.create(app.meta, { name: 'V', portrait: 0, affinity: 'agua', answers, seed: 3 });
    g.run.queue = [];
    app.newGame(g);
    expect(card()).toBeTruthy();
    expect(app.meta.tutorial).toBeUndefined();
  });

  it('no sale en el modo historia', () => {
    const app = start({ tutorial: 'done' });
    app.startStory('cap1', 'normal');
    app.tale!.run.flags.tut = 1;
    app.render();
    expect(card()).toBeNull();
  });
});
