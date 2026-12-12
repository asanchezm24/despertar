import { h, mount } from './dom';
import { systemWindow, toast } from './system-window';
import { has } from '../core/save';
import { isIos, isStandalone } from '../pwa';

export function titleScreen(root: HTMLElement): void {
  const canContinue = has('run');

  const win = systemWindow({
    title: 'SISTEMA',
    lines: [
      'Has cumplido las condiciones para despertar.',
      '¿Aceptas convertirte en Cazador?',
    ],
    actions: [
      {
        label: 'Nueva partida',
        hint: 'Despertar',
        onSelect: () => comingSoon(root),
      },
      {
        label: 'Continuar',
        disabled: !canContinue,
        hint: canContinue ? undefined : 'Sin partida guardada',
        variant: 'ghost',
        onSelect: () => toast('Cargando partida…'),
      },
      {
        label: 'Códice',
        disabled: true,
        hint: 'Bloqueado',
        variant: 'ghost',
        onSelect: () => {},
      },
    ],
  });

  const screen = h(
    'main',
    { class: 'screen title-screen' },
    h(
      'div',
      { class: 'logo' },
      h('div', { class: 'logo-portal', 'aria-hidden': 'true' }),
      h('h1', { class: 'logo-text' }, 'DESPERTAR'),
      h('p', { class: 'logo-sub' }, 'Sistema de Cazadores'),
    ),
    win,
    isIos() && !isStandalone() ? installHint() : null,
    h('footer', { class: 'version' }, `v${__APP_VERSION__}`),
  );

  mount(root, screen);
}

function installHint(): HTMLElement {
  return h(
    'aside',
    { class: 'install-hint' },
    'Para instalar: toca ',
    h('strong', {}, 'Compartir'),
    ' y luego ',
    h('strong', {}, 'Añadir a pantalla de inicio'),
    '.',
  );
}

function comingSoon(root: HTMLElement): void {
  const screen = h(
    'main',
    { class: 'screen' },
    systemWindow({
      title: 'AVISO',
      lines: [
        'La creación de personaje se está forjando.',
        'Disponible en la Fase 1.',
      ],
      actions: [{ label: 'Volver', variant: 'ghost', onSelect: () => titleScreen(root) }],
    }),
  );
  mount(root, screen);
}
