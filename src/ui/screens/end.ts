import { h } from '../dom';
import { systemWindow } from '../system-window';
import { panel, btn } from '../components';
import { CLASSES } from '../../data/classes';
import { AFFINITIES, awakeningFor } from '../../data/affinities';
import { SYNERGY_BY_ID } from '../../data/synergies';
import { LEGACY_TABLE, TOWER_UNLOCK_RUNS } from '../../core/meta';
import type { Game } from '../../core/game';
import type { App } from '../app';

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
    panel(
      'Progreso permanente',
      h('ul', { class: 'summary' },
        h('li', {}, `Runs terminadas: ${m.runsFinished} · victorias: ${m.wins} · racha: ${m.winStreak}`),
        h('li', {}, `Sinergias en el Códice: ${m.codex.synergies.length}`),
        h('li', {}, m.towerUnlocked ? `Torre desbloqueada · récord piso ${m.towerRecord}` : `Torre: ${m.runsFinished}/${TOWER_UNLOCK_RUNS} runs para desbloquearla`),
        legacyNow.length ? h('li', {}, `Legado para la siguiente run: ${legacyNow.join(' · ')}`) : null,
      ),
    ),
    btn('Volver al inicio', () => app.leaveEndedRun()),
  );
}
