// Jugador automático para simulaciones y tests (equilibrado y detección de errores).
// Usa la misma API que la UI.

import { Game } from './game';
import { totalStats } from './player';
import { playerAct, finishCombat, skillUsable } from './combat';
import { SKILLS } from '../data/skills';
import { TEST_QUESTIONS, TEST_LENGTH } from '../data/test-questions';
import { AFFINITY_IDS } from '../data/affinities';
import { Rng } from './rng';
import { EVENTS } from '../data/events';
import type { Meta } from './types';

export interface SimResult {
  result: 'win' | 'lose' | 'stuck';
  day: number;
  level: number;
  rank: string;
  classId: string | null;
  awakened: boolean;
  steps: number;
  tower?: number;
  synergies: number;
  /** Stats totales al acabar (para ajustar umbrales). */
  stats: Record<string, number>;
}

export function simulateRun(meta: Meta, seed: number, opts: { tower?: boolean; maxSteps?: number } = {}): SimResult {
  const rng = new Rng(seed);
  const answers = rng.sample(TEST_QUESTIONS, TEST_LENGTH).map((q) => rng.pick(q.answers));
  const g = Game.create(meta, {
    name: 'Bot',
    portrait: 0,
    affinity: rng.pick(AFFINITY_IDS),
    answers,
    secondAffinity: rng.pick(AFFINITY_IDS),
    relic: 'reliquia_fuerza',
    seed: seed * 7919,
  });
  const max = opts.maxSteps ?? 20000;
  let steps = 0;
  while (g.run.phase !== 'ended' && steps < max) {
    steps++;
    step(g, rng, opts.tower ?? true);
    g.settle();
  }
  // Game.create trabaja sobre una copia del meta: se vuelca al compartido.
  Object.assign(meta, g.meta);
  return {
    result: g.run.phase === 'ended' ? (g.run.result ?? 'lose') : 'stuck',
    day: g.run.day,
    level: g.p.level,
    rank: g.p.rank,
    classId: g.p.classId,
    awakened: !!g.p.awakening,
    steps,
    tower: meta.history[0]?.tower,
    synergies: g.run.synergiesFound.length,
    stats: { ...totalStats(g.p) },
  };
}

function step(g: Game, rng: Rng, tower: boolean): void {
  const r = g.run;
  const scene = r.queue[0];
  if (scene) {
    switch (scene.type) {
      case 'event': {
        const def = EVENTS.find((e) => e.id === scene.eventId);
        if (!def) throw new Error(`Escena con evento desconocido: ${scene.eventId}`);
        const ev = g.eventChoices(def, scene.vars ?? {});
        const enabled = ev.map((c, i) => ({ c, i })).filter(({ c }) => !c.enabled || c.enabled(g, scene.vars ?? {}));
        if (!enabled.length) throw new Error(`Evento sin opciones: ${scene.eventId}`);
        let pick = rng.pick(enabled);
        if (scene.eventId === 'torre_oferta') pick = enabled[tower ? 0 : 1] ?? enabled[0];
        g.resolveEvent(pick.i);
        return;
      }
      case 'levelup': {
        g.popScene();
        const opt = scene.options[0];
        if (opt) {
          if (g.skillsFull()) {
            const removable = g.p.skills.filter((s) => s !== 'atacar' && !SKILLS[s].exclusive);
            if (removable.length) g.learnSkill(opt, rng.pick(removable));
          } else g.learnSkill(opt);
        }
        return;
      }
      case 'classChange':
        g.popScene();
        g.setClass(scene.fusion ?? scene.options[0]);
        return;
      default:
        g.popScene();
        return;
    }
  }
  if (r.combat) {
    if (r.combat.finished) {
      finishCombat(g);
      return;
    }
    const d = g.d;
    const pl = r.combat.allies[0];
    const usable = g.p.skills.filter((s) => skillUsable(g, s).ok && SKILLS[s]);
    if (pl.hp < d.maxHp * 0.45) {
      const healSk = usable.find((s) => SKILLS[s].heal);
      if (healSk) {
        playerAct(g, { type: 'skill', id: healSk });
        return;
      }
      for (const id of ['pocion_l', 'pocion_m', 'pocion_s', 'elixir']) {
        if (g.countItem(id)) {
          playerAct(g, { type: 'item', id });
          return;
        }
      }
    }
    const nEnemies = r.combat.enemies.filter((e) => e.hp > 0).length;
    const summons = r.combat.allies.filter((a) => a.role === 'summon').length;
    const score = (id: string) => {
      const s = SKILLS[id];
      if (s.summon) return summons < 2 ? 3 : 0;
      const base = s.scale === 'atk' ? pl.atk : s.scale === 'mag' ? pl.mag : (pl.atk + pl.mag) / 2;
      const targets = s.target === 'all' ? nEnemies : 1;
      return s.power * (s.hits ?? 1) * base * targets / 40 + (s.apply ? 0.3 : 0);
    };
    const danger = r.combat.enemies.some((e) => e.hp > 0 && ['ejecutar', 'devastar', 'aplastar'].includes(e.intent?.skill ?? ''));
    if (danger && pl.hp < d.maxHp * 0.6 && rng.chance(0.8)) {
      playerAct(g, { type: 'defend' });
      return;
    }
    const best = usable.sort((a, b) => score(b) - score(a))[0];
    if (!best || (score(best) < 1 && g.p.mp < 5)) {
      playerAct(g, { type: 'defend' });
      return;
    }
    playerAct(g, { type: 'skill', id: rng.chance(0.9) ? best : rng.pick(usable) });
    return;
  }
  if (r.phase === 'dungeon' && r.dungeon) {
    if (g.p.hp < g.d.maxHp * 0.25 && g.canRetreat()) {
      g.exitDungeon(false, 'Te retiras.');
      return;
    }
    const choices = r.dungeon.choices.filter((c) => c !== 'secreta' || g.canEnterSecret());
    g.enterRoom(rng.pick(choices.length ? choices : ['combate']));
    return;
  }
  if (r.phase === 'tower' && r.tower) {
    if (r.tower.rest && g.p.hp < g.d.maxHp * 0.3) {
      g.leaveTower('retreat');
      return;
    }
    g.enterTowerFloor(rng.pick(r.tower.choices));
    return;
  }
  if (r.phase === 'day') {
    const opts = r.dayOptions;
    if (!opts.length) {
      g.advanceDays(1);
      return;
    }
    // Comprar pociones si hay oro
    if (g.p.gold > 200 && g.countItem('pocion_m') < 3 && !r.usedToday.includes('shop')) {
      r.usedToday.push('shop');
      const stock = g.shopStock();
      const pot = stock.find((s) => s.kind === 'consumible' && s.id === 'pocion_m');
      if (pot) g.buy(pot);
    }
    // Equipar lo mejor que haya en la bolsa (por valor)
    for (const it of [...g.p.bag]) {
      if (it.kind !== 'equipo' || it.cursed) continue;
      const slot = it.slot === 'accesorio' ? (!g.p.equipment.acc1 ? 'acc1' : 'acc2') : it.slot;
      const cur = g.p.equipment[slot];
      if (!cur || cur.value < it.value) g.equip(it.uid, it.slot === 'accesorio' ? slot as 'acc1' | 'acc2' : undefined);
    }
    let pick = opts[0];
    const hpLow = g.p.hp < g.d.maxHp * 0.65;
    const home = opts.find((o) => o.action === 'home');
    const portal = opts.find((o) => o.action === 'portal');
    const exam = opts.find((o) => o.action === 'exam');
    const final = opts.find((o) => o.action === 'final');
    if (final) pick = final;
    else if (hpLow && home) pick = home;
    else if (exam && rng.chance(0.7)) pick = exam;
    else if (portal && rng.chance(0.55)) pick = portal;
    else pick = rng.pick(opts);
    g.chooseDayOption(pick.id);
  }
}
