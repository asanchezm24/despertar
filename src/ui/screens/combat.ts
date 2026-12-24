import { h } from '../dom';
import { bar, statusIcons, characterPortrait, btn } from '../components';
import { POTION_LIMIT, STATUS_NAMES, actsFirst, marshalOrder, marshalReady, combatItemUsable, finishCombat, playerAct, skillCost, skillPreview, skillUsable, skillUses, type PlayerAction } from '../../core/combat';
import { EVOLUTIONS, SKILL_MASTERY_USES, skillMasteryLevel } from '../../data/progression';
import { AFFINITIES } from '../../data/affinities';
import { AFFIXES } from '../../data/enemies';
import { skillElement, weaknessesOf } from '../../data/elements';
import { masteryPath } from '../../data/mastery';
import { FUSIONS, RESONANCE_WORD } from '../../data/fusions';
import { SKILLS } from '../../data/skills';
import { CONSUMABLES } from '../../data/items';
import type { Game } from '../../core/game';
import type { CombatState, Combatant } from '../../core/types';
import type { App } from '../app';
import { sfx } from '../audio';
import { haptic } from '../haptics';
import { ENEMY_IMAGES, SUMMON_IMAGES, artUrl } from '../../data/art';
import { enemyArt, enemyArtId, hasEnemyArt } from '../enemy-art';
import { combatFeed } from '../feed';
import { hasShadowSprite, hunterSprite, shadowSprite } from '../pixel-art';
import { enemySpriteFor } from '../../data/pixel-enemies';
import { gridSvg } from '../../data/pixel';
import { resolveCombat } from '../../core/autoplay';
import { toast } from '../system-window';
import { battleStage, targetSelector } from '../battle-stage';

/** «⚡ Resolver»: solo contra enemigos claramente inferiores (sin jefes ni élites). */
function easyFight(g: Game): boolean {
  const c = g.run.combat;
  if (!c || c.finished) return false;
  const alive = c.enemies.filter((e) => e.hp > 0);
  const pl = c.allies.find((a) => a.role === 'player');
  return alive.length > 0 && !!pl && pl.hp > pl.maxHp * 0.5 && alive.every((e) => !e.boss && !e.affixes?.length && e.level <= g.p.level - 3);
}

let target: string | null = null;
let tab: 'skills' | 'items' = 'skills';
let info: string | null = null;
let boostOn = false;
/** Vida anterior de cada combatiente: para los números flotantes. */
let prevHp = new Map<string, number>();
let prevLog = 0;
/** Animaciones de este render (uid → clases) y color del impacto. */
const fx = new Map<string, string>();
const fxColor = new Map<string, string>();
let screenFx = '';

const EL_COLOR: Record<string, string> = { fuego: '#ff6a3a', agua: '#3aa8ff', rayo: '#ffe14a', tierra: '#c08a4a', viento: '#9effc0', hielo: '#aef0ff', luz: '#fff3a8', sombra: '#a06bff' };

/** Compara con el render anterior para decidir qué se anima (quién ataca, quién recibe, quién cae). */
function computeFx(c: CombatState): void {
  fx.clear();
  fxColor.clear();
  screenFx = '';
  const lines = c.log.slice(prevLog);
  prevLog = c.log.length;
  if (lines.length && prevHp.size) announce(lines.filter((l) => !l.startsWith('—')).slice(-4).join(' '));
  if (!lines.length || !prevHp.size) return;
  const add = (uid: string, k: string) => fx.set(uid, `${fx.get(uid) ?? ''} ${k}`.trim());
  const used = lines.map((l) => /^Usas (.+?)\./.exec(l)?.[1]).find(Boolean);
  const sk = used ? Object.values(SKILLS).find((s) => s.name === used) : undefined;
  const el = sk ? skillElement(sk.tags) : undefined;
  const pl = c.allies.find((a) => a.role === 'player');
  if (used && pl) add(pl.uid, 'fx-lunge');
  for (const x of [...c.enemies, ...c.allies]) {
    const before = prevHp.get(x.uid);
    if (before === undefined) continue;
    if (x.hp < before) {
      add(x.uid, 'fx-hit');
      if (x.side === 'enemy') fxColor.set(x.uid, (el && EL_COLOR[el]) || '#ffffff');
    }
    if (before > 0 && x.hp <= 0) add(x.uid, 'fx-die');
  }
  for (const e of c.enemies) if (e.hp > 0 && lines.some((l) => l.startsWith(`${e.name} usa`))) add(e.uid, 'fx-attack');
  for (const a of c.allies) if (a.role !== 'player' && a.hp > 0 && lines.some((l) => l.startsWith(`${a.name} `) && !l.includes(' a '))) add(a.uid, 'fx-lunge');
  if (lines.some((l) => l.includes('crítico'))) screenFx = ' fx-shake';
  else if (lines.some((l) => l.includes('GUARDIA ROTA') || l.includes('FASE'))) screenFx = ' fx-shake';
}
let prevCombat: unknown = null;
/** Combate cuyo sonido de resultado ya ha sonado. */
let resultHeard: unknown = null;

/** Región «aria-live» fija (fuera de la pantalla que se redibuja): VoiceOver lee el resultado de la ronda. */
let liveEl: HTMLElement | null = null;
function announce(text: string): void {
  if (!text) return;
  if (!liveEl) {
    liveEl = h('div', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
    document.body.appendChild(liveEl);
  }
  const el = liveEl;
  el.textContent = '';
  setTimeout(() => { el.textContent = text.replace(/[⚔🛡⚠☄💥🔮👑]/gu, ''); }, 60);
}

function floatNum(uid: string, hp: number): HTMLElement | null {
  const before = prevHp.get(uid);
  if (before === undefined || before === hp) return null;
  const d = hp - before;
  return h('span', { class: `float-num ${d < 0 ? 'dmg' : 'heal'}` }, d < 0 ? `−${-d}` : `+${d}`);
}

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
    ...resonanceHints(g, id),
  ];
  return h('div', { class: 'skill-info' },
    h('div', { class: 'skill-info-head' }, h('strong', {}, s.name), h('button', { class: 'mini-btn', type: 'button', 'aria-label': 'Cerrar', onclick: () => { info = null; refresh(); } }, '✕')),
    ...lines.filter(Boolean).map((l) => h('div', { class: 'skill-info-line' }, l!)));
}

let refresh: () => void = () => {};

/** Pistas sutiles de fusión: «resuena con algo que arde». */
function resonanceHints(g: Game, id: string): string[] {
  if (skillMasteryLevel(skillUses(g, id)) < 1) return [];
  const words = new Set<string>();
  for (const f of FUSIONS) {
    if ((f.a !== id && f.b !== id) || g.meta.recipes.includes(f.id)) continue;
    const other = SKILLS[f.a === id ? f.b : f.a];
    if (!other) continue;
    const key = other.affinity ?? other.tags.find((t) => RESONANCE_WORD[t]);
    if (key && RESONANCE_WORD[key]) words.add(RESONANCE_WORD[key]);
  }
  return [...words].slice(0, 2).map((w) => `🧪 Esta técnica resuena con ${w}…`);
}

/** ¿Tiene equipado un compañero de fusión? (brillo suave en el botón). */
function resonates(g: Game, id: string): boolean {
  return FUSIONS.some((f) => (f.a === id && g.p.skills.includes(f.b)) || (f.b === id && g.p.skills.includes(f.a)));
}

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

function pixelOn(g: Game): boolean {
  return g.meta.settings.pixelArt !== false;
}

/** Sprite de píxeles del enemigo, escalado para caber en su hueco. */
function enemyPixel(c: Combatant, size: number): HTMLElement {
  const s = enemySpriteFor(c.refId, c.art, c.portrait === '📦')!;
  const w = Math.max(...s.grid.map((r) => r.length));
  const hh = s.grid.length;
  const scale = Math.min(size * 1.15 / w, size / hh);
  const el = h('div', { class: `enemy-art px-enemy idle${c.boss ? ' boss' : ''}`, style: `height:${size}px` });
  el.innerHTML = gridSvg(s.grid, s.pal, scale);
  return el;
}

function enemyCard(g: Game, c: Combatant, selected: boolean, onPick: () => void): HTMLElement {
  const dead = c.hp <= 0;
  const combat = g.run.combat!;
  const el = c.element ? AFFINITIES[c.element] : null;
  const known = g.meta.weak[c.refId] ?? [];
  const weakShown = c.element ? weaknessesOf(c.element).filter((w) => known.includes(w)) : [];
  return h(
    'button',
    { class: `enemy-card${selected ? ' selected' : ''}${dead ? ' dead' : ''}${c.boss ? ' boss' : ''} ${fx.get(c.uid) ?? ''}`, style: fxColor.get(c.uid) ? `--fx:${fxColor.get(c.uid)}` : undefined, onclick: dead ? undefined : onPick, disabled: dead },
    fx.get(c.uid)?.includes('fx-hit') ? h('span', { class: 'fx-spark' }) : null,
    pixelOn(g) && enemySpriteFor(c.refId, c.art, c.portrait === '📦')
      ? enemyPixel(c, combat.enemies.length >= 4 ? 50 : c.boss ? 84 : 62)
      : c.role === 'enemy' && c.portrait !== '📦' && hasEnemyArt(enemyArtId(c.refId, c.art), c.art ?? c.refId)
      ? enemyArt(enemyArtId(c.refId, c.art), c.tags, !!c.boss, combat.enemies.length >= 4 ? 50 : c.boss ? 84 : 62, c.art ?? c.refId)
      : h('div', { class: 'enemy-icon' }, c.portrait ?? '👾'),
    floatNum(c.uid, c.hp),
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

/** Ficha del enemigo elegido (bajo el escenario lateral): todo lo que antes iba en su tarjeta. */
function targetPanel(g: Game, c: Combatant): HTMLElement {
  const combat = g.run.combat!;
  const el = c.element ? AFFINITIES[c.element] : null;
  const known = g.meta.weak[c.refId] ?? [];
  const weakShown = c.element ? weaknessesOf(c.element).filter((w) => known.includes(w)) : [];
  return h('div', { class: `target-panel${c.boss ? ' boss' : ''}` },
    h('div', { class: 'tp-head' },
      h('span', { class: 'enemy-name' }, el ? h('span', { class: 'el-badge', style: `--aff:${el.color}`, title: el.name }, el.icon) : null, c.name, h('small', {}, ` Nv.${c.level}`)),
      c.guardMax ? h('span', { class: `guard${c.broken ? ' broken' : ''}`, title: 'Guardia: golpea su debilidad o con críticos para romperla' }, c.broken ? '💥 ROTO' : '🛡'.repeat(c.guard ?? 0) + '·'.repeat(Math.max(0, c.guardMax - (c.guard ?? 0)))) : null),
    bar(c.hp, c.maxHp, 'hp'),
    h('div', { class: 'tp-tags' },
      ...(c.affixes ?? []).map((a) => h('span', { title: AFFIXES[a].desc }, `${AFFIXES[a].icon} ${AFFIXES[a].name}`)),
      weakShown.length ? h('span', { class: 'weak-line' }, `Débil: ${weakShown.map((w) => AFFINITIES[w].icon).join(' ')}`) : null,
      actsFirst(combat, c) && !c.broken ? h('span', { class: 'fast' }, '⚡ Actúa antes') : null,
      statusIcons(c.statuses)),
    c.intent ? h('div', { class: `intent${c.charge ? ' charge' : ''}` }, c.charge ? c.intent.text : `⚠ ${c.intent.text}`) : null);
}

function allyChip(g: Game, c: Combatant): HTMLElement {
  const anim = fx.get(c.uid) ?? '';
  const face = c.role === 'player'
    ? hunterSprite(g.p.look, 2, `idle ${anim}`)
    : c.role === 'companion' && c.portrait
      ? characterPortrait(c.portrait, 34)
      : c.role === 'summon' && hasShadowSprite(c.refId)
        ? shadowSprite(c.refId, 1.5, `idle ${anim}`)
      : c.role === 'summon' && summonArtUrl(c.refId)
        ? h('div', { class: 'ally-icon has-img' }, h('img', { src: summonArtUrl(c.refId)!, alt: '', decoding: 'async' }))
        : h('div', { class: 'ally-icon' }, c.portrait ?? (c.role === 'companion' ? '🧑' : '✦'));
  return h(
    'div',
    { class: `ally-chip ${c.role}${c.hp <= 0 ? ' dead' : ''}${anim.includes('hit') ? ' fx-hit' : ''}` },
    floatNum(c.uid, c.hp),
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
    // Solo una vez por combate: cambiar entre Resumido y Detallado redibuja la pantalla.
    if (resultHeard !== c) {
      resultHeard = c;
      if (win && !c.mods.cut) sfx.victory();
      else if (c.finished === 'lose') sfx.defeat();
    }
    return h(
      'main',
      { class: `screen combat-screen result-${c.finished}` },
      h('div', { class: 'combat-result' }, c.mods.cut ? 'TE SUPERAN' : win ? 'VICTORIA' : c.finished === 'fled' ? 'HUIDA' : 'DERROTA'),
      c.bestHit || c.dmgBy ? h('div', { class: 'dmg-break' },
        h('div', { class: 'dmg-break-title' }, '📊 Desglose de daño'),
        ...Object.entries(c.dmgBy ?? {}).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => h('div', { class: 'dmg-row' }, h('span', {}, k), h('strong', {}, String(v)))),
        c.bestHit ? h('div', { class: 'note' }, `Mayor golpe: ${c.bestHit.skill} · ${c.bestHit.dmg}${c.bestHit.tags.length ? ` (${c.bestHit.tags.join(', ')})` : ''}`) : null) : null,
      combatFeed(c, () => app.render(), true),
      btn('Continuar', () => app.act((gg) => finishCombat(gg))),
    );
  }

  if (prevCombat !== c) { prevCombat = c; prevHp = new Map(); prevLog = c.log.length; }
  computeFx(c);
  const side = pixelOn(g);
  // Elegir objetivo solo cambia el escenario y la ficha: no se redibuja toda la pantalla
  // ni se repiten las animaciones del último turno.
  const stageWrap = (withFx: boolean): HTMLElement => {
    const tgt = c.enemies.find((e) => e.uid === target && e.hp > 0);
    const f = withFx ? { fx, fxColor, floatNum } : { fx: new Map<string, string>(), fxColor: new Map<string, string>(), floatNum: () => null };
    return h('div', { class: 'stage-wrap' }, battleStage(g, c, target, pick, f), targetSelector(c, target, pick), tgt ? targetPanel(g, tgt) : null);
  };
  const pick = (uid: string) => {
    if (uid === target) return;
    target = uid;
    sfx.click();
    if (!side) { app.render(); return; }
    const old = document.querySelector('.stage-wrap');
    if (!old) { app.render(); return; }
    old.replaceWith(stageWrap(false));
    (document.querySelector(`[data-focus="tgt-${uid}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
  };
  const enemies = side
    ? stageWrap(true)
    : h('div', { class: 'enemy-grid' }, ...c.enemies.map((e) => enemyCard(g, e, e.uid === target, () => pick(e.uid))));
  const allies = h('div', { class: `ally-row${side ? ' compact' : ''}` }, ...c.allies.map((a) => allyChip(g, a)));
  const log = combatFeed(c, () => app.render());
  const mp = h('div', { class: 'mp-line' }, bar(g.p.mp, g.d.maxMp, 'mp', `◆ Maná ${g.p.mp}/${g.d.maxMp}`));

  let actions: HTMLElement;
  if (tab === 'skills') {
    actions = h(
      'div',
      { class: 'skill-grid' },
      ...g.combatSkills().map((id) => {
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
            { 'data-focus': `sk-${id}`, class: `skill-btn${s.pool === 'awakening' ? ' awakening' : ''}${s.pool === 'fusion' ? ' fusion' : ''}${resonates(g, id) ? ' resonates' : ''}${color ? ' aff' : ''}${info === id ? ' info-open' : ''}`, style: color ? `--aff:${color}` : undefined, disabled: !u.ok, onclick: () => { haptic('light'); info = null; act({ type: 'skill', id }); } },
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

  const screen = h(
    'main',
    { class: `screen screen-top combat-screen${screenFx}` },
    h('div', { class: 'combat-head' }, ctxLabel),
    enemies,
    alive.length > 1 && !side ? h('p', { class: 'note target-hint' }, 'Toca un enemigo para elegir a quién atacas.') : null,
    allies,
    log,
    h('div', { class: 'combat-controls' },
    mp,
    h(
      'div',
      { class: 'tabs' },
      h('button', { class: tab === 'skills' ? 'active' : '', onclick: () => { tab = 'skills'; app.render(); } }, 'Habilidades'),
      h('button', { class: tab === 'items' ? 'active' : '', onclick: () => { tab = 'items'; app.render(); } }, 'Objetos'),
      h('button', { class: boostOn ? 'active boost' : 'boost', disabled: !(c.impulse ?? 0), title: 'Gasta el Impulso acumulado en tu próximo ataque: +30 % por punto', onclick: () => { boostOn = !boostOn; app.render(); } }, `⚡ ${c.impulse ?? 0}/3`),
      h('button', { onclick: () => act({ type: 'defend' }) }, '🛡 Defender'),
      c.allies.some((a) => a.role === 'summon' && a.hp > 0 && a.tags.includes('doble'))
        ? h('button', { class: c.mods.marshal ? 'active boost' : 'boost', disabled: !marshalReady(c), title: 'Orden de Mariscal: 1 de Impulso, tus sombras Mariscal atacan dos veces esta ronda (luego descansan 2 rondas)', onclick: () => { sfx.click(); app.act((gg) => marshalOrder(gg)); } }, (c.mods.marshalCd ?? 0) > 0 && !c.mods.marshal ? `👑 ⏳${c.mods.marshalCd}` : '👑 Orden')
        : null,
      h('button', { disabled: !c.canFlee, onclick: () => act({ type: 'flee' }) }, '🏃 Huir'),
      easyFight(g) ? h('button', { class: 'boost', title: 'Combate fácil: se resuelve solo con una IA prudente', onclick: () => { sfx.click(); let why: string = 'done'; app.act((gg) => { why = resolveCombat(gg, gg.rng); }); if (why === 'risk') toast('⚠ Resolver se detiene: tienes poca vida y ninguna curación disponible.'); else if (why === 'stuck') toast('⚠ Resolver se detiene: el combate no avanza.'); } }, '⚡ Resolver') : null,
    ),
    h('div', { class: 'combat-actions-scroll' },
      info && SKILLS[info] && tab === 'skills' ? skillInfo(g, info, target) : null,
      actions),
    ),
  );
  prevHp = new Map([...c.enemies, ...c.allies].map((x) => [x.uid, x.hp]));
  return screen;
}
