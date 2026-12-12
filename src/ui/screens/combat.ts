import { h } from '../dom';
import { bar, statusIcons, characterPortrait, playerPortrait, btn } from '../components';
import { combatItemUsable, finishCombat, playerAct, skillUsable, type PlayerAction } from '../../core/combat';
import { SKILLS } from '../../data/skills';
import { CONSUMABLES } from '../../data/items';
import type { Game } from '../../core/game';
import type { Combatant } from '../../core/types';
import type { App } from '../app';
import { sfx } from '../audio';
import { haptic } from '../haptics';

let target: string | null = null;
let tab: 'skills' | 'items' = 'skills';

function enemyCard(c: Combatant, selected: boolean, onPick: () => void): HTMLElement {
  const dead = c.hp <= 0;
  return h(
    'button',
    { class: `enemy-card${selected ? ' selected' : ''}${dead ? ' dead' : ''}${c.boss ? ' boss' : ''}`, onclick: dead ? undefined : onPick, disabled: dead },
    h('div', { class: 'enemy-icon' }, c.portrait ?? '👾'),
    h('div', { class: 'enemy-name' }, c.name, h('small', {}, ` Nv.${c.level}`)),
    bar(c.hp, c.maxHp, 'hp'),
    statusIcons(c.statuses),
    !dead && c.intent ? h('div', { class: 'intent' }, `⚠ ${c.intent.text}`) : null,
  );
}

function allyChip(g: Game, c: Combatant): HTMLElement {
  const face = c.role === 'player'
    ? playerPortrait(g.p.portrait, 34)
    : c.role === 'companion' && c.portrait
      ? characterPortrait(c.portrait, 34)
      : h('div', { class: 'ally-icon' }, c.portrait ?? (c.role === 'companion' ? '🧑' : '✦'));
  return h(
    'div',
    { class: `ally-chip ${c.role}${c.hp <= 0 ? ' dead' : ''}` },
    face,
    h('div', { class: 'ally-info' }, h('div', { class: 'ally-name' }, c.name), bar(c.hp, c.maxHp, 'hp'), statusIcons(c.statuses)),
  );
}

export function combatScreen(app: App, g: Game): HTMLElement {
  const c = g.run.combat!;
  const alive = c.enemies.filter((e) => e.hp > 0);
  if (!target || !alive.some((e) => e.uid === target)) target = alive[0]?.uid ?? null;

  const act = (a: PlayerAction) => {
    const before = c.enemies.reduce((s, e) => s + e.hp, 0);
    const hpBefore = g.p.hp;
    app.act((gg) => playerAct(gg, a.type === 'skill' ? { ...a, target: target ?? undefined } : a));
    const after = g.run.combat?.enemies.reduce((s, e) => s + e.hp, 0) ?? 0;
    if (g.run.combat?.log.some((l) => l.includes('crítico'))) sfx.crit();
    else if (after < before) sfx.hit();
    if (g.p.hp < hpBefore) {
      sfx.hurt();
      haptic('medium');
    }
  };

  // Resultado
  if (c.finished) {
    const win = c.finished === 'win';
    if (win) sfx.victory();
    else if (c.finished === 'lose') sfx.defeat();
    return h(
      'main',
      { class: `screen combat-screen result-${c.finished}` },
      h('div', { class: 'combat-result' }, win ? 'VICTORIA' : c.finished === 'fled' ? 'HUIDA' : 'DERROTA'),
      h('div', { class: 'combat-log full' }, ...c.log.slice(-10).map((l) => h('div', {}, l))),
      btn('Continuar', () => app.act((gg) => finishCombat(gg))),
    );
  }

  const enemies = h('div', { class: 'enemy-grid' }, ...c.enemies.map((e) => enemyCard(e, e.uid === target, () => { target = e.uid; sfx.click(); app.render(); })));
  const allies = h('div', { class: 'ally-row' }, ...c.allies.map((a) => allyChip(g, a)));
  const log = h('div', { class: 'combat-log' }, ...c.log.slice(-7).map((l) => h('div', { class: l.startsWith('—') ? 'log-turn' : l.includes('✦') ? 'log-syn' : '' }, l)));
  const mp = h('div', { class: 'mp-line' }, bar(g.p.mp, g.d.maxMp, 'mp', `◆ Maná ${g.p.mp}/${g.d.maxMp}`));

  let actions: HTMLElement;
  if (tab === 'skills') {
    actions = h(
      'div',
      { class: 'skill-grid' },
      ...g.p.skills.map((id) => {
        const s = SKILLS[id];
        if (!s) return null;
        const u = skillUsable(g, id);
        const cd = c.cooldowns[id] ?? 0;
        return h(
          'button',
          { class: `skill-btn${s.pool === 'awakening' ? ' awakening' : ''}`, disabled: !u.ok, onclick: () => { haptic('light'); act({ type: 'skill', id }); } },
          h('span', { class: 'skill-name' }, s.name),
          h('span', { class: 'skill-meta' }, cd > 0 ? `⏳${cd}` : s.cost ? `◆${s.cost}` : 'libre'),
        );
      }),
    );
  } else {
    const usable = g.p.bag.filter((i) => i.kind === 'consumible' && ['combat', 'both'].includes(CONSUMABLES[i.id]?.use));
    actions = h(
      'div',
      { class: 'skill-grid' },
      ...usable.map((i) =>
        i.kind === 'consumible'
          ? h('button', { class: 'skill-btn item', disabled: !combatItemUsable(c, i.id), onclick: () => { tab = 'skills'; act({ type: 'item', id: i.id }); } },
            h('span', { class: 'skill-name' }, `${CONSUMABLES[i.id].icon} ${CONSUMABLES[i.id].name}`), h('span', { class: 'skill-meta' }, `×${i.qty}`))
          : null,
      ),
      usable.length ? null : h('p', { class: 'note' }, 'No tienes objetos usables en combate.'),
    );
  }

  const ctxLabel = c.context.type === 'final' ? '☠ GRAN PORTAL' : c.context.type === 'exam' ? '⚖ EXAMEN' : c.context.type === 'tower' ? `🗼 PISO ${c.context.floor}` : c.context.type === 'punishment' ? '⚠ ZONA DE CASTIGO' : `⚔ TURNO ${c.turn}`;

  return h(
    'main',
    { class: 'screen screen-top combat-screen' },
    h('div', { class: 'combat-head' }, ctxLabel),
    enemies,
    log,
    allies,
    h('div', { class: 'combat-controls' },
    mp,
    h(
      'div',
      { class: 'tabs' },
      h('button', { class: tab === 'skills' ? 'active' : '', onclick: () => { tab = 'skills'; app.render(); } }, 'Habilidades'),
      h('button', { class: tab === 'items' ? 'active' : '', onclick: () => { tab = 'items'; app.render(); } }, 'Objetos'),
      h('button', { onclick: () => act({ type: 'defend' }) }, '🛡 Defender'),
      h('button', { disabled: !c.canFlee, onclick: () => act({ type: 'flee' }) }, '🏃 Huir'),
    ),
    actions,
    ),
  );
}
