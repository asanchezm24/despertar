// Escenario de combate lateral: tu grupo a la izquierda, los enemigos a la derecha.
// Cada figura se acerca a su objetivo para golpear (como en los RPG de GBA).
import { h } from './dom';
import type { Game } from '../core/game';
import type { CombatState, Combatant } from '../core/types';
import { battleBackground } from '../art/backgrounds';
import { SIDE_SCALE, enemySideSprite, heroParts, heroSprite, lookFor } from '../art/sprites';
import { SHADOW_SPRITES, gridSvg } from '../data/pixel';
import { enemySpriteFor } from '../data/pixel-enemies';
import { THEME_BY_ID } from '../data/themes';

export interface StageFx {
  fx: Map<string, string>;
  fxColor: Map<string, string>;
  floatNum: (uid: string, hp: number) => HTMLElement | null;
}

const PX = 1.55; // escala de los sprites (píxeles de pantalla por píxel)

interface Slot { x: number; y: number }

/** Posiciones en % del escenario (x = centro, y = pies). */
function allySlots(n: number): Slot[] {
  const base: Slot[] = [{ x: 30, y: 88 }, { x: 15, y: 80 }, { x: 37, y: 74 }, { x: 9, y: 93 }, { x: 22, y: 70 }, { x: 44, y: 95 }];
  for (let i = base.length; i < n; i++) base.push({ x: 6 + ((i * 13) % 40), y: i % 2 ? 72 : 90 });
  return base.slice(0, n);
}
function enemySlots(n: number): Slot[] {
  const layouts: Record<number, Slot[]> = {
    1: [{ x: 74, y: 80 }],
    2: [{ x: 66, y: 84 }, { x: 86, y: 74 }],
    3: [{ x: 63, y: 86 }, { x: 80, y: 72 }, { x: 89, y: 92 }],
    4: [{ x: 60, y: 88 }, { x: 74, y: 72 }, { x: 88, y: 84 }, { x: 92, y: 66 }],
    5: [{ x: 58, y: 90 }, { x: 70, y: 72 }, { x: 80, y: 92 }, { x: 88, y: 70 }, { x: 93, y: 88 }],
  };
  // Reserva para cualquier cantidad: dos filas escalonadas.
  return layouts[n] ?? Array.from({ length: n }, (_, i) => ({ x: 56 + ((i * 37) % 40), y: i % 2 ? 70 : 90 }));
}

function svgBox(svg: string, w: number, hh: number, scale: number, cls: string): HTMLElement {
  const el = h('div', { class: cls, style: `width:${Math.round(w * scale)}px;height:${Math.round(hh * scale)}px` });
  el.innerHTML = svg;
  return el;
}

function poses(idle: { svg: string; w: number; h: number }, atk: { svg: string; w: number; h: number } | null, scale: number): HTMLElement {
  return h('div', { class: 'poses' }, svgBox(idle.svg, idle.w, idle.h, scale, 'pose pose-idle'), atk ? svgBox(atk.svg, atk.w, atk.h, scale, 'pose pose-atk') : null);
}

function allySprite(g: Game, c: Combatant): HTMLElement {
  if (c.role === 'player' || c.role === 'companion') {
    const parts = c.role === 'player' ? heroParts(g.p.look, g.p.equipment.arma?.baseId) : heroParts(lookFor(c.name));
    return poses(heroSprite(parts, 'idle'), heroSprite(parts, 'attack'), PX);
  }
  const s = SHADOW_SPRITES[c.refId];
  if (s) {
    const w = Math.max(...s.grid.map((r) => r.length));
    return poses({ svg: gridSvg(s.grid, s.pal, 1), w, h: s.grid.length }, null, PX * 1.5);
  }
  return h('div', { class: 'unit-emoji' }, c.portrait ?? '✦');
}

function enemySprite(c: Combatant): HTMLElement {
  const side = enemySideSprite(c.refId, 'idle');
  if (side) return poses(side, enemySideSprite(c.refId, 'attack'), PX * (SIDE_SCALE[c.refId] ?? (c.boss ? 1.3 : 1)));
  const s = enemySpriteFor(c.refId, c.art, c.portrait === '📦');
  if (s) {
    const w = Math.max(...s.grid.map((r) => r.length));
    return poses({ svg: gridSvg(s.grid, s.pal, 1), w, h: s.grid.length }, null, PX * (c.boss ? 2.6 : 2));
  }
  return h('div', { class: 'unit-emoji' }, c.portrait ?? '👾');
}

export function battleStage(g: Game, c: CombatState, target: string | null, onPick: (uid: string) => void, f: StageFx): HTMLElement {
  const theme = g.run.dungeon?.theme;
  const bg = h('div', { class: 'stage-bg' });
  bg.innerHTML = battleBackground(theme && THEME_BY_ID[theme] ? theme : undefined);
  // Con 5 o más enemigos en el combate, los derrotados desaparecen del campo.
  const shown = c.enemies.length >= 5 ? c.enemies.filter((e) => e.hp > 0) : c.enemies;
  const aSlots = allySlots(c.allies.length);
  const eSlots = enemySlots(shown.length);
  const tIdx = Math.max(0, shown.findIndex((e) => e.uid === target));
  const pIdx = Math.max(0, c.allies.findIndex((a) => a.role === 'player'));
  const units: HTMLElement[] = [];
  c.allies.forEach((a, i) => {
    const s = aSlots[i] ?? { x: 20, y: 85 };
    const t = eSlots[tIdx] ?? { x: 75, y: 80 };
    const anim = f.fx.get(a.uid) ?? '';
    units.push(h('div', {
      class: `unit ally ${a.role}${a.hp <= 0 ? ' dead' : ''} ${anim}`,
      style: `left:${s.x}%;top:${s.y}%;z-index:${Math.round(s.y)};--dx:${(t.x - s.x - 12).toFixed(1)};--dy:${(t.y - s.y).toFixed(1)}`,
    },
    h('div', { class: 'unit-shadow' }),
    allySprite(g, a),
    f.floatNum(a.uid, a.hp),
    h('div', { class: 'unit-hp' }, h('i', { style: `width:${Math.max(0, (a.hp / a.maxHp) * 100)}%` }))));
  });
  shown.forEach((e, i) => {
    const s = eSlots[i] ?? { x: 75, y: 80 };
    const p = aSlots[pIdx] ?? { x: 30, y: 88 };
    const anim = f.fx.get(e.uid) ?? '';
    const sel = e.uid === target && e.hp > 0;
    units.push(h('button', {
      class: `unit enemy${e.boss ? ' boss' : ''}${e.hp <= 0 ? ' dead' : ''}${sel ? ' selected' : ''} ${anim}`,
      style: `left:${s.x}%;top:${s.y}%;z-index:${Math.round(s.y)};--dx:${(p.x - s.x + 12).toFixed(1)};--dy:${(p.y - s.y).toFixed(1)}${f.fxColor.get(e.uid) ? `;--fx:${f.fxColor.get(e.uid)}` : ''}`,
      disabled: e.hp <= 0, 'aria-label': `${e.name}, ${e.hp} de ${e.maxHp} PV`, onclick: () => onPick(e.uid),
    },
    h('div', { class: 'unit-shadow' }),
    sel ? h('div', { class: 'unit-target' }, '▼') : null,
    enemySprite(e),
    anim.includes('fx-hit') ? h('span', { class: 'fx-spark' }) : null,
    f.floatNum(e.uid, e.hp),
    h('div', { class: 'unit-plate' },
      h('span', { class: 'unit-name' }, e.name),
      h('div', { class: 'unit-hp' }, h('i', { style: `width:${Math.max(0, (e.hp / e.maxHp) * 100)}%` })),
      e.intent && e.hp > 0 ? h('span', { class: `unit-intent${e.charge ? ' charge' : ''}` }, '⚠') : null)));
  });
  return h('div', { class: 'battle-stage' }, bg, ...units);
}

/** Sprite para el bestiario (encaja en un cuadro de `box` px). Silueta si no se conoce. */
export function bestiarySprite(id: string, box: number, known: boolean): HTMLElement {
  const side = enemySideSprite(id, 'idle');
  const s = side ?? (() => {
    const f = enemySpriteFor(id);
    if (!f) return null;
    const w = Math.max(...f.grid.map((r) => r.length));
    return { svg: gridSvg(f.grid, f.pal, 1), w, h: f.grid.length };
  })();
  if (!s) return h('div', { class: 'best-sprite' }, '?');
  const k = Math.min(box / s.w, box / s.h, side ? 3 : 4);
  const el = svgBox(s.svg, s.w, s.h, k, 'best-svg');
  return h('div', { class: `best-sprite${known ? '' : ' unknown'}`, style: `height:${box}px` }, el);
}
