import { h } from '../dom';
import { bar, statusIcons, characterPortrait, playerPortrait, btn } from '../components';
import { POTION_LIMIT, STATUS_NAMES, actsFirst, combatItemUsable, finishCombat, playerAct, skillCost, skillPreview, skillUsable, skillUses, type PlayerAction } from '../../core/combat';
import { EVOLUTIONS, SKILL_MASTERY_USES, skillMasteryLevel } from '../../data/progression';
import { AFFINITIES } from '../../data/affinities';
import { AFFIXES } from '../../data/enemies';
import { skillElement, weaknessesOf } from '../../data/elements';
import { masteryPath } from '../../data/mastery';
import { FUSIONS } from '../../data/fusions';
import { SKILLS } from '../../data/skills';
import { CONSUMABLES } from '../../data/items';
import type { Game } from '../../core/game';
import type { Combatant } from '../../core/types';
import type { App } from '../app';
import { sfx } from '../audio';
import { haptic } from '../haptics';
import { ENEMY_IMAGES, SUMMON_IMAGES, artUrl } from '../../data/art';
import { enemyArt, enemyArtId, hasEnemyArt } from '../enemy-art';

let target: string | null = null;
let tab: 'skills' | 'items' = 'skills';
let info: string | null = null;
let boostOn = false;

/** Nombres visibles de las etiquetas internas. */
const TAG_LABEL: Record<string, string> = {
  fisico: 'físico', magico: 'mágico', area: 'área', multigolpe: 'varios golpes', critico: 'crítico', curacion: 'curación',
  escudo: 'escudo', buff: 'mejora', debuff: 'perjuicio', distancia: 'a distancia', sigilo: 'sigilo', provocar: 'provocación',
  aturdir: 'aturde', drenar: 'drena vida', fuego: 'fuego', agua: 'agua', rayo: 'rayo', tierra: 'tierra', viento: 'viento',
  hielo: 'hielo', luz: 'luz', sombra: 'sombra', invocacion: 'invocación', veneno: 'veneno',
};

const TARGET_TEXT: Record<string, string> = { enemy: 'Un enemigo', all: 'Todos los enemigos', self: 'A ti', allies: 'Tu grupo', random: 'Enemigos al azar' };

function skillInfo(g: Game, id: string, targetUid: string | null): HTMLElement {
  const s = SKILLS[id];
  const uses = skillUses(g, id);
  const lvl = skillMasteryLevel(uses);
  const next = SKILL_MASTERY_USES[lvl];
  const pv = skillPreview(g, id, targetUid ?? undefined);
  const lines: (string | null)[] = [
    s.desc,
    `🎯 ${TARGET_TEXT[s.target] ?? s.target}${s.hits && s.hits > 1 ? ` · ${s.hits} golpes` : ''} · ◆ ${skillCost(g, id)} maná${s.cooldown ? ` · recarga ${s.cooldown}` : ''}`,
    pv && pv.hits ? `⚔ Daño estimado contra ${pv.targetName}: ${pv.min}–${pv.max}${pv.hits > 1 ? ` por golpe (${pv.hits} golpes)` : ''}${s.target === 'all' ? ' (a cada uno)' : ''} · crítico ${pv.crit} % (×${String(pv.critMul).replace('.', ',')})${pv.element === 'debil' ? ' · ¡EFICAZ! ×1,5' : pv.element === 'resiste' ? ' · resiste ×0,6' : ''}` : null,
    pv ? `🎯 Probabilidad de acertar: ${pv.hitChance} %` : null,
    s.heal ? `💚 Cura (escala con MAG)` : null,
    s.shield ? `🛡 Escudo${s.target === 'allies' ? ' para el grupo' : ''}` : null,
    ...(s.apply ?? []).map((a, i) => `✦ ${pv?.status[i]?.chance ?? Math.round(a.chance * 100)} % de ${STATUS_NAMES[a.id].toLowerCase()} al acertar (${a.turns} t)`),
    ...(s.self ?? []).map((a) => `✦ ${STATUS_NAMES[a.id]} ${s.target === 'allies' ? 'al grupo' : 'para ti'} (${a.turns} t)`),
    s.tags.length ? `Tipo: ${s.tags.map((t) => TAG_LABEL[t] ?? t).join(', ')}` : null,
    id === 'atacar' ? null : `📈 Maestría ${lvl}/3 · ${uses} usos${next ? ` (siguiente a los ${next})` : ''}`,
    ...(id === 'atacar' ? [] : masteryLines(g, id, lvl)),
    EVOLUTIONS[id] ? `🧬 Evoluciona en «${SKILLS[EVOLUTIONS[id]].name}» con maestría 3.` : null,
    ...FUSIONS.filter((f) => (f.a === id || f.b === id) && g.meta.recipes.includes(f.id)).map((f) => `🧪 Receta conocida: con ${SKILLS[f.a === id ? f.b : f.a].name} → ${SKILLS[f.result].name}.`),
  ];
  return h('div', { class: 'skill-info' },
    h('div', { class: 'skill-info-head' }, h('strong', {}, s.name), h('button', { class: 'mini-btn', type: 'button', 'aria-label': 'Cerrar', onclick: () => { info = null; refresh(); } }, '✕')),
    ...lines.filter(Boolean).map((l) => h('div', { class: 'skill-info-line' }, l!)));
}

let refresh: () => void = () => {};

function masteryLines(g: Game, id: string, lvl: number): string[] {
  const p = masteryPath(id);
  const br = g.p.branches?.[id];
  const mark = (on: boolean) => (on ? '✔' : '·');
  return [
    `${mark(lvl >= 1)} Nv 1: ${p.l1.text}`,
    br === undefined ? `${mark(false)} Nv 2: elige A (${p.a.text}) o B (${p.b.text})` : `${mark(lvl >= 2)} Nv 2: ${br === 1 ? p.b.text : p.a.text}`,
    `${mark(lvl >= 3)} Nv 3: ${p.l3.text}`,
  ];
}

/** Color de la afinidad de un ataque (los ataques sin afinidad no llevan color). */
function skillColor(tags: string[]): string | null {
  const el = skillElement(tags);
  return el ? AFFINITIES[el].color : null;
}

/** Invocación con ilustración propia, o la del enemigo alzado (no-muertos del Nigromante). */
function summonArtUrl(refId: string): string | null {
  if (SUMMON_IMAGES.has(refId)) return artUrl('invocaciones', refId);
  if (ENEMY_IMAGES.has(refId)) return artUrl('enemigos', refId);
  return null;
}

function enemyCard(g: Game, c: Combatant, selected: boolean, onPick: () => void): HTMLElement {
  const dead = c.hp <= 0;
  const combat = g.run.combat!;
  const el = c.element ? AFFINITIES[c.element] : null;
  const known = g.meta.weak[c.refId] ?? [];
  const weakShown = c.element ? weaknessesOf(c.element).filter((w) => known.includes(w)) : [];
  return h(
    'button',
    { class: `enemy-card${selected ? ' selected' : ''}${dead ? ' dead' : ''}${c.boss ? ' boss' : ''}`, onclick: dead ? undefined : onPick, disabled: dead },
    c.role === 'enemy' && c.portrait !== '📦' && hasEnemyArt(enemyArtId(c.refId, c.art), c.art ?? c.refId)
      ? enemyArt(enemyArtId(c.refId, c.art), c.tags, !!c.boss, c.boss ? 96 : 72, c.art ?? c.refId)
      : h('div', { class: 'enemy-icon' }, c.portrait ?? '👾'),
    selected && !dead ? h('div', { class: 'target-mark' }, '🎯 Objetivo') : null,
    h('div', { class: 'enemy-name' }, el ? h('span', { class: 'el-badge', style: `--aff:${el.color}`, title: el.name }, el.icon) : null, c.name, h('small', {}, ` Nv.${c.level}`)),
    c.affixes?.length ? h('div', { class: 'affixes' }, ...c.affixes.map((a) => h('span', { title: AFFIXES[a].desc }, `${AFFIXES[a].icon} ${AFFIXES[a].name}`))) : null,
    bar(c.hp, c.maxHp, 'hp'),
    !dead && c.guardMax ? h('div', { class: `guard${c.broken ? ' broken' : ''}`, title: 'Guardia: golpea su debilidad o con críticos para romperla' }, c.broken ? '💥 ROTO' : '🛡'.repeat(c.guard ?? 0) + '·'.repeat(Math.max(0, c.guardMax - (c.guard ?? 0)))) : null,
    weakShown.length ? h('div', { class: 'weak-line' }, `Débil: ${weakShown.map((w) => AFFINITIES[w].icon).join(' ')}`) : null,
    statusIcons(c.statuses),
    !dead && actsFirst(combat, c) && !c.broken ? h('div', { class: 'fast' }, '⚡ Actúa antes que tú') : null,
    !dead && c.intent ? h('div', { class: `intent${c.charge ? ' charge' : ''}` }, c.charge ? c.intent.text : `⚠ ${c.intent.text}`) : null,
  );
}

function allyChip(g: Game, c: Combatant): HTMLElement {
  const face = c.role === 'player'
    ? playerPortrait(g.p.portrait, 34)
    : c.role === 'companion' && c.portrait
      ? characterPortrait(c.portrait, 34)
      : c.role === 'summon' && summonArtUrl(c.refId)
        ? h('div', { class: 'ally-icon has-img' }, h('img', { src: summonArtUrl(c.refId)!, alt: '', decoding: 'async' }))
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
  refresh = () => app.render();
  const alive = c.enemies.filter((e) => e.hp > 0);
  if (!target || !alive.some((e) => e.uid === target)) target = alive[0]?.uid ?? null;

  const act = (a: PlayerAction) => {
    const before = c.enemies.reduce((s, e) => s + e.hp, 0);
    const hpBefore = g.p.hp;
    const boost = a.type === 'skill' && boostOn;
    boostOn = false;
    app.act((gg) => playerAct(gg, a.type === 'skill' ? { ...a, target: target ?? undefined, boost } : a));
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

  const enemies = h('div', { class: 'enemy-grid' }, ...c.enemies.map((e) => enemyCard(g, e, e.uid === target, () => { target = e.uid; sfx.click(); app.render(); })));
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
        const lvl = skillMasteryLevel(skillUses(g, id));
        const cost = skillCost(g, id);
        const infoBtn = h('button', { class: 'skill-info-btn', type: 'button', 'aria-label': `Información de ${s.name}`, onclick: (ev: Event) => { ev.stopPropagation(); info = info === id ? null : id; sfx.click(); app.render(); } }, 'ⓘ');
        const color = skillColor(s.tags);
        return h(
          'div',
          { class: 'skill-cell' },
          h(
            'button',
            { class: `skill-btn${s.pool === 'awakening' ? ' awakening' : ''}${s.pool === 'fusion' ? ' fusion' : ''}${color ? ' aff' : ''}${info === id ? ' info-open' : ''}`, style: color ? `--aff:${color}` : undefined, disabled: !u.ok, onclick: () => { haptic('light'); info = null; act({ type: 'skill', id }); } },
            h('span', { class: 'skill-name' }, s.name, lvl ? h('small', { class: 'skill-lvl' }, ` ${'★'.repeat(lvl)}`) : null),
            h('span', { class: 'skill-meta' }, cd > 0 ? `⏳${cd}` : cost ? `◆${cost}` : 'libre'),
          ),
          infoBtn,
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
      h('p', { class: 'note' }, `Pociones en este combate: ${c.potions ?? 0}/${POTION_LIMIT}`),
    );
  }

  const ctxLabel = c.context.type === 'final' ? '☠ GRAN PORTAL' : c.context.type === 'exam' ? '⚖ EXAMEN' : c.context.type === 'tower' ? `🗼 PISO ${c.context.floor}` : c.context.type === 'punishment' ? '⚠ ZONA DE CASTIGO' : `⚔ TURNO ${c.turn}`;

  return h(
    'main',
    { class: 'screen screen-top combat-screen' },
    h('div', { class: 'combat-head' }, ctxLabel),
    enemies,
    alive.length > 1 ? h('p', { class: 'note target-hint' }, 'Toca un enemigo para elegir a quién atacas.') : null,
    log,
    allies,
    h('div', { class: 'combat-controls' },
    mp,
    h(
      'div',
      { class: 'tabs' },
      h('button', { class: tab === 'skills' ? 'active' : '', onclick: () => { tab = 'skills'; app.render(); } }, 'Habilidades'),
      h('button', { class: tab === 'items' ? 'active' : '', onclick: () => { tab = 'items'; app.render(); } }, 'Objetos'),
      h('button', { class: boostOn ? 'active boost' : 'boost', disabled: !(c.impulse ?? 0), title: 'Gasta el Impulso acumulado en tu próximo ataque: +30 % por punto', onclick: () => { boostOn = !boostOn; app.render(); } }, `⚡ ${c.impulse ?? 0}/3`),
      h('button', { onclick: () => act({ type: 'defend' }) }, '🛡 Defender'),
      h('button', { disabled: !c.canFlee, onclick: () => act({ type: 'flee' }) }, '🏃 Huir'),
    ),
    h('div', { class: 'combat-actions-scroll' },
      info && SKILLS[info] && tab === 'skills' ? skillInfo(g, info, target) : null,
      actions),
    ),
  );
}
