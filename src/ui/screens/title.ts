import { toast } from '../system-window';
import { h } from '../dom';
import { systemWindow } from '../system-window';
import { applyUpdate, hasUpdate, reloadIfPending, isIos, isStandalone } from '../../pwa';
import type { App } from '../app';
import { sfx } from '../audio';

export function titleScreen(app: App): HTMLElement {
  reloadIfPending();
  const hasRun = !!app.g && app.g.run.phase !== 'ended';
  const m = app.meta;
  const win = systemWindow({
    title: 'SISTEMA',
    lines: hasRun
      ? ['Bienvenido de nuevo, Cazador.', `${app.g!.p.name} te espera en el día ${app.g!.run.day}.`]
      : ['Has cumplido las condiciones para despertar.', '¿Aceptas convertirte en Cazador?'],
    typeSpeed: app.meta.settings.textSpeed,
    actions: [
      ...(hasUpdate() ? [{ label: '⬆ Actualizar el juego', hint: 'Versión nueva lista', onSelect: () => applyUpdate() }] : []),
      ...(hasRun ? [{ label: 'Continuar', hint: `Día ${app.g!.run.day}`, onSelect: () => { sfx.select(); app.go('game'); } }] : []),
      ...(hasRun ? [{ label: '💾 Guardar ahora', hint: app.lastSaved() ? `Último: ${app.lastSaved()}` : 'También se guarda solo', variant: 'ghost' as const, onSelect: () => { if (app.saveNow()) toast(`Partida guardada · ${app.lastSaved()}`); app.render(); } }] : []),
      {
        label: 'Nueva partida',
        hint: hasRun ? 'Se perderá la actual' : 'Despertar',
        variant: hasRun ? 'ghost' : 'primary',
        onSelect: () => {
          if (hasRun && !confirm(app.g!.run.phase === 'tower' ? 'Saldrás de la Torre con el legado del piso alcanzado. ¿Seguro?' : 'Abandonar cuenta como derrota: se pierde la racha y se registra en el historial. ¿Seguro?')) return;
          if (hasRun) app.abandonRun();
          app.go('creation');
        },
      },
      { label: '📖 Historia', hint: app.tale && !app.tale.run.story!.done ? 'Continuar' : 'Juega como Adri', variant: 'ghost', onSelect: () => app.go('story') },
      { label: 'Códice', hint: `${m.codex.synergies.length} sinergias`, variant: 'ghost', onSelect: () => app.go('codex') },
      { label: 'Historial', hint: `${m.wins}/${m.runsFinished} victorias`, variant: 'ghost', onSelect: () => app.go('history') },
      { label: 'Ajustes', variant: 'ghost', onSelect: () => app.go('settings') },
    ],
  });

  return h(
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
    m.winStreak > 1 ? h('p', { class: 'note center' }, `🔥 Racha de ${m.winStreak} victorias`) : null,
    isIos() && !isStandalone()
      ? h('aside', { class: 'install-hint' }, 'Para instalar: toca ', h('strong', {}, 'Compartir'), ' y luego ', h('strong', {}, 'Añadir a pantalla de inicio'), '.')
      : null,
    h('footer', { class: 'version' }, `v${__APP_VERSION__}`),
  );
}
