// @vitest-environment happy-dom
// Modo historia: guion sin cabos sueltos, combates, guardado aparte y capítulo completo.
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ui/audio', async (orig) => {
  const m = await orig<typeof import('../src/ui/audio')>();
  return { ...m, sfx: Object.fromEntries(Object.keys(m.sfx).map((k) => [k, vi.fn()])) };
});

import { finishCombat, playerAct, skillUsable } from '../src/core/combat';
import { Game } from '../src/core/game';
import { defaultMeta } from '../src/core/meta';
import { exportCode, peek } from '../src/core/save';
import { SKILLS } from '../src/data/skills';
import { TEST_QUESTIONS } from '../src/data/test-questions';
import { CAST } from '../src/story/cast';
import { CHAPTERS, advance, beginFight, choose, goTo, leave, newStory, nodeOf, say, spendPoint, storyOf, visit } from '../src/story/engine';
import type { Fx } from '../src/story/types';
import type { StoryEnd, StoryState } from '../src/core/types';
import { App } from '../src/ui/app';

const answers = TEST_QUESTIONS.slice(0, 8).map((q) => q.answers[0]);
const story = (diff: StoryState['diff'] = 'normal', seed = 5) => newStory('cap1', diff, defaultMeta(), { seed });
const second = (diff: StoryState['diff'] = 'normal', seed = 5, from?: StoryEnd) => newStory('cap2', diff, defaultMeta(), { seed, from });

/** Jugador corriente: usa lo que aconseja el texto de ayuda y se cura cuando hace falta. */
function play(g: Game): void {
  for (let i = 0; i < 80 && g.run.combat && !g.run.combat.finished; i++) {
    const c = g.run.combat;
    const pl = c.allies[0];
    if (pl.hp < pl.maxHp * 0.35 && (c.potions ?? 0) < 2 && g.p.bag.some((x) => x.kind === 'consumible' && x.id === 'pocion_s')) { playerAct(g, { type: 'item', id: 'pocion_s' }); continue; }
    if (c.enemies.some((e) => e.hp > 0 && e.charge)) {
      if (!skillUsable(g, 'h_lectura').ok || !g.p.skills.includes('h_lectura')) { playerAct(g, { type: 'defend' }); continue; }
    }
    const buffed = pl.statuses.some((s) => s.id === 'fortalecido');
    const order = [...(buffed ? [] : ['h_sobrecarga']), 'h_lectura', 'h_conduccion', 'h_paso', 'h_bioelectrica', 'a_punalada', 'atacar'];
    const id = order.find((x) => g.p.skills.includes(x) && skillUsable(g, x).ok)!;
    playerAct(g, { type: 'skill', id, boost: (c.impulse ?? 0) > 0 });
  }
}

/** Recorre el capítulo entero eligiendo siempre la decisión `pick`. Devuelve los combates perdidos. */
function run(g: Game, pick: number, fight: (g: Game) => void = play): Record<string, number> {
  const lost: Record<string, number> = {};
  for (let i = 0; i < 400 && !storyOf(g).done; i++) {
    const s = storyOf(g);
    const n = nodeOf(g);
    if (n.t === 'talk') { advance(g, true); if (nodeOf(g) === n && n.choices) choose(g, n.choices[pick]); }
    else if (n.t === 'stats') { while (s.points) spendPoint(g, s.points % 2 ? 'vit' : 'agi'); leave(g); }
    else if (n.t === 'rest') { const t = n.topics.find((x) => !s.seen.includes(x.to)); if (t) visit(g, t.to); else leave(g); }
    else if (n.t === 'fight') {
      const id = s.node;
      beginFight(g);
      fight(g);
      if (g.run.combat!.finished === 'lose') lost[id] = (lost[id] ?? 0) + 1;
      finishCombat(g);
      g.run.queue = [];
    }
  }
  return lost;
}
const winNow = (g: Game) => { g.run.combat!.finished = 'win'; };

beforeEach(() => { localStorage.clear(); document.body.replaceChildren(); });

describe('guion', () => {
  it('todas las escenas existen, se alcanzan y usan personajes y habilidades reales', () => {
    for (const ch of CHAPTERS) {
      const s = (flags: Record<string, number>) => ({ flags } as unknown as StoryState);
      const variants = [s({}), s({ clara: 1, aviso: 1, sospecha: 1, pol: 1, latencia: 1 }), s({ pin: 1, truco: 1, polsabe: 1, perdon: 1, elena: 1 })];
      const seen = new Set<string>();
      const todo = [ch.start];
      const fxs: (Fx | undefined)[] = [];
      while (todo.length) {
        const id = todo.pop()!;
        if (seen.has(id)) continue;
        seen.add(id);
        const n = ch.nodes[id];
        expect(n, id).toBeDefined();
        fxs.push(n.enter);
        if (n.t === 'talk') {
          expect(!!n.next !== !!n.choices, `${id}: siguiente o decisión`).toBe(true);
          for (const c of n.choices ?? []) { todo.push(c.to); fxs.push(c.fx); }
          for (const v of variants) expect(n.lines.some((l) => !l.if || l.if(v)), id).toBe(true);
        }
        if (n.t === 'rest') todo.push(...n.topics.map((t) => t.to));
        if (n.t === 'fight') for (const v of variants) for (const a of n.allies(v)) expect('fighter' in CAST[a], a).toBe(true);
        if ('next' in n && n.next) for (const v of variants) todo.push(typeof n.next === 'string' ? n.next : n.next(v));
      }
      expect(Object.keys(ch.nodes).filter((k) => !seen.has(k))).toEqual([]);
      for (const v of variants) expect(ch.recap(v).length).toBeGreaterThan(1);
      for (const id of fxs.flatMap((f) => f?.learn ?? [])) expect(SKILLS[id], id).toBeDefined();
    }
  });

  it('decida lo que decida, el capítulo acaba igual en lo importante', () => {
    for (const pick of [0, 1]) {
      const g = story();
      run(g, pick, winNow);
      expect(storyOf(g).done).toBe(true);
      expect(g.p.level).toBe(5);
      expect(storyOf(g).sync).toBeCloseTo(pick ? 8.9 : 7.4, 1);
      expect(g.p.skills).toEqual(expect.arrayContaining(['h_sobrecarga', 'h_bioelectrica', 'h_lectura', 'h_conduccion']));
      expect(storyOf(g).points).toBeGreaterThan(0);
    }
  });
});

describe('capítulo 2', () => {
  it('acaba igual en lo importante y parte de cómo acabó el 1', () => {
    for (const pick of [0, 1]) {
      const one = story();
      run(one, pick, winNow);
      const from = structuredClone({ player: one.p, story: storyOf(one) });
      const g = second('normal', 5, from);
      expect(g.p.level).toBe(5);
      expect(g.p.stats).toEqual(one.p.stats);
      expect(storyOf(g)).toMatchObject({ sync: from.story.sync, flags: from.story.flags, points: from.story.points, seen: [], losses: 0 });
      run(g, pick, winNow);
      expect(storyOf(g).done).toBe(true);
      expect(g.p.level).toBe(8);
      expect(g.p.skills).toContain('h_paso');
      expect(g.p.equipment.arma!.name).toBe('Dagas de tungsteno y cobre');
      // Empezar el 2 no toca el final guardado del 1.
      expect(from.player.level).toBe(5);
    }
  });

  it('sin haber jugado el 1 se empieza con un cazador preparado', () => {
    const g = second();
    expect(g.p.level).toBe(5);
    expect(storyOf(g).sync).toBeCloseTo(8.2, 1);
    expect(storyOf(g).points).toBeGreaterThan(0);
    expect(g.p.skills).toContain('h_conduccion');
  });

  it('el nombre y el aspecto elegidos valen en combate y en los diálogos', () => {
    const look = { ...CAST.adri.look, hairColor: '#e0405a' };
    const g = newStory('cap1', 'normal', defaultMeta(), { hero: { name: 'Vera', portrait: 3, look } });
    expect(g.p).toMatchObject({ name: 'Vera', portrait: 3, look });
    expect(say(g, '{yo} · {formal} · {sync}')).toBe('Vera · Vera · 0,0');
    goTo(g, 'pelea1');
    beginFight(g);
    expect(g.run.combat!.allies[0].name).toBe('Vera');
    expect(say(story(), '{yo}/{formal}')).toBe('Adri/Adrián');
  });

  it('la coraza del Soberano frena el daño hasta romperle la guardia', () => {
    const hit = (broken: number) => {
      const g = second('normal', 9);
      goTo(g, 'soberano2');
      beginFight(g);
      const e = g.run.combat!.enemies[0];
      if (broken) { e.guard = 0; e.broken = 1; }
      const hp = e.hp;
      playerAct(g, { type: 'skill', id: 'atacar', target: e.uid } as Parameters<typeof playerAct>[1]);
      return hp - e.hp;
    };
    expect(hit(1)).toBeGreaterThan(hit(0));
  });
});

describe('combates', () => {
  it('perder repite el combate con el jugador como llegó, sin acabar la partida', () => {
    const g = story();
    goTo(g, 'pelea3');
    const before = structuredClone(g.p);
    beginFight(g);
    g.p.hp = 0;
    g.p.bag = [];
    g.run.combat!.finished = 'lose';
    finishCombat(g);
    expect(g.run.phase).toBe('story');
    expect(storyOf(g).node).toBe('pelea3');
    expect(storyOf(g).tries).toBe(1);
    expect(g.p).toEqual(before);
    expect(g.meta.runsFinished).toBe(0);
  });

  it('el combate del flanco lo corta el guion y nunca es una derrota', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const g = story('normal', seed);
      goTo(g, 'pelea2');
      beginFight(g);
      play(g);
      expect(g.run.combat!.finished, `semilla ${seed}`).toBe('win');
      expect(g.run.combat!.mods.cut, `semilla ${seed}`).toBe(1);
      expect(g.run.combat!.turn).toBeLessThanOrEqual(4);
    }
  });

  it('la dificultad Historia baja la vida y el ataque de los enemigos', () => {
    const boss = (d: StoryState['diff']) => { const g = story(d); goTo(g, 'jefe'); beginFight(g); return g.run.combat!.enemies[0]; };
    expect(boss('historia').maxHp).toBeLessThan(boss('normal').maxHp * 0.7);
    expect(boss('historia').atk).toBeLessThan(boss('normal').atk);
  });

  it('el capítulo se puede terminar jugando', () => {
    for (const make of [story, second]) for (const d of ['normal', 'historia'] as const) for (let seed = 1; seed <= 10; seed++) {
      const g = make(d, seed);
      run(g, seed % 2);
      expect(storyOf(g).done, `${d} ${seed}`).toBe(true);
    }
  });
});

describe('guardado y pantallas', () => {
  const button = (app: App, label: string) => [...app.root.querySelectorAll('button')].find((b) => b.textContent?.includes(label))!;
  const newApp = () => new App(document.body.appendChild(document.createElement('div')));

  it('la historia y la run conviven y ninguna pisa a la otra', () => {
    const app = newApp();
    const r = Game.create(defaultMeta(), { name: 'Normal', portrait: 0, affinity: 'fuego', answers, seed: 7 });
    app.newGame(r);
    app.go('title');
    app.startStory('cap1', 'normal');
    expect(app.g!.p.name).toBe('Adri');
    button(app, 'Continuar').click();
    expect(peek().run!.player.name).toBe('Normal');
    expect(peek().story!.run!.story!.line).toBe(1);
    app.go('title');
    expect(app.g!.p.name).toBe('Normal');
    app.act((g) => { g.p.gold = 777; });
    app.saveMeta();
    expect(peek().story!.run!.story!.line).toBe(1);

    const again = newApp();
    expect(again.g!.p.gold).toBe(777);
    again.enterStory();
    expect(again.g!.run.story!.line).toBe(1);
    // El código de seguridad lleva las dos.
    const code = exportCode(again.meta);
    again.wipe();
    expect(peek().story).toBeNull();
    expect(again.importSave(code)).toBe(true);
    expect(peek().story!.run!.story!.line).toBe(1);
  });

  it('se dibujan todas las escenas y al acabar queda el capítulo completado', () => {
    const app = newApp();
    for (const ch of CHAPTERS) {
    app.go('story');
    [...app.root.querySelectorAll('button')].filter((b) => /Empezar|Repetir/.test(b.textContent ?? ''))[ch.n - 1].click();
    expect(app.root.textContent).toContain('Tu cazador');
    button(app, 'Empezar').click();
    expect(app.g!.run.story!.chapter).toBe(ch.id);
    for (const id of Object.keys(ch.nodes)) {
      app.act((g) => { g.run.combat = null; goTo(g, id); });
      expect(app.root.querySelector('main.story'), id).toBeTruthy();
      expect(app.root.textContent, id).not.toMatch(/undefined|[{}]/);
      if (nodeOf(app.g!).t === 'fight') {
        button(app, 'Luchar').click();
        expect(app.root.querySelectorAll('.unit.enemy .drawn'), id).toHaveLength(app.g!.run.combat!.enemies.length);
      }
    }
    expect(peek().story!.ends[ch.id].story.done).toBeTruthy();
    button(app, 'Volver a los capítulos').click();
    }
    expect(app.root.textContent).toContain('Completado');
    expect(app.meta.runsFinished).toBe(0);
  });
});
