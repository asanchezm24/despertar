import { h } from '../dom';
import { itemRow, itemIconEl, panel, btn } from '../components';
import { toast } from '../system-window';
import { itemName } from '../../core/loot';
import { RARITY_INFO, MATERIALS, shopTier } from '../../data/items';
import type { Game } from '../../core/game';
import { GEMS } from '../../data/gems';
import { WEAPON_EFFECTS } from '../../data/progression';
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

/** Oferta del día: un objeto especial que cambia cada día (tu PER mejora lo que sale). */
function offerPanel(app: App, g: Game): HTMLElement {
  const o = g.dailyOffer();
  const qty = o.item.kind !== 'equipo' && o.item.qty > 1 ? ` ×${o.item.qty}` : '';
  return panel(`✨ Oferta del día · ${o.tag}`,
    o.sold
      ? h('p', { class: 'note' }, 'Ya la has comprado. Mañana habrá otra.')
      : itemRow(o.item, { right: h('button', { class: 'mini-btn', disabled: g.p.gold < o.price || !g.canAdd(o.item), onclick: () => { let m = ''; app.act((gg) => { m = gg.buyOffer(); markUsed(gg, 'shop'); }); result(m); } }, `🪙${o.price}`) }),
    o.sold ? null : h('p', { class: 'note' }, `${qty ? `Lote${qty}. ` : ''}Un 15 % más barata que su precio normal. Con más PER salen ofertas mejores.`));
}

export function shopScreen(app: App, g: Game): HTMLElement {
  const stock = g.shopStock();
  const sellable = g.p.bag;
  return h('main', { class: 'screen screen-top' },
    head(app, '🧪 Tienda de la Asociación', g),
    offerPanel(app, g),
    panel(`Comprar · ${['género básico', 'género mejorado', 'género de élite'][shopTier(g.run.day)]}`, ...stock.map((it) => itemRow(it, { right: h('button', { class: 'mini-btn', disabled: g.p.gold < g.priceOf(it) || !g.canAdd(it), onclick: () => { let m = ''; app.act((gg) => { m = gg.buy(it); markUsed(gg, 'shop'); }); result(m); } }, `🪙${g.priceOf(it)}`) }))),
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
  const run = (fn: (gg: Game) => string) => { let m = ''; app.act((gg) => { m = fn(gg); markUsed(gg, 'smith'); }); result(m); };
  const gems = g.gemsOwned();
  const slotName = (e: Equipment) => (e.slot === 'arma' ? 'arma' : e.slot === 'armadura' ? 'armadura' : 'accesorio');
  if (sel) {
    const cost = g.upgradeCost(sel);
    const chance = Math.round(g.upgradeChance(sel) * 100);
    const fuseCands = all.filter((e) => e.uid !== sel.uid && e.slot === sel.slot);
    const fuseB = fuseCands.find((e) => e.uid === fuseSel);
    const worn = (e: Equipment) => (g.equippedSlot(e.uid) ? ' · equipado' : '');
    detail = panel(`⚒ ${itemName(sel)}${worn(sel)}`,
      itemRow(sel),
      h('h3', {}, '⬆ Mejorar'),
      sel.plus < 10
        ? btn(`Mejorar a +${sel.plus + 1}`, () => run((gg) => gg.upgrade(sel)), { hint: `🪙${cost.gold} · ${cost.mats.map(([m, n]) => `${MATERIALS[m].icon}×${n}`).join(' ')} · éxito ~${chance} %` })
        : h('p', { class: 'note' }, 'Mejora máxima.'),
      btn('Reforjar bonificación', () => run((gg) => gg.reforge(sel)), { variant: 'ghost', hint: `🪙${g.reforgeCost(sel)} · cambia la bonificación${sel.cursed ? ' y quita la maldición' : ''}` }),
      h('h3', {}, '💎 Encantar'),
      h('p', { class: 'note' }, sel.slot === 'arma'
        ? 'La gema da al arma su efecto al golpear (y su afinidad, si es elemental). Sustituye el efecto que tenga.'
        : 'La gema protege de su estado mientras lleves este objeto. Sustituye la protección que tenga.'),
      ...(gems.length
        ? gems.map((gm) => btn(`${GEMS[gm.effect].icon} ${GEMS[gm.effect].name}${gm.lv > 1 ? ' pulida' : ''} ×${gm.qty}`, () => run((gg) => gg.enchant(sel, gm.id)), {
          variant: 'ghost',
          hint: `🪙${g.enchantCost(sel)} · ${sel.slot === 'arma' ? `${WEAPON_EFFECTS[GEMS[gm.effect].effect].label.toLowerCase()}${GEMS[gm.effect].affinity ? ` + afinidad ${GEMS[gm.effect].affinity}` : ''}` : `protege de ${GEMS[gm.effect].ward.join(' y ')}`}`,
          disabled: g.p.gold < g.enchantCost(sel),
        }))
        : [h('p', { class: 'note' }, 'No tienes gemas. Las sueltan élites, jefes y cofres, y la tienda vende alguna.')]),
      h('h3', {}, '🔀 Fusionar'),
      fuseCands.length
        ? h('div', {}, h('p', { class: 'note' }, `Elige otra ${slotName(sel)} (de la mochila o equipada). Se pierden las dos y sale una nueva de tu nivel, de rareza igual o superior, que puede heredar afinidad, efecto, gema, técnica y bonos. Si una estaba equipada, la nueva se equipa en su lugar.`),
          ...fuseCands.map((e) => itemRow(e, { selected: e.uid === fuseSel, onClick: () => { fuseSel = fuseSel === e.uid ? null : e.uid; app.render(); } })),
          fuseB ? btn(`Fusionar con ${itemName(fuseB)}`, () => { fuseSel = null; smithSel = null; run((gg) => gg.fuse(sel, fuseB)); }, { hint: `🪙${g.fuseCost(sel, fuseB)}`, disabled: g.p.gold < g.fuseCost(sel, fuseB) }) : h('p', { class: 'note' }, '👆 Toca el segundo objeto.'))
        : h('p', { class: 'note' }, `Para fusionar necesitas otra ${slotName(sel)}, en la mochila o equipada.`),
      btn('Elegir otro', () => { smithSel = null; fuseSel = null; app.render(); }, { variant: 'ghost' }));
  }
  const polish = gems.filter((gm) => gm.lv === 1 && gm.qty >= 3);

  return h('main', { class: 'screen screen-top' },
    head(app, '⚒️ Herrería', g),
    h('p', { class: 'note' }, `Materiales: ${mats}${gems.length ? ` · Gemas: ${gems.map((gm) => `${GEMS[gm.effect].icon}${gm.lv > 1 ? '✦' : ''}${gm.qty}`).join(' ')}` : ''}`),
    sm ? h('p', { class: 'note' }, sm.bonus > 0 && !sm.scam ? '🔥 Hoy el herrero está inspirado (+10 % de éxito).' : 'El herrero trabaja con calma.') : h('p', { class: 'note' }, 'Un herrero viejo te mira de arriba abajo.'),
    detail ?? panel('Elige un objeto', h('p', { class: 'note' }, 'Toca un objeto (equipado o de la mochila) para mejorarlo, reforjarlo, encantarlo con una gema o fusionarlo con otro del mismo tipo.'),
      ...(all.length ? all.map((e) => itemRow(e, { onClick: () => { smithSel = e.uid; fuseSel = null; sfx.click(); app.render(); } })) : [h('p', { class: 'note' }, 'No tienes equipo.')])),
    polish.length ? panel('💎 Pulir gemas', h('p', { class: 'note' }, 'Tres gemas iguales → una pulida (el efecto en el arma es un 60 % más probable y fuerte).'),
      ...polish.map((gm) => btn(`Pulir ${GEMS[gm.effect].name.toLowerCase()} (×${gm.qty})`, () => run((gg) => gg.polishGem(gm.effect)), { variant: 'ghost', hint: `🪙${g.polishCost()} · 3 gemas`, disabled: g.p.gold < g.polishCost() }))) : null,
    panel('📦 Materiales', h('p', { class: 'note' }, 'El herrero te vende materiales de mejora por oro. El núcleo de jefe, solo uno al día.'),
      ...g.smithMaterials().map((m) => btn(`${MATERIALS[m.id].icon} ${MATERIALS[m.id].name} (tienes ${g.countItem(m.id)})`, () => run((gg) => gg.buyMaterial(m.id)), { variant: 'ghost', hint: m.left ? `🪙${m.price}` : 'agotado hoy', disabled: !m.left || g.p.gold < m.price }))),
    panel('🔥 Forja', h('p', { class: 'note' }, `Funde un núcleo de jefe en un arma nueva de tu afinidad con una técnica propia (se usa en combate mientras la lleves).`),
      btn('Forjar arma', () => run((gg) => gg.forge()), { hint: `🪙${g.forgeCost().gold} · ${g.forgeCost().mats.map(([m, n]) => `${MATERIALS[m].icon}×${n}`).join(' ')}`, disabled: g.p.gold < g.forgeCost().gold || g.forgeCost().mats.some(([m, n]) => g.countItem(m) < n) })),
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
