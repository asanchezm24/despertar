import { h } from '../dom';
import { hud, btn } from '../components';
import type { Game } from '../../core/game';
import type { App } from '../app';
import { sfx } from '../audio';
import { haptic } from '../haptics';
import type { DayOption } from '../../core/types';

const ACTION_ICON: Record<string, string> = {
  home: '🏠', train: '🏋️', portal: '🌀', guild: '🏛️', exam: '⚖️', event: '❗', final: '☠️',
};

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
  const merchantHere = (r.day * 7 + r.seed) % 3 === 0 || r.flags.merchantDay === r.day;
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
    h('h2', { class: 'section-title' }, final ? '☠ EL GRAN PORTAL' : `OPCIONES DEL DÍA ${r.day}`),
    h('div', { class: 'option-list' }, ...r.dayOptions.map((o) => optionCard(app, o))),
    r.dayOptions.length === 0
      ? btn('Terminar el día', () => app.act((gg) => gg.advanceDays(1)), { variant: 'ghost', hint: 'No quedan opciones' })
      : null,
    h('h2', { class: 'section-title' }, 'CIUDAD · 0 días'),
    services,
    h('div', { class: 'spacer' }),
    bottomNav(app),
  );
}

function serviceBtn(app: App, icon: string, label: string, overlay: 'shop' | 'smith' | 'merchant', used: boolean): HTMLElement {
  return h(
    'button',
    { class: 'service-btn', onclick: () => app.open(overlay) },
    h('span', { class: 'service-icon' }, icon),
    h('span', {}, label),
    used ? h('small', {}, 'visitado') : null,
  );
}
