import { h } from '../dom';
import { itemRow, panel, btn } from '../components';
import { toast } from '../system-window';
import { CONSUMABLES } from '../../data/items';
import { BAG_SIZE, type Game } from '../../core/game';
import type { Equipment } from '../../core/types';
import type { App } from '../app';
import { sfx } from '../audio';

let selected: string | null = null;

const SLOT_NAMES = { arma: 'Arma', armadura: 'Armadura', acc1: 'Accesorio 1', acc2: 'Accesorio 2' } as const;

export function inventoryScreen(app: App, g: Game): HTMLElement {
  const p = g.p;
  const slots = h('div', { class: 'list' });
  for (const slot of Object.keys(SLOT_NAMES) as (keyof typeof SLOT_NAMES)[]) {
    const it = p.equipment[slot];
    slots.append(
      it
        ? itemRow(it, { right: h('button', { class: 'mini-btn', onclick: () => app.act((gg) => gg.unequip(slot)) }, 'Quitar') })
        : h('div', { class: 'item-row empty' }, h('span', { class: 'item-icon' }, '·'), h('span', { class: 'item-main' }, h('span', { class: 'item-name' }, `${SLOT_NAMES[slot]}: vacío`))),
    );
  }
  const equips = p.bag.filter((i) => i.kind === 'equipo') as Equipment[];
  const others = p.bag.filter((i) => i.kind !== 'equipo');
  const sel = p.bag.find((i) => i.uid === selected);

  let actions: HTMLElement | null = null;
  if (sel) {
    const parts: HTMLElement[] = [];
    if (sel.kind === 'equipo') {
      if (sel.slot === 'accesorio') {
        parts.push(btn('Equipar (acc. 1)', () => { selected = null; sfx.select(); app.act((gg) => gg.equip(sel.uid, 'acc1')); }));
        parts.push(btn('Equipar (acc. 2)', () => { selected = null; sfx.select(); app.act((gg) => gg.equip(sel.uid, 'acc2')); }));
      } else {
        parts.push(btn('Equipar', () => { selected = null; sfx.select(); app.act((gg) => gg.equip(sel.uid)); }));
      }
    }
    if (sel.kind === 'consumible' && ['field', 'both'].includes(CONSUMABLES[sel.id]?.use)) {
      parts.push(btn('Usar', () => {
        let msg: string | null = null;
        app.act((gg) => { msg = gg.useFieldItem(sel.id); });
        if (msg) { sfx.heal(); toast(msg); } else { sfx.error(); toast('Ahora no puedes usarlo.'); }
        if (!g.p.bag.includes(sel)) selected = null;
      }));
    }
    parts.push(btn('Cerrar', () => { selected = null; app.render(); }, { variant: 'ghost' }));
    actions = h('div', { class: 'sticky-actions' }, ...parts);
  }

  const pick = (uid: string) => () => { selected = selected === uid ? null : uid; sfx.click(); app.render(); };
  return h(
    'main',
    { class: 'screen screen-top' },
    h('div', { class: 'overlay-head' }, h('h1', {}, '🎒 Inventario'), btn('✕', () => { selected = null; app.close(); }, { variant: 'ghost' })),
    h('p', { class: 'note' }, `🪙 ${p.gold} oro · consumibles ${g.consumableStacks()}/${p.consumableSlots} huecos`),
    panel('Equipado', slots),
    panel(`Equipo (${equips.length}/${BAG_SIZE})`, ...(equips.length ? equips.map((it) => itemRow(it, { onClick: pick(it.uid), selected: it.uid === selected })) : [h('p', { class: 'note' }, 'Vacío.')])),
    panel('Consumibles y materiales', ...(others.length ? others.map((it) => itemRow(it, { onClick: pick(it.uid), selected: it.uid === selected })) : [h('p', { class: 'note' }, 'Vacío.')])),
    actions,
  );
}
