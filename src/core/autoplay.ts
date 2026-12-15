// Jugador automático para simulaciones y tests (equilibrado y detección de errores).
// Usa la misma API que la UI.

import { Game } from './game';
import { totalStats } from './player';
import { playerAct, finishCombat, skillUsable, skillPreview, combatItemUsable, marshalOrder, marshalReady } from './combat';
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

export function simulateRun(meta: Meta, seed: number, opts: { tower?: boolean; maxSteps?: number; threat?: number } = {}): SimResult {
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
    threat: opts.threat,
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
      case 'extract':
        if (scene.tries > 0 && scene.last !== 'ok') g.tryExtract();
        else g.popScene();
        return;
      case 'branch':
        g.popScene();
        g.chooseBranch(scene.skill, rng.chance(0.5) ? 0 : 1);
        return;
      case 'fusion':
        g.popScene();
        g.fuseSkills(scene.recipe);
        return;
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
    botCombatTurn(g, rng);
    return;
  }
  stepRest(g, rng);
}

/** Un turno de combate jugado por el bot (también lo usa «⚡ Resolver»). */
/**
 * «Resolver»: juega turnos con el bot y devuelve el control al jugador si la vida baja
 * del 45 % sin curación válida o si pasan 3 rondas sin hacer daño.
 */
export function resolveCombat(g: Game, rng: Rng): 'done' | 'risk' | 'stuck' {
  let still = 0;
  for (let i = 0; i < 40; i++) {
    const c = g.run.combat;
    if (!c || c.finished) return 'done';
    const pl = c.allies[0];
    if (pl.hp < g.d.maxHp * 0.45) {
      const heal = g.combatSkills().some((s) => SKILLS[s]?.heal && skillUsable(g, s).ok);
      const pot = ['pocion_l', 'pocion_m', 'pocion_s', 'elixir'].some((id) => g.countItem(id) && combatItemUsable(c, id));
      if (!heal && !pot) return 'risk';
    }
    const before = c.enemies.reduce((s, e) => s + Math.max(0, e.hp), 0);
    botCombatTurn(g, rng);
    const after = g.run.combat?.enemies.reduce((s, e) => s + Math.max(0, e.hp), 0) ?? 0;
    still = after < before ? 0 : still + 1;
    if (still >= 3 && g.run.combat && !g.run.combat.finished) return 'stuck';
  }
  return g.run.combat && !g.run.combat.finished ? 'stuck' : 'done';
}

export function botCombatTurn(g: Game, rng: Rng): void {
  const r = g.run;
  if (!r.combat || r.combat.finished) return;
  {
    const d = g.d;
    const pl = r.combat.allies[0];
    if (marshalReady(r.combat) && r.combat.enemies.some((e) => e.hp > 0 && (e.boss || e.affixes?.length))) marshalOrder(g);
    const usable = g.combatSkills().filter((s) => skillUsable(g, s).ok && SKILLS[s]);
    if (pl.hp < d.maxHp * 0.45) {
      const healSk = usable.find((s) => SKILLS[s].heal);
      if (healSk) {
        playerAct(g, { type: 'skill', id: healSk });
        return;
      }
      for (const id of ['pocion_l', 'pocion_m', 'pocion_s', 'elixir']) {
        if (g.countItem(id) && combatItemUsable(r.combat, id)) {
          playerAct(g, { type: 'item', id });
          return;
        }
      }
    }
    const nEnemies = r.combat.enemies.filter((e) => e.hp > 0).length;
    const summons = r.combat.allies.filter((a) => a.role === 'summon').length;
    // Objetivo: primero el que esté roto o con guardia baja; si no, el de menos vida.
    const alive = r.combat.enemies.filter((e) => e.hp > 0);
    const tgt = [...alive].sort((a, b) => (a.broken ? -1 : 0) - (b.broken ? -1 : 0) || (a.guard ?? 9) - (b.guard ?? 9) || a.hp - b.hp)[0];
    const score = (id: string) => {
      const s = SKILLS[id];
      if (s.summon) return summons < 2 ? 3 : 0;
      const pv = skillPreview(g, id, tgt?.uid);
      const targets = s.target === 'all' ? nEnemies : 1;
      if (pv && pv.hits) return ((pv.min + pv.max) / 2) * pv.hits * targets / Math.max(1, (tgt?.maxHp ?? 100) / 8) + (s.apply ? 0.3 : 0) + (pv.element === 'debil' ? 1 : 0);
      if (s.heal) return pl.hp < g.d.maxHp * 0.5 ? 4 : 0;
      if (s.shield) return pl.hp < g.d.maxHp * 0.7 ? 1.5 : 0.2;
      return s.apply ? 1 : 0.5;
    };
    const charging = r.combat.enemies.some((e) => e.hp > 0 && e.charge && e.charge.turns <= 1);
    if (charging && rng.chance(0.7)) {
      playerAct(g, { type: 'defend' });
      return;
    }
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
    const boost = (r.combat.impulse ?? 0) >= 3 || ((r.combat.impulse ?? 0) >= 1 && r.combat.enemies.some((e) => e.boss && e.hp > 0));
    playerAct(g, { type: 'skill', id: rng.chance(0.9) ? best : rng.pick(usable), target: tgt?.uid, boost });
  }
}

function stepRest(g: Game, rng: Rng): void {
  const r = g.run;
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
    const pots = ['pocion_s', 'pocion_m', 'pocion_l'].reduce((n, id) => n + g.countItem(id), 0);
    if (g.p.gold > 200 && pots < 3 && !r.usedToday.includes('shop')) {
      r.usedToday.push('shop');
      const stock = g.shopStock();
      // La mejor poción que pueda pagar con holgura.
      const pot = ['pocion_l', 'pocion_m', 'pocion_s'].map((id) => stock.find((s) => s.kind === 'consumible' && s.id === id)).find((it) => it && g.priceOf(it) * 2 < g.p.gold);
      if (pot) g.buy(pot);
      const offer = g.dailyOffer();
      if (offer && !offer.sold && g.p.gold > g.offerPrice() * 3) g.buyOffer();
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
    // Portales: evita los que van contra su afinidad si hay alternativa.
    const portals = opts.filter((o) => o.action === 'portal');
    // Prefiere portales de su rango (no por encima) y que no vayan contra su afinidad.
    const myRank = g.portalBaseRank();
    const ok = portals.filter((o) => { const m = o.label.match(/rango ([EDCBAS])/); return !m || 'EDCBAS'.indexOf(m[1]) <= myRank; });
    const pool = ok.length ? ok : portals;
    const goodPortal = pool.find((o) => !o.desc.includes('⚠')) ?? pool[0];
    const ret = opts.find((o) => o.action === 'return');
    if (final) pick = final;
    else if (hpLow && home) pick = home;
    else if ((g.run.fatigue ?? 0) >= 6 && home) pick = home;
    else if (exam && rng.chance(0.7)) pick = exam;
    else if (goodPortal && rng.chance(0.55)) pick = goodPortal;
    else pick = rng.pick(opts.filter((o) => o !== ret) .length ? opts.filter((o) => o !== ret) : opts);
    void portal;
    g.chooseDayOption(pick.id);
  }
}
