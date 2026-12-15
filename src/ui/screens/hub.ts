import { h } from '../dom';
import { hud, btn } from '../components';
import type { Game } from '../../core/game';
import type { App } from '../app';
import { sfx } from '../audio';
import { haptic } from '../haptics';
import type { DayOption } from '../../core/types';
import { weeklyRule } from '../../data/weekly';
import { TRAITS } from '../../data/stress';
import { DEST_BY_ID } from '../../data/travel';

const ACTION_ICON: Record<string, string> = {
  home: '🏠', train: '🏋️', portal: '🌀', guild: '🏛️', exam: '⚖️', event: '❗', final: '☠️', travel: '✈️', return: '🛬',
};

/** Estado de la run que hay que tener a la vista: viaje, encargos, cacería, fatiga. */
function statusStrip(g: Game): HTMLElement | null {
  const r = g.run;
  const chips: HTMLElement[] = [];
  if (r.travel) chips.push(h('div', { class: 'chip' }, `✈️ De viaje: ${DEST_BY_ID[r.travel.dest]?.name ?? r.travel.dest} · quedan ${r.travel.daysLeft} días`));
  for (const c of r.contracts ?? []) chips.push(h('div', { class: `chip${c.deadline - r.day <= 1 ? ' bad' : ''}` }, `📜 ${c.text} · ${c.progress}/${c.goal} · hasta el día ${c.deadline}`));
  if (r.hunt && r.hunt.stage < 3 && (r.hunt.stage > 0 || r.hunt.wins > 0)) chips.push(h('div', { class: 'chip bad' }, `🎯 Te caza el ejército de ${r.hunt.lord}${r.hunt.stage === 2 ? ' · su elegido viene a por ti' : r.hunt.stage === 1 ? ' · ahora envían a sus súbditos' : ''}`));
  if ((r.fatigue ?? 0) >= 5) chips.push(h('div', { class: 'chip bad' }, `😮‍💨 Fatiga: ${r.fatigue} días sin descansar`));
  if ((r.threat ?? 0) > 0) chips.push(h('div', { class: 'chip' }, `🔥 Pacto ${r.threat}`));
  if (r.weekly) chips.push(h('div', { class: 'chip' }, `🗓 ${weeklyRule(r.weekly.week).name}`));
  if ((r.stress ?? 0) >= 40) chips.push(h('div', { class: `chip${(r.stress ?? 0) >= 70 ? ' danger' : ''}` }, `😰 Estrés ${r.stress}`));
  for (const t of g.p.traits ?? []) chips.push(h('div', { class: 'chip' }, `${TRAITS[t]?.good ? '🌟' : '💢'} ${TRAITS[t]?.name ?? t}`));
  if (r.daily) chips.push(h('div', { class: 'chip' }, `📅 Desafío diario ${r.daily}`));
  return chips.length ? h('div', { class: 'status-strip' }, ...chips) : null;
}

function costBadge(cost: number): HTMLElement {
  const text = cost === 0 ? '0 días' : cost === 1 ? '1 día' : `${cost} días`;
  return h('span', { class: `cost-badge cost-${Math.min(cost, 2)}` }, `⏳ ${text}`);
}

function optionCard(app: App, o: DayOption): HTMLElement {
  const kind = o.action === 'portal' ? `portal portal-${o.payload?.kind}` : o.action;
  return h(
    'button',
    {
      class: `option-card ${kind}`,
      onclick: () => {
        sfx.select();
        haptic('light');
        app.act((g) => g.chooseDayOption(o.id));
      },
    },
    h('span', { class: 'option-icon' }, ACTION_ICON[o.action] ?? '•'),
    h('span', { class: 'option-main' }, h('span', { class: 'option-label' }, o.label), h('span', { class: 'option-desc' }, o.desc.replace(/\s*\d+ días?\.?$/, '') || '…')),
    costBadge(o.cost),
  );
}

export function bottomNav(app: App, extra?: HTMLElement): HTMLElement {
  return h(
    'nav',
    { class: 'bottom-nav' },
    h('button', { onclick: () => app.open('sheet') }, h('span', {}, '👤'), h('small', {}, 'Estado')),
    h('button', { onclick: () => app.open('inventory') }, h('span', {}, '🎒'), h('small', {}, 'Inventario')),
    h('button', { onclick: () => app.open('codex') }, h('span', {}, '📖'), h('small', {}, 'Códice')),
    extra ?? h('button', { onclick: () => app.go('title') }, h('span', {}, '☰'), h('small', {}, 'Menú')),
  );
}

export function hubScreen(app: App, g: Game): HTMLElement {
  const r = g.run;
  const q = r.quest;
  const questBox = q
    ? h(
      'div',
      { class: `quest-box${q.done ? ' done' : ''}` },
      h('div', { class: 'quest-title' }, q.done ? '✔ MISIÓN DIARIA COMPLETADA' : '! MISIÓN DIARIA'),
      h('div', { class: 'quest-text' }, q.text),
      !q.done ? h('div', { class: 'quest-meta' }, `Progreso ${Math.min(q.progress, q.goal)}/${q.goal} · hasta el día ${q.deadline}`) : null,
    )
    : null;

  const used = new Set(r.usedToday);
  const merchantHere = !!r.merchantHere;
  const services = h(
    'div',
    { class: 'services' },
    serviceBtn(app, '🧪', 'Tienda', 'shop', used.has('shop')),
    serviceBtn(app, '⚒️', 'Herrero', 'smith', used.has('smith')),
    merchantHere ? serviceBtn(app, '🎭', 'Mercader', 'merchant', used.has('merchant')) : null,
  );

  const final = r.day >= r.maxDays;
  return h(
    'main',
    { class: 'screen screen-top' },
    hud(g),
    questBox,
    statusStrip(g),
    h('h2', { class: 'section-title' }, final ? '☠ EL GRAN PORTAL' : `OPCIONES DEL DÍA ${r.day}`),
    (g.refreshImpetus(), h('div', { class: 'option-list' }, ...r.dayOptions.map((o) => optionCard(app, o)))),
    r.dayOptions.length === 0
      ? btn('Terminar el día', () => app.act((gg) => gg.advanceDays(1)), { variant: 'ghost', hint: 'No quedan opciones' })
      : null,
    h('h2', { class: 'section-title' }, 'CIUDAD · 0 días'),
    services,
    h('div', { class: 'spacer' }),
    bottomNav(app),
  );
}

export function serviceBtn(app: App, icon: string, label: string, overlay: 'shop' | 'smith' | 'merchant', used: boolean): HTMLElement {
  return h(
    'button',
    { class: 'service-btn', onclick: () => app.open(overlay) },
    h('span', { class: 'service-icon' }, icon),
    h('span', {}, label),
    used ? h('small', {}, 'visitado') : null,
  );
}
