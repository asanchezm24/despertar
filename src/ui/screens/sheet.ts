import { h } from '../dom';
import { panel, btn, bar, affinityChip, characterPortrait, playerPortrait } from '../components';
import { STAT_NAMES, totalStats, expToNext, RANK_EXAM_LEVEL } from '../../core/player';
import { STAT_KEYS } from '../../core/types';
import { SKILLS } from '../../data/skills';
import { CLASSES } from '../../data/classes';
import { AFFINITIES, MASTERY_THRESHOLD, awakeningFor } from '../../data/affinities';
import { MAX_SKILLS, type Game } from '../../core/game';
import type { App } from '../app';

export function sheetScreen(app: App, g: Game): HTMLElement {
  const p = g.p;
  const d = g.d;
  const st = totalStats(p);
  const cls = p.classId ? CLASSES[p.classId] : null;
  const aw = p.awakening ? awakeningFor(p.awakening.affinity, p.awakening.faction) : null;

  const stats = h('div', { class: 'stat-grid' });
  for (const k of STAT_KEYS) {
    const diff = st[k] - p.stats[k];
    stats.append(h('div', { class: 'stat-cell' }, h('span', { class: 'stat-key' }, STAT_NAMES[k]), h('span', { class: 'stat-val' }, String(st[k]), diff ? h('small', { class: diff > 0 ? 'up' : 'down' }, ` ${diff > 0 ? '+' : ''}${diff}`) : null)));
  }
  const derivedGrid = h('div', { class: 'stat-grid' },
    ...[['ATQ', d.atk], ['MAG', d.mag], ['DEF', d.def], ['Crítico', `${Math.round(d.crit)} %`], ['Evasión', `${Math.round(d.evasion)} %`], ['Velocidad', d.agi]]
      .map(([k, v]) => h('div', { class: 'stat-cell' }, h('span', { class: 'stat-key' }, String(k)), h('span', { class: 'stat-val' }, String(typeof v === 'number' ? Math.round(v) : v)))));

  const mastery = h('div', { class: 'list' }, ...p.affinities.map((a) => h('div', { class: 'mastery-row' }, affinityChip(a), bar(p.mastery[a] ?? 0, MASTERY_THRESHOLD, 'exp', `Dominio ${Math.min(MASTERY_THRESHOLD, p.mastery[a] ?? 0)}/${MASTERY_THRESHOLD}`))));

  const skills = h('div', { class: 'list' }, ...p.skills.map((id) => {
    const s = SKILLS[id];
    if (!s) return null;
    return h('div', { class: 'skill-row' },
      h('div', { class: 'item-main' }, h('span', { class: 'item-name' }, s.name, s.cost ? h('small', {}, ` ◆${s.cost}`) : null), h('span', { class: 'item-desc' }, s.desc)),
      id !== 'atacar' && p.skills.length > 1
        ? h('button', { class: 'mini-btn', onclick: () => { if (confirm(`¿Olvidar ${s.name}?`)) app.act((gg) => { gg.p.skills = gg.p.skills.filter((x) => x !== id); }); } }, 'Olvidar')
        : null);
  }));

  const comps = g.run.companions.map((c) => h('div', { class: 'companion-row' },
    c.characterId ? characterPortrait(c.characterId, 40) : h('div', { class: 'ally-icon' }, CLASSES[c.classId]?.icon ?? '🧑'),
    h('div', { class: 'item-main' },
      h('span', { class: 'item-name' }, `${c.name} · ${CLASSES[c.classId]?.name ?? ''} ${c.rank}`),
      h('span', { class: 'item-desc' }, `Nv.${c.level} · ❤ ${c.hp}/${c.maxHp} · sueldo ${c.wage}/día${c.daysLeft != null ? ` · ${c.daysLeft} días` : ''}`),
      bar(c.loyalty, 100, 'loyal', `Lealtad ${Math.round(c.loyalty)}`))));

  const nextExam = (['D', 'C', 'B', 'A', 'S'] as const).find((r) => RANK_EXAM_LEVEL[r] > 0 && 'EDCBAS'.indexOf(r) === 'EDCBAS'.indexOf(p.rank) + 1);

  return h('main', { class: 'screen screen-top' },
    h('div', { class: 'overlay-head' }, h('h1', {}, '👤 Estado'), btn('✕', () => app.close(), { variant: 'ghost' })),
    h('div', { class: 'sheet-id' }, playerPortrait(p.portrait, 72), h('div', {},
      h('div', { class: 'hud-name' }, p.name, h('span', { class: `rank-badge rank-${p.rank}` }, p.rank)),
      h('div', { class: 'hud-sub' }, `Nivel ${p.level} · EXP ${p.exp}/${expToNext(p.level)}`),
      h('div', { class: 'hud-sub' }, cls ? `${cls.icon} ${cls.name}` : 'Sin clase (cambio de clase al nivel 10)'),
      nextExam ? h('div', { class: 'hud-sub' }, `Examen a rango ${nextExam}: nivel ${RANK_EXAM_LEVEL[nextExam]}`) : null)),
    cls?.passiveText ? panel('Pasiva de clase', h('p', {}, cls.passiveText)) : null,
    aw ? panel(`👑 ${aw.title}`, h('p', {}, aw.passive)) : null,
    panel('Stats', stats),
    panel('Combate', h('p', { class: 'note' }, `❤ ${d.maxHp} · ◆ ${d.maxMp}`), derivedGrid),
    panel('Afinidades', mastery),
    p.tempMods.length ? panel('Efectos temporales', h('ul', { class: 'summary' }, ...p.tempMods.map((m) => h('li', {}, `${m.reason}: ${m.amount > 0 ? '+' : ''}${m.amount} ${STAT_NAMES[m.stat]} (${m.days} días)`)))) : null,
    panel(`Habilidades (${p.skills.length}/${MAX_SKILLS})`, skills),
    comps.length ? panel('Compañeros', ...comps) : null,
    p.shadows.length ? panel('Ejército de sombras', h('p', {}, p.shadows.join(', '))) : null,
  );
  void AFFINITIES;
}
