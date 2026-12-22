import { h } from '../dom';
import { systemWindow } from '../system-window';
import { panel, btn } from '../components';
import { CLASSES } from '../../data/classes';
import { AFFINITIES, awakeningFor } from '../../data/affinities';
import { SYNERGY_BY_ID } from '../../data/synergies';
import { LEGACY_TABLE, TOWER_UNLOCK_RUNS, playedRuns } from '../../core/meta';
import type { Game } from '../../core/game';
import type { App } from '../app';
import { ACH_BY_ID } from '../../data/achievements';
import { BLESSING_BY_ID } from '../../data/blessings';
import { pactLevel, PACT } from '../../data/pact';

function dmgPanel(g: Game): HTMLElement | null {
  const by = Object.entries(g.run.stats?.dmgBy ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
  if (!by.length) return null;
  const total = by.reduce((n, [, v]) => n + v, 0);
  const max = by[0][1];
  return panel('📊 Daño de la run', ...by.map(([k, v]) => h('div', { class: 'dmg-row' },
    h('span', { class: 'dmg-name' }, k),
    h('span', { class: 'dmg-bar' }, h('span', { style: `width:${Math.round((v / max) * 100)}%` })),
    h('span', { class: 'dmg-val' }, `${v} · ${Math.round((v / total) * 100)} %`))));
}

export function endScreen(app: App, g: Game): HTMLElement {
  const r = g.run;
  const p = g.p;
  const m = app.meta;
  const win = r.result === 'win';
  const aw = p.awakening ? awakeningFor(p.awakening.affinity, p.awakening.faction) : null;
  const legacyNow = LEGACY_TABLE.filter(([f]) => m.legacyFloor >= f).map(([, t]) => t);
  return h(
    'main',
    { class: `screen end-screen ${win ? 'win' : 'lose'}` },
    systemWindow({
      title: win ? 'RUN COMPLETADA' : 'HAS CAÍDO',
      lines: win
        ? ['Has sobrevivido al Gran Portal.', `${p.name} será recordado.`]
        : [`${p.name} ha muerto el día ${r.day}.`, 'El sistema busca un nuevo jugador…'],
      typeSpeed: app.meta.settings.textSpeed,
    }),
    panel(
      'Resumen',
      h('ul', { class: 'summary' },
        h('li', {}, `Nivel ${p.level} · rango ${p.rank}`),
        h('li', {}, `Clase: ${p.classId ? CLASSES[p.classId].name : 'ninguna'}`),
        h('li', {}, `Afinidades: ${p.affinities.map((a) => AFFINITIES[a].name).join(', ')}`),
        aw ? h('li', {}, `👑 ${aw.title}${p.awakening?.mega ? ' (mega despertar)' : ''}`) : null,
        h('li', {}, `Monstruos: ${r.counters.kills} · portales: ${r.counters.portals} · jefes: ${r.counters.bosses}`),
        h('li', {}, `Misiones diarias cumplidas: ${r.counters.questsDone}`),
        h('li', {}, `Sinergias activadas: ${r.synergiesFound.map((s) => SYNERGY_BY_ID[s]?.name).join(', ') || 'ninguna'}`),
      ),
    ),
    (r.achNew ?? []).length ? panel('🏆 Logros nuevos', ...(r.achNew ?? []).map((id) => ACH_BY_ID[id] ? h('p', {}, h('strong', {}, ACH_BY_ID[id].name), ` · ${ACH_BY_ID[id].desc} → insignia «${ACH_BY_ID[id].insignia}»`) : null)) : null,
    dmgPanel(g),
    (r.timeline ?? []).length ? panel('📜 Cronología', h('ul', { class: 'timeline' }, ...(r.timeline ?? []).map((t) => h('li', {}, h('span', { class: 'tl-day' }, `Día ${t.day}`), ` ${t.text}`)))) : null,
    (p.blessings ?? []).some((b) => BLESSING_BY_ID[b]) || (r.pact ?? []).length ? panel('Bendiciones y pacto', h('ul', { class: 'summary' },
      ...(p.blessings ?? []).filter((b) => BLESSING_BY_ID[b]).map((b) => h('li', {}, `✦ ${BLESSING_BY_ID[b].name}`)),
      ...PACT.filter((pd) => pactLevel(r.pact, pd.id)).map((pd) => h('li', {}, `🔥 ${pd.name} ${pactLevel(r.pact, pd.id)}`)),
      (r.threat ?? 0) ? h('li', {}, `Calor total: ${r.threat}`) : null)) : null,
    panel(
      'Progreso permanente',
      h('ul', { class: 'summary' },
        h('li', {}, `Runs terminadas: ${m.runsFinished} · victorias: ${m.wins} · racha: ${m.winStreak}`),
        h('li', {}, `Sinergias en el Códice: ${m.codex.synergies.length}`),
        h('li', {}, m.towerUnlocked ? `Torre desbloqueada · récord piso ${m.towerRecord}` : `Torre: ${playedRuns(m)}/${TOWER_UNLOCK_RUNS} runs para desbloquearla`),
        legacyNow.length ? h('li', {}, `Legado para la siguiente run: ${legacyNow.join(' · ')}`) : null,
      ),
    ),
    btn('Volver al inicio', () => app.leaveEndedRun()),
  );
}
