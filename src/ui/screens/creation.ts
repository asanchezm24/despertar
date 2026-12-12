// Creación de personaje: nombre y retrato → afinidad (+ legado) → test → resultado.

import { h } from '../dom';
import { AFFINITY_PASSIVES } from '../../data/progression';
import { systemWindow } from '../system-window';
import { PORTRAIT_COUNT, playerPortrait, btn, panel } from '../components';
import { AFFINITIES, AFFINITY_IDS } from '../../data/affinities';
import { TEST_QUESTIONS, TEST_LENGTH, type TestAnswer, type TestQuestion } from '../../data/test-questions';
import { Game, RELICS } from '../../core/game';
import { legacy } from '../../core/meta';
import { Rng } from '../../core/rng';
import { STAT_KEYS, type AffinityId } from '../../core/types';
import { STAT_NAMES } from '../../core/player';
import type { App } from '../app';
import { sfx } from '../audio';
import { haptic } from '../haptics';

interface Draft {
  step: 'identity' | 'affinity' | 'test' | 'result';
  name: string;
  portrait: number;
  affinity: AffinityId | null;
  second: AffinityId | null;
  relic: string | null;
  relicOptions: string[];
  questions: TestQuestion[];
  answers: TestAnswer[];
  game?: Game;
}

let draft: Draft | null = null;

function newDraft(): Draft {
  const rng = new Rng();
  return {
    step: 'identity',
    name: '',
    portrait: rng.int(0, PORTRAIT_COUNT - 1),
    affinity: null,
    second: null,
    relic: null,
    relicOptions: rng.sample(Object.keys(RELICS), 3),
    questions: rng.sample(TEST_QUESTIONS, TEST_LENGTH).map((q) => ({ ...q, answers: rng.shuffle(q.answers) })),
    answers: [],
  };
}

export function creationScreen(app: App): HTMLElement {
  if (!draft) draft = newDraft();
  const d = draft;
  const rerender = () => app.render();
  const back = () => {
    draft = null;
    app.go('title');
  };

  if (d.step === 'identity') {
    const input = h('input', { class: 'text-input', type: 'text', maxlength: 18, placeholder: 'Tu nombre de cazador', value: d.name, autocomplete: 'off' }) as HTMLInputElement;
    input.addEventListener('input', () => (d.name = input.value));
    const grid = h('div', { class: 'portrait-grid' });
    for (let i = 0; i < PORTRAIT_COUNT; i++) {
      const cell = h('button', { class: `portrait-cell${i === d.portrait ? ' selected' : ''}`, onclick: () => { d.portrait = i; sfx.click(); rerender(); } }, playerPortrait(i, 56));
      grid.append(cell);
    }
    return h(
      'main',
      { class: 'screen' },
      systemWindow({ title: 'REGISTRO', lines: ['Registro de nuevo cazador.'], typeSpeed: 0 }),
      panel('Nombre', input),
      panel('Retrato', grid),
      h('div', { class: 'row' },
        btn('Volver', back, { variant: 'ghost' }),
        btn('Siguiente', () => { d.step = 'affinity'; sfx.select(); rerender(); }),
      ),
    );
  }

  if (d.step === 'affinity') {
    const lg = legacy(app.meta.legacyFloor);
    const grid = h('div', { class: 'affinity-grid' });
    for (const id of AFFINITY_IDS) {
      const a = AFFINITIES[id];
      const wins = app.meta.winsByAffinity[id] ?? 0;
      const card = h(
        'button',
        { class: `affinity-card${d.affinity === id ? ' selected' : ''}`, onclick: () => { d.affinity = id; if (d.second === id) d.second = null; sfx.click(); rerender(); } },
        h('span', { class: 'aff-icon' }, a.icon),
        h('span', { class: 'aff-name' }, a.name),
        h('span', { class: 'aff-desc' }, a.desc),
        h('span', { class: 'aff-desc aff-passive' }, `Innata: ${AFFINITY_PASSIVES[id].desc}`),
        wins ? h('span', { class: 'aff-wins' }, `${wins} victoria${wins > 1 ? 's' : ''}`) : null,
      );
      card.style.setProperty('--aff', a.color);
      grid.append(card);
    }
    const extra: HTMLElement[] = [];
    if (lg.secondAffinity) {
      const g2 = h('div', { class: 'chip-row' });
      for (const id of AFFINITY_IDS.filter((x) => x !== d.affinity)) {
        g2.append(h('button', { class: `chip${d.second === id ? ' selected' : ''}`, onclick: () => { d.second = id; rerender(); } }, `${AFFINITIES[id].icon} ${AFFINITIES[id].name}`));
      }
      extra.push(panel('Legado: segunda afinidad', g2));
    }
    if (lg.relicChoice) {
      const rl = h('div', { class: 'list' });
      for (const id of d.relicOptions) {
        rl.append(btn(RELICS[id].name, () => { d.relic = id; rerender(); }, { variant: d.relic === id ? 'primary' : 'ghost', hint: RELICS[id].desc }));
      }
      extra.push(panel('Legado: reliquia inicial', rl));
    }
    return h(
      'main',
      { class: 'screen' },
      systemWindow({ title: 'AFINIDAD', lines: ['Elige tu afinidad mágica.', 'Podrás despertar otras durante la run.'], typeSpeed: 0 }),
      grid,
      ...extra,
      h('div', { class: 'row' },
        btn('Atrás', () => { d.step = 'identity'; rerender(); }, { variant: 'ghost' }),
        btn('Empezar el test', () => { d.step = 'test'; sfx.system(); rerender(); }, { disabled: !d.affinity || (lg.relicChoice && !d.relic) || (lg.secondAffinity && !d.second), hint: (lg.relicChoice && !d.relic) || (lg.secondAffinity && !d.second) ? 'Elige tu legado' : undefined }),
      ),
    );
  }

  if (d.step === 'test') {
    const i = d.answers.length;
    const q = d.questions[i];
    const prog = h('div', { class: 'test-progress' }, `Pregunta ${i + 1} de ${d.questions.length}`);
    return h(
      'main',
      { class: 'screen' },
      prog,
      systemWindow({
        title: 'TEST DE DESPERTAR',
        lines: [q.text],
        typeSpeed: app.meta.settings.textSpeed,
        actions: q.answers.map((a) => ({
          label: a.text,
          variant: 'ghost' as const,
          onSelect: () => {
            sfx.select();
            haptic('light');
            d.answers.push(a);
            if (d.answers.length >= d.questions.length) {
              d.game = Game.create(app.meta, {
                name: d.name,
                portrait: d.portrait,
                affinity: d.affinity!,
                answers: d.answers,
                secondAffinity: d.second ?? undefined,
                relic: d.relic ?? undefined,
              });
              d.step = 'result';
              sfx.epic();
              haptic('heavy');
            }
            rerender();
          },
        })),
      }),
    );
  }

  // Resultado
  const g = d.game!;
  const p = g.p;
  const statRows = h('div', { class: 'stat-grid' });
  for (const k of STAT_KEYS) {
    statRows.append(h('div', { class: 'stat-cell' }, h('span', { class: 'stat-key' }, STAT_NAMES[k]), h('span', { class: 'stat-val' }, String(p.stats[k]))));
  }
  const awakened = !!p.awakening;
  return h(
    'main',
    { class: 'screen' },
    systemWindow({
      title: awakened ? 'ERROR DEL SISTEMA' : 'RESULTADO',
      lines: [
        `Cazador registrado: ${p.name}.`,
        `Rango asignado: ${p.rank}.`,
        awakened ? '⚠ Afinidad anómala detectada. El sistema no puede clasificarte.' : 'Clase: ninguna (se decidirá al nivel 10).',
      ],
      typeSpeed: app.meta.settings.textSpeed,
    }),
    h('div', { class: `rank-reveal rank-${p.rank}` }, p.rank),
    panel('Atributos iniciales', statRows),
    btn('Comenzar', () => {
      draft = null;
      sfx.system();
      app.newGame(g);
    }),
  );
}
