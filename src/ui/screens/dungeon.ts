import { h } from '../dom';
import { hud, btn } from '../components';
import { bottomNav, serviceBtn } from './hub';
import { isTowerMilestone, PORTAL_INFO, type Game } from '../../core/game';

function nextMilestone(floor: number): number {
  let f = floor + 1;
  while (!isTowerMilestone(f)) f++;
  return f;
}
import { AFFINITIES } from '../../data/affinities';
import type { RoomType } from '../../core/types';
import type { App } from '../app';
import { sfx } from '../audio';
import { haptic } from '../haptics';
import { CONSUMABLES } from '../../data/items';
import { THEME_BY_ID } from '../../data/themes';

export const ROOM_INFO: Record<RoomType, { icon: string; name: string; desc: string }> = {
  combate: { icon: '⚔️', name: 'Combate', desc: 'Monstruos al acecho.' },
  elite: { icon: '💀', name: 'Élite', desc: 'Un enemigo poderoso. Más botín.' },
  cofre: { icon: '🎁', name: 'Cofre', desc: 'Un tesoro… o un mímico.' },
  evento: { icon: '❓', name: 'Evento', desc: 'Algo inesperado.' },
  trampa: { icon: '⚠️', name: 'Pasillo sospechoso', desc: 'La percepción te ayudará.' },
  descanso: { icon: '🔥', name: 'Zona segura', desc: 'Recupera vida y maná.' },
  secreta: { icon: '🗝️', name: 'Sala secreta', desc: 'Necesita llave o mucha percepción.' },
  jefe: { icon: '👹', name: 'Jefe', desc: 'El guardián del portal.' },
};

function roomCard(app: App, type: RoomType, enabled: boolean, onPick: () => void): HTMLElement {
  const info = ROOM_INFO[type];
  return h(
    'button',
    { class: `room-card room-${type}`, disabled: !enabled, onclick: () => { sfx.select(); haptic('light'); onPick(); } },
    h('span', { class: 'room-icon' }, info.icon),
    h('span', { class: 'option-main' }, h('span', { class: 'option-label' }, info.name), h('span', { class: 'option-desc' }, enabled ? info.desc : 'Necesitas una llave o más percepción.')),
  );
  void app;
}

export function dungeonScreen(app: App, g: Game): HTMLElement {
  const dg = g.run.dungeon!;
  const info = PORTAL_INFO[dg.kind];
  const progress = h('div', { class: 'room-progress' });
  for (let i = 0; i < dg.totalRooms; i++) progress.append(h('span', { class: i < dg.room ? 'done' : i === dg.room ? 'current' : '' }));
  const returnStones = g.countItem('piedra_retorno');
  return h(
    'main',
    { class: `screen screen-top dungeon-screen kind-${dg.kind}` },
    hud(g),
    h(
      'div',
      { class: 'dungeon-head' },
      h('div', { class: 'dungeon-title' }, `${dg.theme ? `${THEME_BY_ID[dg.theme].icon} ${THEME_BY_ID[dg.theme].name} · ` : ''}${info.name} · rango ${dg.rank}${dg.element ? ` · ${AFFINITIES[dg.element].icon}` : ''}${dg.hidden ? ' · OCULTA' : ''}`),
      h('div', { class: 'dungeon-sub' }, `Sala ${dg.room + 1} de ${dg.totalRooms}${dg.closesAt ? ` · se cierra en la sala ${dg.closesAt}` : ''}`),
      progress,
    ),
    dg.ahead?.length ? h('div', { class: 'map-ahead' },
      ...dg.ahead.map((set, i) => set.length ? h('div', { class: 'row-rooms' }, h('small', {}, i === 0 ? 'Después:' : 'Más allá:'), ...set.map((t) => h('span', { title: ROOM_INFO[t].name }, ROOM_INFO[t].icon))) : null)) : null,
    h('h2', { class: 'section-title' }, '¿POR DÓNDE SIGUES?'),
    h('div', { class: 'option-list' }, ...dg.choices.map((t) => roomCard(app, t, t !== 'secreta' || g.canEnterSecret(), () => app.act((gg) => gg.enterRoom(t))))),
    h(
      'div',
      { class: 'row' },
      g.canRetreat() ? btn('Retirarse', () => { if (confirm('¿Salir del portal? Conservas el botín, pero no derrotas al jefe.')) app.act((gg) => gg.exitDungeon(false, 'Te retiras del portal.')); }, { variant: 'ghost' }) : h('p', { class: 'note' }, dg.kind === 'rojo' ? '🔴 No hay salida hasta derrotar al jefe.' : '☠ No hay vuelta atrás.'),
      returnStones && g.canRetreat() ? btn(`${CONSUMABLES.piedra_retorno.icon} Piedra (${returnStones})`, () => app.act((gg) => { gg.useFieldItem('piedra_retorno'); }), { variant: 'ghost' }) : null,
    ),
    h('div', { class: 'spacer' }),
    bottomNav(app, h('button', { onclick: () => app.go('title') }, h('span', {}, '☰'), h('small', {}, 'Menú'))),
  );
}

export function towerScreen(app: App, g: Game): HTMLElement {
  const t = g.run.tower!;
  return h(
    'main',
    { class: 'screen screen-top tower-screen' },
    hud(g),
    h(
      'div',
      { class: 'dungeon-head' },
      h('div', { class: 'dungeon-title' }, `🗼 LA TORRE · piso ${t.floor}`),
      h('div', { class: 'dungeon-sub' }, `Récord: ${app.meta.towerRecord} · siguiente guardián en el piso ${nextMilestone(t.floor)}`),
      g.towerCondition() ? h('div', { class: 'dungeon-sub' }, `${g.towerCondition()!.name} hasta el piso ${t.floor - ((Math.max(1, t.floor) - 1) % 10) + 9}: ${g.towerCondition()!.desc}`) : null,
    ),
    t.rest
      ? h('div', { class: 'quest-box done' }, h('div', { class: 'quest-title' }, '⛩ SANTUARIO'), h('div', { class: 'quest-text' }, 'Puedes retirarte aquí y conservar tu legado.'))
      : null,
    t.rest
      ? h('div', { class: 'services' },
        serviceBtn(app, '🧪', 'Tienda', 'shop', g.run.usedToday.includes('shop')),
        serviceBtn(app, '⚒️', 'Herrero', 'smith', g.run.usedToday.includes('smith')),
        g.run.merchantHere ? serviceBtn(app, '🎭', 'Mercader', 'merchant', g.run.usedToday.includes('merchant')) : null)
      : null,
    h('h2', { class: 'section-title' }, `PISO ${t.floor + 1}`),
    h('div', { class: 'option-list' }, ...t.choices.map((c) => roomCard(app, c, true, () => app.act((gg) => gg.enterTowerFloor(c))))),
    t.rest ? btn('Retirarse con el legado', () => app.act((gg) => gg.leaveTower('retreat')), { variant: 'ghost', hint: `Legado: piso ${t.floor}` }) : null,
    h('div', { class: 'spacer' }),
    bottomNav(app),
  );
}
