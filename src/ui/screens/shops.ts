import { h } from '../dom';
import { itemRow, itemIconEl, panel, btn } from '../components';
import { toast } from '../system-window';
import { itemName } from '../../core/loot';
import { RARITY_INFO, MATERIALS } from '../../data/items';
import type { Game } from '../../core/game';
import type { Equipment } from '../../core/types';
import type { App } from '../app';
import { sfx } from '../audio';
import { haptic } from '../haptics';

function head(app: App, title: string, g: Game): HTMLElement {
  return h('div', {},
    h('div', { class: 'overlay-head' }, h('h1', {}, title), btn('✕', () => app.close(), { variant: 'ghost' })),
    h('p', { class: 'note' }, `🪙 ${g.p.gold} de oro`));
}

function markUsed(g: Game, k: string): void {
  if (!g.run.usedToday.includes(k)) g.run.usedToday.push(k);
}

function result(msg: string): void {
  const bad = /No tienes|faltan|llena|estaf|falla|No te/.test(msg);
  if (bad) { sfx.error(); haptic('medium'); } else { sfx.coin(); haptic('light'); }
  toast(msg);
}

export function shopScreen(app: App, g: Game): HTMLElement {
  const stock = g.shopStock();
  const sellable = g.p.bag;
  return h('main', { class: 'screen screen-top' },
    head(app, '🧪 Tienda de la Asociación', g),
    panel('Comprar', ...stock.map((it) => itemRow(it, { right: h('button', { class: 'mini-btn', disabled: g.p.gold < g.priceOf(it) || !g.canAdd(it), onclick: () => { let m = ''; app.act((gg) => { m = gg.buy(it); markUsed(gg, 'shop'); }); result(m); } }, `🪙${g.priceOf(it)}`) }))),
    panel('Vender', ...(sellable.length ? sellable.map((it) => itemRow(it, { right: h('button', { class: 'mini-btn', onclick: () => { let m = ''; app.act((gg) => { m = gg.sell(it.uid); }); result(m); } }, 'Vender') })) : [h('p', { class: 'note' }, 'No tienes nada que vender.')])),
  );
}

let smithSel: string | null = null;
let fuseSel: string | null = null;

export function smithScreen(app: App, g: Game): HTMLElement {
  const sm = g.run.smithToday;
  const all: Equipment[] = [
    ...(Object.values(g.p.equipment).filter(Boolean) as Equipment[]),
    ...(g.p.bag.filter((i) => i.kind === 'equipo') as Equipment[]),
  ];
  const sel = all.find((e) => e.uid === smithSel);
  const mats = (['esencia_e', 'esencia_c', 'esencia_a', 'nucleo'] as const).map((m) => `${MATERIALS[m].icon}${g.countItem(m)}`).join(' ');

  let detail: HTMLElement | null = null;
  if (sel) {
    const cost = g.upgradeCost(sel);
    const chance = Math.round(g.upgradeChance(sel) * 100);
    const fuseCands = all.filter((e) => e.uid !== sel.uid && e.slot === sel.slot && g.p.bag.includes(e));
    const fuseB = fuseCands.find((e) => e.uid === fuseSel);
    const run = (fn: (gg: Game) => string) => { let m = ''; app.act((gg) => { m = fn(gg); markUsed(gg, 'smith'); }); result(m); };
    detail = panel(`⚒ ${itemName(sel)}`,
      itemRow(sel),
      sel.plus < 10
        ? btn(`Mejorar a +${sel.plus + 1}`, () => run((gg) => gg.upgrade(sel)), { hint: `🪙${cost.gold} · ${cost.mats.map(([m, n]) => `${MATERIALS[m].icon}×${n}`).join(' ')} · éxito ~${chance} %` })
        : h('p', { class: 'note' }, 'Mejora máxima.'),
      btn('Reforjar bonificación', () => run((gg) => gg.reforge(sel)), { variant: 'ghost', hint: `🪙${g.reforgeCost(sel)} · cambia la bonificación${sel.cursed ? ' y quita la maldición' : ''}` }),
      g.p.bag.includes(sel) && fuseCands.length
        ? h('div', {}, h('p', { class: 'note' }, 'Fusionar con (se pierden ambos; el resultado puede heredar afinidad, efecto de arma y bonos de los dos):'),
          ...fuseCands.map((e) => itemRow(e, { selected: e.uid === fuseSel, onClick: () => { fuseSel = fuseSel === e.uid ? null : e.uid; app.render(); } })),
          fuseB ? btn('Fusionar', () => { fuseSel = null; smithSel = null; run((gg) => gg.fuse(sel, fuseB)); }, { hint: `🪙${g.fuseCost(sel, fuseB)} · rareza igual o superior` }) : null)
        : null,
      btn('Elegir otro', () => { smithSel = null; fuseSel = null; app.render(); }, { variant: 'ghost' }));
  }

  return h('main', { class: 'screen screen-top' },
    head(app, '⚒️ Herrería', g),
    h('p', { class: 'note' }, `Materiales: ${mats}`),
    sm ? h('p', { class: 'note' }, sm.bonus > 0 && !sm.scam ? '🔥 Hoy el herrero está inspirado (+10 % de éxito).' : 'El herrero trabaja con calma.') : h('p', { class: 'note' }, 'Un herrero viejo te mira de arriba abajo.'),
    panel('🔥 Forja', h('p', { class: 'note' }, `Funde un núcleo de jefe en un arma nueva de tu afinidad con una técnica propia (se usa en combate mientras la lleves).`),
      btn('Forjar arma', () => { let m = ''; app.act((gg) => { m = gg.forge(); markUsed(gg, 'smith'); }); result(m); }, { hint: `🪙${g.forgeCost().gold} · ${g.forgeCost().mats.map(([m, n]) => `${MATERIALS[m].icon}×${n}`).join(' ')}`, disabled: g.p.gold < g.forgeCost().gold || g.forgeCost().mats.some(([m, n]) => g.countItem(m) < n) })),
    detail ?? panel('Elige un objeto', ...(all.length ? all.map((e) => itemRow(e, { onClick: () => { smithSel = e.uid; fuseSel = null; sfx.click(); app.render(); } })) : [h('p', { class: 'note' }, 'No tienes equipo.')])),
  );
}

export function merchantScreen(app: App, g: Game): HTMLElement {
  const stock = g.run.merchantHere ? g.merchantStock() : [];
  const offerRow = (o: (typeof stock)[number]): HTMLElement => {
    const claimed = RARITY_INFO[o.claimed];
    const suspicious = g.detectsFake(o.id);
    const isEquip = o.item.kind === 'equipo';
    // Solo se muestra lo que el mercader afirma: el equipo no se puede tasar antes de pagar.
    const row = h('div', { class: 'item-row' },
      itemIconEl(o.item),
      h('span', { class: 'item-main' },
        h('span', { class: 'item-name' }, itemName(o.item)),
        h('span', { class: 'item-desc' }, isEquip ? `«${claimed.name}», según el mercader · sin tasar` : `«Auténtico», según el mercader`)),
      h('span', { class: 'item-right' }, h('button', {
        class: 'mini-btn',
        disabled: g.p.gold < o.price || !g.canAdd(o.item),
        onclick: () => { let m = ''; app.act((gg) => { m = gg.buyFromMerchant(o.id); markUsed(gg, 'merchant'); }); result(m); },
      }, `🪙${o.price}`)));
    (row.querySelector('.item-name') as HTMLElement).style.color = claimed.color;
    return h('div', { class: 'merchant-offer' }, row,
      !g.canAdd(o.item) ? h('p', { class: 'note' }, 'No te cabe: haz hueco en el inventario.') : null,
      suspicious ? h('p', { class: 'note' }, h('strong', { class: 'warn' }, '👁 Tu percepción detecta algo raro en esta oferta…')) : null);
  };
  return h('main', { class: 'screen screen-top' },
    head(app, '🎭 Mercader ambulante', g),
    h('p', { class: 'note' }, '«Género de primera, cazador. Auténtico, te lo juro.»'),
    panel('Ofertas', ...(stock.length ? stock.map(offerRow) : [h('p', { class: 'note' }, 'Ya no le queda nada. Se ha ido.')])),
  );
}
