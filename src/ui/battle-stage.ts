// Escenario de combate lateral: tu grupo a la izquierda, los enemigos a la derecha.
// Cada figura se acerca a su objetivo para golpear (como en los RPG de GBA).
import { h } from './dom';
import type { Game } from '../core/game';
import type { CombatState, Combatant } from '../core/types';
import { battleBackgroundPng } from '../art/backgrounds';
import { SIDE_SCALE, enemySideSprite, heroParts, heroSprite, lookFor } from '../art/sprites';
import { SHADOW_SPRITES, gridSvg, DEFAULT_LOOK } from '../data/pixel';
import { drawnBox, enemyArt, hasDrawn, hunterBox } from '../art/drawn-sprites';
import { enemySpriteFor } from '../data/pixel-enemies';
import { THEME_BY_ID } from '../data/themes';
import { CAST_SPRITES } from '../story/cast';
import { storyBackground } from '../art/story-art';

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

// ---- Rendimiento: el SVG de cada sprite se interpreta una sola vez ----
// Se guarda la plantilla ya interpretada y se clona (mucho más barato que volver a
// leer miles de <rect>). Además, las figuras del combate en curso se reutilizan entre
// redibujados: el mismo nodo se mueve a la pantalla nueva en vez de crearse otra vez.
const parsed = new Map<string, Element>();
function svgNode(svg: string): Element {
  let n = parsed.get(svg);
  if (!n) {
    const t = document.createElement('template');
    t.innerHTML = svg;
    n = t.content.firstElementChild!;
    parsed.set(svg, n);
    if (parsed.size > 400) parsed.delete(parsed.keys().next().value!);
  }
  return n.cloneNode(true) as Element;
}

let liveCombat: unknown = null;
const liveNodes = new Map<string, HTMLElement>();
function reuse(key: string, make: () => HTMLElement): HTMLElement {
  let n = liveNodes.get(key);
  if (!n) { n = make(); liveNodes.set(key, n); }
  return n;
}

function svgBox(svg: string, w: number, hh: number, scale: number, cls: string): HTMLElement {
  const el = h('div', { class: cls, style: `width:${Math.round(w * scale)}px;height:${Math.round(hh * scale)}px` });
  el.appendChild(svgNode(svg));
  return el;
}

type Img = { svg: string; w: number; h: number; png?: () => string };
function poseBox(s: Img, scale: number, cls: string): HTMLElement {
  const url = s.png?.();
  if (!url) return svgBox(s.svg, s.w, s.h, scale, cls);
  return h('div', { class: cls, style: `width:${Math.round(s.w * scale)}px;height:${Math.round(s.h * scale)}px` },
    h('img', { src: url, alt: '', decoding: 'async', draggable: 'false' }));
}

function poses(idle: Img, atk: Img | null, scale: number): HTMLElement {
  return h('div', { class: 'poses' }, poseBox(idle, scale, 'pose pose-idle'), atk ? poseBox(atk, scale, 'pose pose-atk') : null);
}

function allySprite(g: Game, c: Combatant): HTMLElement {
  // En la historia cada compañero tiene su propio dibujo.
  const own = g.run.story && c.role === 'companion' ? CAST_SPRITES[c.name] : undefined;
  if (own && hasDrawn(own)) return h('div', { class: 'poses' }, drawnBox(own, 'right')!);
  if ((c.role === 'player' || c.role === 'companion') && hasDrawn('cazador')) {
    return h('div', { class: 'poses' }, hunterBox(c.role === 'player' ? g.p.look ?? DEFAULT_LOOK : lookFor(c.name), c.role === 'player' ? g.p.equipment.arma?.baseId : undefined)!);
  }
  const art = enemyArt(c.refId);
  if (hasDrawn(art)) return h('div', { class: 'poses' }, drawnBox(art, 'right')!);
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
  if (c.sprite && hasDrawn(c.sprite)) return h('div', { class: 'poses' }, drawnBox(c.sprite, 'left')!);
  const art = enemyArt(c.refId);
  if (hasDrawn(art)) return h('div', { class: 'poses' }, drawnBox(art, 'left')!);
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
  if (liveCombat !== c) { liveCombat = c; liveNodes.clear(); }
  const theme = g.run.dungeon?.theme;
  const bgKey = g.run.story?.bg ?? (theme && THEME_BY_ID[theme] ? theme : undefined);
  const bg = reuse(`bg|${bgKey}`, () => {
    const el = h('div', { class: 'stage-bg' });
    el.appendChild(g.run.story ? storyBackground(bgKey) : h('img', { src: battleBackgroundPng(bgKey), alt: '', decoding: 'async', draggable: 'false' }));
    return el;
  });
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
    reuse(`a|${a.uid}|${a.refId}`, () => allySprite(g, a)),
    f.floatNum(a.uid, a.hp),
    h('div', { class: 'unit-hp' }, h('i', { style: `width:${Math.max(0, (a.hp / a.maxHp) * 100)}%` }))));
  });
  shown.forEach((e, i) => {
    const s = eSlots[i] ?? { x: 75, y: 80 };
    const p = aSlots[pIdx] ?? { x: 30, y: 88 };
    const anim = f.fx.get(e.uid) ?? '';
    const sel = e.uid === target && e.hp > 0;
    units.push(h('div', {
      'aria-hidden': 'true',
      class: `unit enemy${e.boss ? ' boss' : ''}${e.hp <= 0 ? ' dead' : ''}${sel ? ' selected' : ''} ${anim}`,
      style: `left:${s.x}%;top:${s.y}%;z-index:${Math.round(s.y)};--dx:${(p.x - s.x + 12).toFixed(1)};--dy:${(p.y - s.y).toFixed(1)}${f.fxColor.get(e.uid) ? `;--fx:${f.fxColor.get(e.uid)}` : ''}`,
      onclick: e.hp > 0 ? () => onPick(e.uid) : undefined,
    },
    h('div', { class: 'unit-shadow' }),
    sel ? h('div', { class: 'unit-target' }, '▼') : null,
    reuse(`e|${e.uid}|${e.refId}`, () => enemySprite(e)),
    anim.includes('fx-hit') ? h('span', { class: 'fx-spark' }) : null,
    f.floatNum(e.uid, e.hp),
    h('div', { class: 'unit-plate' },
      h('span', { class: 'unit-name' }, e.name),
      h('div', { class: 'unit-hp' }, h('i', { style: `width:${Math.max(0, (e.hp / e.maxHp) * 100)}%` })),
      e.intent && e.hp > 0 ? h('span', { class: `unit-intent${e.charge ? ' charge' : ''}` }, '⚠') : null)));
  });
  // Con 4 o más enemigos los nombres se pisan: se quedan en el selector de debajo.
  return h('div', { class: `battle-stage${shown.length >= 4 ? ' crowded' : ''}`, 'aria-hidden': 'true' }, bg, ...units);
}

/**
 * Selector de objetivo accesible: un botón de 44 px por enemigo vivo con nombre, vida
 * e intención. Es lo que leen VoiceOver y el teclado (el escenario es decorativo).
 */
export function targetSelector(c: CombatState, target: string | null, onPick: (uid: string) => void): HTMLElement | null {
  const alive = c.enemies.filter((e) => e.hp > 0);
  if (alive.length < 2) return null;
  return h('div', { class: 'target-select', role: 'group', 'aria-label': 'Elegir objetivo' },
    ...alive.map((e) => {
      const sel = e.uid === target;
      const pct = Math.round((e.hp / e.maxHp) * 100);
      return h('button', {
        class: `ts-btn${sel ? ' selected' : ''}${e.boss ? ' boss' : ''}`,
        type: 'button',
        'data-focus': `tgt-${e.uid}`,
        'aria-pressed': sel ? 'true' : 'false',
        'aria-label': `${e.name}, ${e.hp} de ${e.maxHp} de vida${e.intent ? `, prepara: ${e.intent.text}` : ''}${sel ? ', objetivo actual' : ''}`,
        onclick: () => onPick(e.uid),
      },
      h('span', { class: 'ts-name' }, `${sel ? '🎯 ' : ''}${e.name}`),
      h('span', { class: 'ts-hp' }, h('i', { style: `width:${pct}%` })),
      e.intent ? h('span', { class: `ts-intent${e.charge ? ' charge' : ''}`, 'aria-hidden': 'true' }, '⚠') : null);
    }));
}

/** Sprite para el bestiario (encaja en un cuadro de `box` px). Silueta si no se conoce. */
export function bestiarySprite(id: string, box: number, known: boolean): HTMLElement {
  const d = drawnBox(enemyArt(id), 'left');
  if (d) {
    // Encaja el sprite ilustrado en el cuadro conservando la proporción.
    const w = parseFloat(d.style.width), hh = parseFloat(d.style.height);
    const k = Math.min(box / w, box / hh);
    d.style.width = `${Math.round(w * k)}px`;
    d.style.height = `${Math.round(hh * k)}px`;
    d.querySelector('img')?.setAttribute('style', 'width:100%;height:100%;image-rendering:pixelated');
    return h('div', { class: `best-sprite${known ? '' : ' unknown'}`, style: `height:${box}px` }, d);
  }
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
