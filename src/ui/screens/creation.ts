// Creación de personaje: nombre y retrato → afinidad (+ legado) → test → resultado.

import { h } from '../dom';
import { AFFINITY_PASSIVES } from '../../data/progression';
import { systemWindow } from '../system-window';
import { PORTRAIT_COUNT, playerPortrait, btn, panel } from '../components';
import { AFFINITIES, AFFINITY_IDS } from '../../data/affinities';
import { IDENTITY } from '../../data/elements';
import { TEST_QUESTIONS, TEST_LENGTH, type TestAnswer, type TestQuestion } from '../../data/test-questions';
import { Game, RELICS } from '../../core/game';
import { PACT, pactHeat, pactLevel } from '../../data/pact';
import { weekId, weeklyRule } from '../../data/weekly';
import { ACH_BY_ID } from '../../data/achievements';
import { EYE_COLORS, HAIR_COLORS, HUNTER_HAIRS, HUNTER_OUTFITS, OUTFIT_COLORS, PANTS_COLORS, SKIN_TONES, type HunterLook } from '../../data/pixel';
import { hunterSprite } from '../pixel-art';
import { legacy, playedRuns } from '../../core/meta';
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
  threat: number;
  pact: string[];
  look: HunterLook;
  insignia: string | null;
  daily: boolean;
  weekly: boolean;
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
    threat: 0,
    pact: [],
    look: {
      skin: rng.pick(SKIN_TONES), hair: rng.pick(Object.keys(HUNTER_HAIRS)), hairColor: rng.pick(HAIR_COLORS), eyes: rng.pick(EYE_COLORS),
      outfit: rng.pick(Object.keys(HUNTER_OUTFITS)), outfitColor: rng.pick(OUTFIT_COLORS), pants: rng.pick(PANTS_COLORS),
    },
    insignia: null,
    daily: false,
    weekly: false,
  };
}

/** Fecha de hoy (AAAA-MM-DD) para el desafío diario. */
function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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
    return h(
      'main',
      { class: 'screen' },
      systemWindow({ title: 'REGISTRO', lines: ['Registro de nuevo cazador.'], typeSpeed: 0 }),
      ...identityPanels(d, rerender),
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
    if (app.meta.threatMax > 0) {
      const heat = pactHeat(d.pact);
      const rows = PACT.map((pd) => {
        const lv = pactLevel(d.pact, pd.id);
        const set = (n: number) => { d.pact = d.pact.filter((x) => x.split(':')[0] !== pd.id); if (n > 0) d.pact.push(`${pd.id}:${n}`); rerender(); };
        const canUp = lv < pd.ranks.length && heat + pd.heat <= app.meta.threatMax;
        return h('div', { class: 'pact-row' },
          h('div', {}, h('strong', {}, `${pd.name} ${'●'.repeat(lv)}${'○'.repeat(pd.ranks.length - lv)}`), h('div', { class: 'note' }, lv ? pd.ranks[lv - 1] : pd.ranks[0]), h('div', { class: 'note' }, `🔥 ${pd.heat} por rango`)),
          h('div', { class: 'chip-row' },
            h('button', { class: 'mini-btn', disabled: !lv, onclick: () => set(lv - 1) }, '−'),
            h('button', { class: 'mini-btn', disabled: !canUp, onclick: () => set(lv + 1) }, '+')));
      });
      extra.push(panel(`Pacto de castigo · 🔥 ${heat}/${app.meta.threatMax}`, h('p', { class: 'note' }, 'Elige qué castigos aceptas. Más calor, más recompensa (oro y puntuación). Gana con el calor máximo para poder firmar pactos más duros.'), ...rows));
    }
    const ach = (app.meta.achievements ?? []).filter((id) => ACH_BY_ID[id]);
    if (ach.length) {
      const row = h('div', { class: 'list' });
      for (const id of ach) row.append(btn(ACH_BY_ID[id].insignia, () => { d.insignia = d.insignia === id ? null : id; rerender(); }, { variant: d.insignia === id ? 'primary' : 'ghost', hint: ACH_BY_ID[id].insigniaDesc }));
      extra.push(panel('🏅 Insignia (una por run)', row));
    }
    // Los desafíos aparecen cuando ya has jugado una run entera.
    if (playedRuns(app.meta) > 0) {
      const wk = weekId();
      const wr = weeklyRule(wk);
      const wbest = app.meta.weekly && app.meta.weekly.week === wk ? ` · tu mejor: ${app.meta.weekly.result === 'win' ? 'victoria' : `día ${app.meta.weekly.day}`}` : '';
      extra.push(panel('Desafío semanal', h('div', { class: 'chip-row' },
        h('button', { class: `chip${d.weekly ? ' selected' : ''}`, onclick: () => { d.weekly = !d.weekly; if (d.weekly) d.daily = false; rerender(); } }, d.weekly ? `🗓 Activado (${wk})` : `🗓 ${wr.name}`)),
        h('p', { class: 'note' }, `${wr.desc} Misma semilla para todos esta semana${wbest}.`)));
      const best = app.meta.daily && app.meta.daily.date === today() ? ` · tu mejor hoy: ${app.meta.daily.result === 'win' ? 'victoria' : `día ${app.meta.daily.day}`}` : '';
      extra.push(panel('Desafío diario', h('div', { class: 'chip-row' },
        h('button', { class: `chip${d.daily ? ' selected' : ''}`, onclick: () => { d.daily = !d.daily; if (d.daily) d.weekly = false; rerender(); } }, d.daily ? `📅 Activado (${today()})` : '📅 Jugar el desafío de hoy')),
        h('p', { class: 'note' }, `Misma semilla para todos hoy: mismos portales y eventos${best}.`)));
    }
    return h(
      'main',
      { class: 'screen' },
      systemWindow({ title: 'AFINIDAD', lines: ['Elige tu afinidad mágica.', 'Podrás despertar otras durante la run.', ...(d.affinity ? [`${AFFINITIES[d.affinity].name}: fuerte en ${IDENTITY[d.affinity].strong}; débil en ${IDENTITY[d.affinity].weak}.`] : [])], typeSpeed: 0 }),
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
                pact: d.pact,
                look: d.look,
                insignia: d.insignia ?? undefined,
                daily: d.daily ? today() : undefined,
                weekly: d.weekly ? weekId() : undefined,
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

/** Paneles de nombre, retrato y aspecto (creación de la run y protagonista de la historia). */
export function identityPanels(d: { name: string; portrait: number; look: HunterLook }, rerender: () => void, first: number[] = []): HTMLElement[] {
  const input = h('input', { class: 'text-input', type: 'text', maxlength: 18, placeholder: 'Tu nombre de cazador', value: d.name, autocomplete: 'off', 'aria-label': 'Nombre' }) as HTMLInputElement;
  input.addEventListener('input', () => (d.name = input.value));
  const cells = [...first, ...Array.from({ length: PORTRAIT_COUNT }, (_, i) => i)].map((i) => h('button', {
    class: `portrait-cell${i === d.portrait ? ' selected' : ''}`, type: 'button', 'aria-label': `Retrato ${i + 1}`, 'aria-pressed': i === d.portrait ? 'true' : 'false',
    onclick: () => { d.portrait = i; sfx.click(); rerender(); },
  }, playerPortrait(i, 56)));
  return [
    panel('Nombre', input),
    panel('Retrato', h('div', { class: 'portrait-grid' }, ...cells)),
    panel('Aspecto del cazador', lookEditor(d.look, rerender)),
  ];
}

/** Editor del sprite: peinado, ropa y colores, con vista previa animada. */
function lookEditor(look: HunterLook, rerender: () => void): HTMLElement {
  const set = <K extends keyof HunterLook>(k: K, v: HunterLook[K]) => { look[k] = v; sfx.click(); rerender(); };
  const swatches = (k: 'skin' | 'hairColor' | 'eyes' | 'outfitColor' | 'pants', colors: string[]) =>
    h('div', { class: 'swatches' }, ...colors.map((c) => h('button', { class: `swatch${look[k] === c ? ' selected' : ''}`, style: `background:${c}`, title: c, onclick: () => set(k, c) })));
  const chips = (k: 'hair' | 'outfit', opts: Record<string, { name: string }>) =>
    h('div', { class: 'chip-row' }, ...Object.entries(opts).map(([id, o]) => h('button', { class: `chip${look[k] === id ? ' selected' : ''}`, onclick: () => set(k, id) }, o.name)));
  const row = (label: string, el: HTMLElement) => h('div', {}, h('div', { class: 'row-label' }, label), el);
  return h('div', { class: 'look-editor' },
    h('div', { class: 'look-preview' }, hunterSprite(look, 4, 'idle')),
    h('div', { class: 'look-opts' },
      row('Peinado', chips('hair', HUNTER_HAIRS)),
      row('Color de pelo', swatches('hairColor', HAIR_COLORS)),
      row('Piel', swatches('skin', SKIN_TONES)),
      row('Ojos', swatches('eyes', EYE_COLORS)),
      row('Ropa', chips('outfit', HUNTER_OUTFITS)),
      look.outfit !== 'traje' ? row('Color de la ropa', swatches('outfitColor', OUTFIT_COLORS)) : null,
      row('Pantalón', swatches('pants', PANTS_COLORS)),
    ));
}
