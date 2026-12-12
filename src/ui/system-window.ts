// Ventana del "sistema": panel con cabecera, texto con efecto de escritura y botones.

import { h, sleep } from './dom';

export interface SystemAction {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  hint?: string;
  variant?: 'primary' | 'ghost' | 'danger';
}

export interface SystemWindowOptions {
  title?: string;
  lines: string[];
  actions?: SystemAction[];
  /** ms por carácter; 0 = sin animación. */
  typeSpeed?: number;
}

export function systemWindow(opts: SystemWindowOptions): HTMLElement {
  const body = h('div', { class: 'sys-body' });
  const actions = h('div', { class: 'sys-actions' });

  const win = h(
    'section',
    { class: 'sys-window', role: 'dialog' },
    h(
      'header',
      { class: 'sys-header' },
      h('span', { class: 'sys-icon', 'aria-hidden': 'true' }, '!'),
      h('span', { class: 'sys-title' }, opts.title ?? 'SISTEMA'),
    ),
    body,
    actions,
  );

  const renderActions = () => {
    for (const a of opts.actions ?? []) {
      const btn = h(
        'button',
        {
          class: `sys-btn ${a.variant ?? 'primary'}`,
          disabled: a.disabled,
          onclick: () => a.onSelect(),
        },
        h('span', { class: 'sys-btn-label' }, a.label),
        a.hint ? h('span', { class: 'sys-btn-hint' }, a.hint) : null,
      );
      actions.append(btn);
    }
    actions.classList.add('visible');
  };

  const speed = opts.typeSpeed ?? 22;
  if (speed <= 0) {
    for (const line of opts.lines) body.append(h('p', {}, line));
    renderActions();
  } else {
    // Tocar la ventana salta la animación.
    let skip = false;
    win.addEventListener('pointerdown', () => (skip = true), { once: true });
    void (async () => {
      for (const line of opts.lines) {
        const p = h('p', { class: 'typing' });
        body.append(p);
        for (const ch of line) {
          if (skip) break;
          p.textContent += ch;
          await sleep(speed);
        }
        p.textContent = line;
        p.classList.remove('typing');
        if (!skip) await sleep(180);
      }
      renderActions();
    })();
  }

  return win;
}

/** Aviso breve tipo notificación del sistema. */
export function toast(text: string, ms = 2200): void {
  const t = h('div', { class: 'sys-toast', role: 'status' }, text);
  document.body.append(t);
  requestAnimationFrame(() => t.classList.add('visible'));
  setTimeout(() => {
    t.classList.remove('visible');
    setTimeout(() => t.remove(), 400);
  }, ms);
}
