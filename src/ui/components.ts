import { h } from './dom';
import type { Game } from '../core/game';
import { describeBonus } from '../core/game';
import { itemIcon, itemName } from '../core/loot';
import { RARITY_INFO, CONSUMABLES, MATERIALS } from '../data/items';
import { CHARACTERS } from '../data/characters';
import { HUNTER_IMAGES, ITEM_IMAGES, artUrl } from '../data/art';
import { CLASSES } from '../data/classes';
import { AFFINITIES, awakeningFor } from '../data/affinities';
import { STATUS_ICON, STATUS_NAMES } from '../core/combat';
import { expToNext } from '../core/player';
import type { Item, Status } from '../core/types';

export function bar(cur: number, max: number, kind: 'hp' | 'mp' | 'exp' | 'loyal', label?: string): HTMLElement {
  const pct = Math.max(0, Math.min(100, (cur / Math.max(1, max)) * 100));
  const fill = h('div', { class: `bar-fill ${kind}` });
  fill.style.width = `${pct}%`;
  return h('div', { class: `bar ${kind}` }, fill, h('span', { class: 'bar-text' }, label ?? `${Math.max(0, Math.round(cur))}/${Math.round(max)}`));
}

export function hud(g: Game): HTMLElement {
  const p = g.p;
  const d = g.d;
  const cls = p.classId ? CLASSES[p.classId] : null;
  const aw = p.awakening ? awakeningFor(p.awakening.affinity, p.awakening.faction) : null;
  return h(
    'header',
    { class: 'hud' },
    h(
      'div',
      { class: 'hud-top' },
      playerPortrait(p.portrait, 44),
      h(
        'div',
        { class: 'hud-id' },
        h('div', { class: 'hud-name' }, p.name, h('span', { class: `rank-badge rank-${p.rank}` }, p.rank)),
        h('div', { class: 'hud-sub' }, `Nv. ${p.level} · ${cls ? `${cls.icon} ${cls.name}` : 'Sin clase'}${aw ? ` · 👑` : ''}`),
      ),
      h(
        'div',
        { class: 'hud-day' },
        g.run.phase === 'tower' && g.run.tower ? h('span', {}, `Piso ${g.run.tower.floor}`) : h('span', {}, `Día ${g.run.day}/${g.run.maxDays}`),
        h('span', { class: 'hud-gold' }, `🪙 ${p.gold}`),
      ),
    ),
    bar(p.hp, d.maxHp, 'hp', `❤ ${p.hp}/${d.maxHp}`),
    bar(p.mp, d.maxMp, 'mp', `◆ ${p.mp}/${d.maxMp}`),
    bar(p.exp, expToNext(p.level), 'exp', `EXP ${p.exp}/${expToNext(p.level)}`),
  );
}

// ===== Retratos =====

const PALETTES = [
  ['#3fb6ff', '#0b1d3a'], ['#9b6bff', '#1a0f33'], ['#ff6a8a', '#2b0b18'], ['#5dffb5', '#062418'],
  ['#ffcf5c', '#2a1e05'], ['#ff8a3d', '#2a1205'], ['#e8f0ff', '#151a26'], ['#7dffef', '#06221f'],
];

export const PORTRAIT_COUNT = PALETTES.length * 2;

/** Retrato del jugador: silueta generada en SVG (no necesita imágenes). */
export function playerPortrait(n: number, size = 64): HTMLElement {
  const [c, bg] = PALETTES[n % PALETTES.length];
  const hood = n >= PALETTES.length;
  const svg = `<svg viewBox="0 0 64 64" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="pg${n}" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${bg}"/></radialGradient></defs>
    <rect width="64" height="64" rx="10" fill="url(#pg${n})"/>
    ${hood
      ? `<path d="M14 64 C14 40 20 18 32 14 C44 18 50 40 50 64 Z" fill="#05070d" stroke="${c}" stroke-width="1.5"/>
         <ellipse cx="32" cy="34" rx="9" ry="11" fill="#000"/>
         <circle cx="28.5" cy="34" r="1.6" fill="${c}"/><circle cx="35.5" cy="34" r="1.6" fill="${c}"/>`
      : `<circle cx="32" cy="26" r="11" fill="#05070d" stroke="${c}" stroke-width="1.5"/>
         <path d="M10 64 C12 46 22 40 32 40 C42 40 52 46 54 64 Z" fill="#05070d" stroke="${c}" stroke-width="1.5"/>
         <path d="M21 24 C23 14 41 14 43 24 L40 20 L36 22 L32 18 L28 22 L24 20 Z" fill="${c}" opacity=".8"/>
         <circle cx="28" cy="27" r="1.4" fill="${c}"/><circle cx="36" cy="27" r="1.4" fill="${c}"/>`}
  </svg>`;
  const el = h('div', { class: 'portrait' });
  el.innerHTML = svg;
  const art = HUNTER_IMAGES[n];
  if (art) {
    // Retrato ilustrado encima de la silueta, que queda como respaldo si no carga.
    el.classList.add('has-img');
    el.style.width = el.style.height = `${size}px`;
    const img = h('img', { alt: '', decoding: 'async' }) as HTMLImageElement;
    img.width = img.height = size;
    img.onerror = () => img.remove();
    img.src = artUrl('cazadores', art);
    el.append(img);
  }
  return el;
}

/** Retrato de un personaje de la serie: intenta webp/png/jpg y, si no hay, un marcador. */
export function characterPortrait(id: string, size = 72): HTMLElement {
  const def = CHARACTERS[id];
  const wrap = h('div', { class: 'char-portrait' });
  wrap.style.width = wrap.style.height = `${size}px`;
  wrap.style.borderColor = def?.color ?? '#3fb6ff';
  const initials = (def?.name ?? id).split(/[\s-]+/).map((w) => w[0]).slice(0, 2).join('');
  const fallback = h('span', { class: 'char-initials' }, initials);
  fallback.style.color = def?.color ?? '#3fb6ff';
  const exts = ['webp', 'png', 'jpg'];
  const img = h('img', { alt: def?.name ?? id, loading: 'lazy' }) as HTMLImageElement;
  let i = 0;
  const base = `${import.meta.env.BASE_URL}assets/personajes/${id}.`;
  img.onerror = () => {
    i++;
    if (i < exts.length) img.src = base + exts[i];
    else img.remove();
  };
  img.src = base + exts[0];
  wrap.append(fallback, img);
  return wrap;
}

// ===== Objetos =====

/** Icono de un objeto: ilustración si existe, si no el emoji. */
export function itemIconEl(it: Item): HTMLElement {
  const key = it.kind === 'equipo' ? it.baseId : it.id;
  const el = h('span', { class: 'item-icon' }, itemIcon(it));
  if (ITEM_IMAGES.has(key)) {
    const img = h('img', { alt: '', decoding: 'async' }) as HTMLImageElement;
    img.onload = () => { el.textContent = ''; el.append(img); el.classList.add('has-img'); };
    img.src = artUrl('objetos', key);
  }
  return el;
}

export function rarityColor(it: Item): string {
  if (it.kind === 'equipo') return RARITY_INFO[it.rarity].color;
  if (it.kind === 'consumible') return RARITY_INFO[CONSUMABLES[it.id]?.rarity ?? 'comun'].color;
  return '#9fb3c8';
}

export function itemDesc(it: Item): string {
  if (it.kind === 'equipo') {
    const parts = [];
    if (it.atk) parts.push(`ATQ ${Math.round(it.atk * (1 + 0.12 * it.plus))}`);
    if (it.mag) parts.push(`MAG ${Math.round(it.mag * (1 + 0.12 * it.plus))}`);
    if (it.def) parts.push(`DEF ${Math.round(it.def * (1 + 0.12 * it.plus))}`);
    return `${RARITY_INFO[it.rarity].name} · ${parts.join(' · ')} · ${describeBonus(it)}`;
  }
  if (it.kind === 'consumible') return CONSUMABLES[it.id]?.desc ?? '';
  return MATERIALS[it.id]?.desc ?? '';
}

export function itemRow(it: Item, opts: { onClick?: () => void; right?: HTMLElement | string; selected?: boolean } = {}): HTMLElement {
  const qty = it.kind !== 'equipo' && it.qty > 1 ? ` ×${it.qty}` : '';
  const row = h(
    opts.onClick ? 'button' : 'div',
    { class: `item-row${opts.selected ? ' selected' : ''}`, onclick: opts.onClick ? () => opts.onClick!() : undefined },
    itemIconEl(it),
    h(
      'span',
      { class: 'item-main' },
      h('span', { class: 'item-name' }, `${itemName(it)}${qty}`),
      h('span', { class: 'item-desc' }, itemDesc(it)),
    ),
    opts.right ? h('span', { class: 'item-right' }, opts.right) : null,
  );
  (row.querySelector('.item-name') as HTMLElement).style.color = rarityColor(it);
  return row;
}

export function statusIcons(list: Status[]): HTMLElement {
  return h(
    'div',
    { class: 'status-icons' },
    ...list.map((s) => h('span', { class: 'status', title: STATUS_NAMES[s.id] }, `${STATUS_ICON[s.id]}${s.turns < 50 ? s.turns : ''}`)),
  );
}

export function affinityChip(id: keyof typeof AFFINITIES): HTMLElement {
  const a = AFFINITIES[id];
  const el = h('span', { class: 'chip' }, `${a.icon} ${a.name}`);
  el.style.borderColor = a.color;
  return el;
}

export function panel(title: string, ...children: (Node | string | null | false | undefined)[]): HTMLElement {
  return h('section', { class: 'panel' }, h('h2', { class: 'panel-title' }, title), ...children);
}

export function btn(label: string, onClick: () => void, opts: { variant?: string; disabled?: boolean; hint?: string } = {}): HTMLButtonElement {
  return h(
    'button',
    { class: `sys-btn ${opts.variant ?? 'primary'}`, disabled: opts.disabled, onclick: () => onClick() },
    h('span', { class: 'sys-btn-label' }, label),
    opts.hint ? h('span', { class: 'sys-btn-hint' }, opts.hint) : null,
  );
}
