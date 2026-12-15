// Feed de combate: convierte el registro de texto en tarjetas por turno,
// con quién actúa (tu bando / enemigos), chips de daño, curación y estados.
import { h } from './dom';
import { STATUS_NAMES } from '../core/combat';
import type { CombatState } from '../core/types';

type Side = 'player' | 'ally' | 'enemy' | 'system';

interface Block {
  side: Side;
  head: string;
  results: string[];
}

interface Turn {
  n: number;
  blocks: Block[];
}

const DMG_RE = /^(💥 |🔥 |☠️ |🩸 |✦ )?(\d+) a (.+?)( \(crítico\))?( ¡eficaz!| \(resiste\))?( — (derrotado|cae))?$/;
const HEAL_RE = /\(\+(\d+)\)/;
const STATUS_WORDS = Object.values(STATUS_NAMES).map((s) => s.toLowerCase());

let compact = false;

function sideOf(line: string, combat: CombatState): Side {
  if (/^(Usas|Te |Tu |Tus |Recuperas|Bebes|Lanzas)/.test(line)) return 'player';
  const name = (n: string) => line.startsWith(n) || line.includes(` ${n} `);
  const pl = combat.allies.find((a) => a.role === 'player');
  if (pl && line.startsWith(pl.name)) return 'player';
  // Los nombres más largos primero (evita que «Naga» coincida con «Matriarca naga»).
  const all = [...combat.allies.filter((a) => a.role !== 'player').map((a) => ({ n: a.name, s: 'ally' as Side })), ...combat.enemies.map((e) => ({ n: e.name, s: 'enemy' as Side }))]
    .sort((a, b) => b.n.length - a.n.length);
  for (const x of all) if (line.startsWith(x.n)) return x.s;
  for (const x of all) if (name(x.n) && /invoca|llama|carga|suelta|despierta/.test(line)) return x.s;
  return 'system';
}

/** Agrupa el registro en turnos y bloques de acción. */
export function parseFeed(combat: CombatState): Turn[] {
  const turns: Turn[] = [{ n: 1, blocks: [] }];
  let cur: Block | null = null;
  for (const raw of combat.log) {
    const m = raw.match(/^— Turno (\d+) —$/);
    if (m) {
      turns.push({ n: Number(m[1]), blocks: [] });
      cur = null;
      continue;
    }
    const t = turns[turns.length - 1];
    const line = raw.trim();
    const isResult = raw.startsWith('  ') || DMG_RE.test(line) || /esquiva\.?$|lo esquiva/.test(line);
    if (isResult && cur) {
      cur.results.push(line);
      continue;
    }
    cur = { side: sideOf(line, combat), head: line, results: [] };
    t.blocks.push(cur);
  }
  return turns.filter((t) => t.blocks.length);
}

function chipify(text: string): (HTMLElement | string)[] {
  const out: (HTMLElement | string)[] = [];
  let rest = text;
  // Palabras clave visibles como chips
  const keys: [RegExp, string][] = [
    [/¡eficaz!/i, 'k-eff'],
    [/\(resiste\)/i, 'k-res'],
    [/\(crítico\)|¡crítico!/i, 'k-crit'],
    [/— (derrotado|cae)/, 'k-down'],
    [new RegExp(`\\b(${STATUS_WORDS.join('|')})\\b`, 'i'), 'k-status'],
  ];
  for (let guard = 0; guard < 8 && rest; guard++) {
    let best: { i: number; len: number; cls: string; txt: string } | null = null;
    for (const [re, cls] of keys) {
      const mm = rest.match(re);
      if (mm && mm.index !== undefined && (!best || mm.index < best.i)) best = { i: mm.index, len: mm[0].length, cls, txt: mm[0] };
    }
    if (!best) break;
    if (best.i) out.push(rest.slice(0, best.i));
    const label = best.cls === 'k-down' ? '✝ cae' : best.cls === 'k-crit' ? '¡CRÍTICO!' : best.cls === 'k-eff' ? '¡EFICAZ!' : best.cls === 'k-res' ? 'resiste' : best.txt;
    out.push(h('span', { class: `chip-k ${best.cls}` }, label));
    rest = rest.slice(best.i + best.len);
  }
  if (rest) out.push(rest);
  return out;
}

function resultLine(line: string, combat: CombatState): HTMLElement {
  const m = line.match(DMG_RE);
  if (m) {
    const target = m[3];
    const ally = combat.allies.some((a) => a.name === target);
    const icon = m[1]?.trim();
    return h('div', { class: `fr ${ally ? 'to-ally' : 'to-enemy'}` },
      h('span', { class: `num${m[1] === '💥 ' || m[4] ? ' crit' : ''}` }, `${icon && icon !== '💥' ? `${icon} ` : ''}−${m[2]}`),
      h('span', { class: 'tgt' }, `→ ${target}`),
      ...(m[4] ? [h('span', { class: 'chip-k k-crit' }, '¡CRÍTICO!')] : m[1] === '💥 ' ? [h('span', { class: 'chip-k k-crit' }, '¡CRÍTICO!')] : []),
      ...(m[5] ? [h('span', { class: `chip-k ${m[5].includes('eficaz') ? 'k-eff' : 'k-res'}` }, m[5].includes('eficaz') ? '¡EFICAZ!' : 'resiste')] : []),
      ...(m[6] ? [h('span', { class: 'chip-k k-down' }, '✝ cae')] : []));
  }
  const heal = line.match(HEAL_RE);
  if (heal) return h('div', { class: 'fr heal' }, h('span', { class: 'num heal' }, `+${heal[1]}`), h('span', {}, ...chipify(line.replace(HEAL_RE, '').trim())));
  if (/esquiva/.test(line)) return h('div', { class: 'fr miss' }, h('span', { class: 'chip-k k-miss' }, 'FALLO'), h('span', {}, line));
  return h('div', { class: 'fr' }, ...chipify(line));
}

function blockTotals(b: Block, combat: CombatState): number {
  let n = 0;
  for (const r of [b.head, ...b.results]) {
    const m = r.match(DMG_RE);
    if (m && !combat.allies.some((a) => a.name === m[3]) === (b.side !== 'enemy')) n += Number(m[2]);
  }
  return n;
}

const SIDE_LABEL: Record<Side, string> = { player: 'Tú', ally: 'Tu grupo', enemy: 'Enemigo', system: 'Sistema' };

function blockEl(b: Block, combat: CombatState): HTMLElement {
  const headRes = DMG_RE.test(b.head);
  if (compact) {
    const tot = blockTotals(b, combat);
    return h('div', { class: `fb ${b.side}` },
      h('span', { class: 'who' }, SIDE_LABEL[b.side]),
      h('span', { class: 'what' }, ...chipify(b.head.replace(/\.$/, ''))),
      tot ? h('span', { class: `num ${b.side === 'enemy' ? 'to-ally' : ''}` }, `−${tot}`) : null);
  }
  return h('div', { class: `fb ${b.side}` },
    h('div', { class: 'fb-head' }, h('span', { class: 'who' }, SIDE_LABEL[b.side]), headRes ? resultLine(b.head, combat) : h('span', { class: 'what' }, ...chipify(b.head))),
    ...b.results.map((r) => resultLine(r, combat)));
}

/** Resumen de la última ronda: daño hecho y recibido. */
function roundSummary(t: Turn, combat: CombatState): HTMLElement | null {
  let dealt = 0;
  let taken = 0;
  for (const b of t.blocks) {
    for (const r of [b.head, ...b.results]) {
      const m = r.match(DMG_RE);
      if (!m) continue;
      if (combat.allies.some((a) => a.name === m[3])) taken += Number(m[2]);
      else dealt += Number(m[2]);
    }
  }
  if (!dealt && !taken) return null;
  return h('div', { class: 'round-sum' }, h('span', { class: 'dealt' }, `⚔ Haces ${dealt}`), h('span', { class: 'taken' }, `🩸 Recibes ${taken}`));
}

export function combatFeed(combat: CombatState, rerender: () => void, full = false): HTMLElement {
  const turns = parseFeed(combat).slice(full ? -6 : -4);
  const last = turns[turns.length - 1];
  const body = h('div', { class: 'feed-body' },
    ...turns.map((t) => h('div', { class: 'feed-turn' },
      h('div', { class: 'feed-turn-head' }, `Turno ${t.n}`),
      ...t.blocks.map((b) => blockEl(b, combat)))));
  const el = h('div', { class: `combat-feed${full ? ' full' : ''}` },
    h('div', { class: 'feed-top' },
      last ? roundSummary(last, combat) : null,
      h('button', { class: 'feed-toggle', type: 'button', onclick: () => { compact = !compact; rerender(); } }, compact ? 'Detallado' : 'Resumido')),
    body);
  // Siempre pegado al último turno.
  requestAnimationFrame(() => { body.scrollTop = body.scrollHeight; });
  return el;
}
