// @vitest-environment happy-dom
// Pantallas: que se dibujen todas sin errores y que ningún enemigo se quede sin su sprite.
import { existsSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ui/audio', async (orig) => {
  const m = await orig<typeof import('../src/ui/audio')>();
  return { ...m, sfx: Object.fromEntries(Object.keys(m.sfx).map((k) => [k, vi.fn()])) };
});

import MANIFEST from '../src/data/combat-sprites.json';
import { enemyArt } from '../src/art/drawn-sprites';
import { ENEMIES, SUMMONS } from '../src/data/enemies';
import { TEST_QUESTIONS } from '../src/data/test-questions';
import { startCombat } from '../src/core/combat';
import { Game, type CreationInput } from '../src/core/game';
import { defaultMeta } from '../src/core/meta';
import { App, type Overlay, type View } from '../src/ui/app';
import { sfx } from '../src/ui/audio';

type Sheet = { mask?: boolean; anims?: Record<string, unknown> };
const sheets = MANIFEST as Record<string, Sheet>;
const answers = TEST_QUESTIONS.slice(0, 8).map((q) => q.answers[0]);

function newApp(input: Partial<CreationInput> = {}): { app: App; g: Game } {
  const app = new App(document.body.appendChild(document.createElement('div')));
  const g = Game.create(defaultMeta(), { name: 'T', portrait: 0, affinity: 'fuego', answers, seed: 7, ...input });
  g.run.queue = [];
  app.newGame(g);
  return { app, g };
}
const text = (app: App) => app.root.textContent ?? '';
const button = (app: App, label: string) => [...app.root.querySelectorAll('button')].find((b) => b.textContent?.includes(label))!;

beforeEach(() => {
  localStorage.clear();
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('sprites de combate', () => {
  it('todos los enemigos e invocaciones tienen su lámina', () => {
    const ids = [...ENEMIES.map((e) => enemyArt(e.id)), ...Object.keys(SUMMONS).map(enemyArt)];
    expect(ids.filter((id) => !sheets[id])).toEqual([]);
  });
  it('todos los ficheros de las láminas existen', () => {
    const files = Object.entries(sheets).flatMap(([id, s]) => {
      const strips = Object.keys(s.anims ?? {}).map((a) => `${id}.${a}`);
      // El teñido usa la máscara de cada lámina (o la de la imagen fija si no hay animación).
      const masks = s.mask ? (strips.length ? strips : [id]).map((n) => `${n}.mask.png`) : [];
      return [...[id, ...strips].map((n) => `${n}.png`), ...masks];
    });
    expect(files.filter((f) => !existsSync(`public/assets/sprites/combate/${f}`))).toEqual([]);
  });
});

describe('pantallas', () => {
  it('el menú y sus pantallas se dibujan', () => {
    const { app } = newApp();
    for (const v of ['title', 'creation', 'codex', 'history', 'settings'] as View[]) {
      app.go(v);
      expect(app.root.querySelector('main'), v).toBeTruthy();
    }
  });
  it('la ciudad y sus ventanas se dibujan', () => {
    const { app } = newApp();
    expect(text(app)).toContain('OPCIONES DEL DÍA 1');
    for (const o of ['inventory', 'sheet', 'shop', 'smith', 'codex'] as Overlay[]) {
      app.open(o);
      expect(app.root.querySelector('main'), String(o)).toBeTruthy();
      expect(text(app), String(o)).not.toContain('OPCIONES DEL DÍA');
    }
  });
  it('un portal, su combate y el final de la run se dibujan', () => {
    const { app, g } = newApp();
    app.act((x) => { x.enterDungeon('E', 'normal'); x.run.queue = []; });
    expect(app.root.querySelector('main')).toBeTruthy();
    app.act((x) => startCombat(x, [{ def: 'guardia', level: 1, rank: 'E' }, { def: 'jefe_arana', level: 1, rank: 'E', boss: true }], { type: 'event', eventId: 'pelea' }));
    expect(app.root.querySelectorAll('.unit.enemy .drawn.animated')).toHaveLength(2);
    app.act((x) => { x.run.combat = null; x.endRun('lose'); x.run.queue = []; });
    expect(g.run.phase).toBe('ended');
    expect(text(app)).toContain('HAS CAÍDO');
  });
  it('el sonido de victoria suena una sola vez aunque se cambie el registro', () => {
    const { app } = newApp();
    app.act((x) => { startCombat(x, [{ def: 'goblin', level: 1, rank: 'E' }], { type: 'event', eventId: 'pelea' }); x.run.combat!.finished = 'win'; });
    button(app, 'Resumido').click();
    button(app, 'Detallado').click();
    expect(text(app)).toContain('VICTORIA');
    expect(sfx.victory).toHaveBeenCalledTimes(1);
  });
  it('los desafíos no salen hasta terminar una run', () => {
    const toAffinity = (runs: number, abandons: number) => {
      const { app } = newApp();
      app.meta.runsFinished = runs;
      app.meta.abandons = abandons;
      app.go('creation');
      button(app, 'Siguiente').click();
      const shown = text(app).includes('Desafío diario') && text(app).includes('Desafío semanal');
      button(app, 'Atrás').click();
      button(app, 'Volver').click();
      return shown;
    };
    expect(toAffinity(0, 0)).toBe(false);
    expect(toAffinity(1, 1)).toBe(false);
    expect(toAffinity(1, 0)).toBe(true);
  });
});
