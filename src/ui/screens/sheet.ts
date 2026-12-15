import { h } from '../dom';
import { panel, btn, bar, affinityChip, characterPortrait, playerPortrait } from '../components';
import { STAT_NAMES, totalStats, expToNext, RANK_EXAM_LEVEL } from '../../core/player';
import { STAT_KEYS } from '../../core/types';
import { SKILLS } from '../../data/skills';
import { CLASSES, classTiers } from '../../data/classes';
import { AFFINITIES, MASTERY_THRESHOLD, awakeningFor } from '../../data/affinities';
import { IDENTITY, weaknessesOf } from '../../data/elements';
import { SHADOW_RANKS, SUMMONS, shadowRank } from '../../data/enemies';
import { MAX_SKILLS, type Game } from '../../core/game';
import { AFFINITY_DOMAIN, AFFINITY_PASSIVES, STAT_PERKS, WEAPON_EXPERTISE, WEAPON_GROUPS, activePerks, skillMasteryLevel, weaponExpertise } from '../../data/progression';
import { skillCostFor } from '../../core/game';
import type { App } from '../app';
import { FUSIONS, FUSION_BY_ID } from '../../data/fusions';
import { BLESSING_BY_ID, BOND_BLESS, BOND_DUO } from '../../data/blessings';
import { CHARACTERS } from '../../data/characters';
import { hunterSprite, shadowSprite, hasShadowSprite } from '../pixel-art';
import { TRAITS } from '../../data/stress';

const STANCE_LABEL = { equilibrado: '⚖ Equilibrado', agresivo: '⚔ Agresivo', defensivo: '🛡 Defensivo', apoyo: '✚ Apoyo' } as const;
const STANCE_TEXT = {
  equilibrado: 'Sin modificadores.',
  agresivo: '+25 % de daño, −30 % de defensa.',
  defensivo: 'Provoca al empezar y +50 % de defensa, −15 % de daño.',
  apoyo: 'Cura al más herido cuando hace falta, −20 % de daño.',
} as const;

export function sheetScreen(app: App, g: Game): HTMLElement {
  const p = g.p;
  const d = g.d;
  const st = totalStats(p);
  const cls = p.classId ? CLASSES[p.classId] : null;
  const aw = p.awakening ? awakeningFor(p.awakening.affinity, p.awakening.faction) : null;

  const stats = h('div', { class: 'stat-grid' });
  for (const k of STAT_KEYS) {
    const diff = st[k] - p.stats[k];
    stats.append(h('div', { class: 'stat-cell' }, h('span', { class: 'stat-key' }, STAT_NAMES[k]), h('span', { class: 'stat-val' }, String(st[k]), diff ? h('small', { class: diff > 0 ? 'up' : 'down' }, ` ${diff > 0 ? '+' : ''}${diff}`) : null)));
  }
  const derivedGrid = h('div', { class: 'stat-grid' },
    ...[['ATQ', d.atk], ['MAG', d.mag], ['DEF', d.def], ['Crítico', `${Math.round(d.crit)} %`], ['Evasión', `${Math.round(d.evasion)} %`], ['Velocidad', d.agi]]
      .map(([k, v]) => h('div', { class: 'stat-cell' }, h('span', { class: 'stat-key' }, String(k)), h('span', { class: 'stat-val' }, String(typeof v === 'number' ? Math.round(v) : v)))));

  const mastery = h('div', { class: 'list' },
    h('p', { class: 'note' }, `Innata (${AFFINITIES[p.primaryAffinity].name}) · ${AFFINITY_PASSIVES[p.primaryAffinity].name}: ${AFFINITY_PASSIVES[p.primaryAffinity].desc}`),
    ...p.affinities.map((a) => {
      const m = p.mastery[a] ?? 0;
      const tier = [...AFFINITY_DOMAIN].reverse().find((t) => m >= t.at);
      const next = AFFINITY_DOMAIN.find((t) => m < t.at);
      return h('div', { class: 'mastery-row' }, affinityChip(a), bar(m, MASTERY_THRESHOLD, 'exp', `Dominio ${Math.min(MASTERY_THRESHOLD, m)}/${MASTERY_THRESHOLD}`),
        h('small', { class: 'note' }, `${tier ? `✓ ${tier.text}` : ''}${next ? `${tier ? ' · ' : ''}a ${next.at}: ${next.text}` : ''}`));
    }));
  const have = new Set(activePerks(st).map((x) => x.id));
  const perks = h('ul', { class: 'summary perk-list' }, ...STAT_PERKS.map((pk) => h('li', { class: have.has(pk.id) ? '' : 'locked' },
    `${have.has(pk.id) ? '✓' : '🔒'} ${pk.name} (${Object.entries(pk.req).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(' + ')}): ${pk.desc}`)));
  const wk = p.weaponKills ?? {};
  const weapons = Object.keys(WEAPON_GROUPS).filter((k) => wk[k]).map((k) => {
    const ex = weaponExpertise(wk[k]);
    const next = WEAPON_EXPERTISE.find((t) => wk[k] < t.at);
    return h('li', {}, `${WEAPON_GROUPS[k].name}: ${wk[k]} bajas${ex ? ` · ${ex.title} (+${Math.round((ex.dmg - 1) * 100)} % daño, +${ex.crit} % crítico)` : ''}${next ? ` · ${next.title} a las ${next.at}` : ''}`);
  });

  const skills = h('div', { class: 'list' }, ...p.skills.map((id) => {
    const s = SKILLS[id];
    if (!s) return null;
    return h('div', { class: 'skill-row' },
      h('div', { class: 'item-main' }, h('span', { class: 'item-name' }, s.name, skillCostFor(p, id) ? h('small', {}, ` ◆${skillCostFor(p, id)}`) : null, id !== 'atacar' ? h('small', { class: 'skill-lvl' }, ` ${'★'.repeat(skillMasteryLevel(p.skillUses?.[id] ?? 0)) || '☆'} ${p.skillUses?.[id] ?? 0} usos`) : null), h('span', { class: 'item-desc' }, s.desc)),
      id !== 'atacar' && p.skills.length > 1
        ? h('button', { class: 'mini-btn', onclick: () => { if (confirm(`¿Olvidar ${s.name}?`)) app.act((gg) => { gg.p.skills = gg.p.skills.filter((x) => x !== id); }); } }, 'Olvidar')
        : null);
  }));

  const comps = g.run.companions.map((c) => h('div', { class: 'companion-row' },
    c.characterId ? characterPortrait(c.characterId, 40) : h('div', { class: 'ally-icon' }, CLASSES[c.classId]?.icon ?? '🧑'),
    h('div', { class: 'item-main' },
      h('span', { class: 'item-name' }, `${c.name} · ${CLASSES[c.classId]?.name ?? ''} ${c.rank}`),
      h('span', { class: 'item-desc' }, `Nv.${c.level} · ❤ ${c.hp}/${c.maxHp} · sueldo ${c.wage}/día${c.daysLeft != null ? ` · ${c.daysLeft} días` : ''}`),
      c.injured ? h('span', { class: 'item-desc warn' }, `🤕 Herido grave: ${c.injured} ${c.injured === 1 ? 'día' : 'días'} de baja`) : null,
      c.downs ? h('span', { class: 'item-desc' }, `Caídas en esta run: ${c.downs} (riesgo de no levantarse: ${Math.min(90, c.downs * 25)} %)`) : null,
      bar(c.loyalty, 100, 'loyal', `Lealtad ${Math.round(c.loyalty)}`),
      h('div', { class: 'chip-row' },
        ...(['equilibrado', 'agresivo', 'defensivo', 'apoyo'] as const).map((st) => h('button', {
          class: `chip${(c.stance ?? 'equilibrado') === st ? ' selected' : ''}`, title: STANCE_TEXT[st],
          onclick: () => app.act((gg) => gg.setStance(c.uid, st)),
        }, STANCE_LABEL[st]))),
      h('div', { class: 'row' },
        btn('🧪 Poción', () => app.act((gg) => { gg.potionCompanion(c.uid); }), { variant: 'ghost', disabled: !!c.injured || c.hp >= c.maxHp || !['pocion_s', 'pocion_m', 'pocion_l'].some((x) => g.countItem(x) > 0) }),
        g.run.phase === 'day' && (c.injured || c.hp < c.maxHp) ? btn(`🏥 Hospital (${g.hospitalCost(c)})`, () => app.act((gg) => { gg.hospital(c.uid); }), { variant: 'ghost', disabled: g.p.gold < g.hospitalCost(c) }) : null))));

  const nextExam = (['D', 'C', 'B', 'A', 'S'] as const).find((r) => RANK_EXAM_LEVEL[r] > 0 && 'EDCBAS'.indexOf(r) === 'EDCBAS'.indexOf(p.rank) + 1);

  return h('main', { class: 'screen screen-top' },
    h('div', { class: 'overlay-head' }, h('h1', {}, '👤 Estado'), btn('✕', () => app.close(), { variant: 'ghost' })),
    h('div', { class: 'sheet-id' }, playerPortrait(p.portrait, 72), hunterSprite(p.look, 2, 'idle sheet-sprite'), h('div', {},
      h('div', { class: 'hud-name' }, p.name, h('span', { class: `rank-badge rank-${p.rank}` }, p.rank)),
      h('div', { class: 'hud-sub' }, `Nivel ${p.level} · EXP ${p.exp}/${expToNext(p.level)}`),
      h('div', { class: 'hud-sub' }, cls ? `${cls.icon} ${cls.name}` : 'Sin clase (cambio de clase al nivel 10)'),
      nextExam ? h('div', { class: 'hud-sub' }, `Examen a rango ${nextExam}: nivel ${RANK_EXAM_LEVEL[nextExam]}`) : null)),
    cls?.passiveText ? panel('Pasivas de clase', h('p', {}, `Nv 10 · ${cls.passiveText}`), ...classTiers(p.classId).map((t) => h('p', { class: p.level >= t.level ? '' : 'note' }, `Nv ${t.level} · ${t.name}: ${t.text}${p.level >= t.level ? '' : ' (bloqueada)'}`))) : null,
    panel('Tu afinidad en combate', h('p', {}, `${AFFINITIES[p.primaryAffinity].icon} Fuerte en ${IDENTITY[p.primaryAffinity].strong}.`), h('p', {}, `Débil: ${IDENTITY[p.primaryAffinity].weak}. Te vence ${weaknessesOf(p.primaryAffinity).map((w) => `${AFFINITIES[w].icon} ${AFFINITIES[w].name}`).join(', ')}.`)),
    p.shadows.length ? panel(`Ejército de sombras (${p.shadows.length})`, ...p.shadows.map((sid) => {
      const xp = p.shadowXp?.[sid] ?? 0;
      const r = shadowRank(xp);
      const next = SHADOW_RANKS[r + 1];
      return h('div', { class: 'companion-row' }, hasShadowSprite(sid) ? shadowSprite(sid, 1.5, 'idle') : h('div', { class: 'ally-icon' }, SUMMONS[sid]?.icon ?? '🌑'),
        h('div', { class: 'item-main' }, h('span', { class: 'item-name' }, `${SUMMONS[sid]?.name ?? sid} · ${SHADOW_RANKS[r].name}`),
          next ? bar(xp - SHADOW_RANKS[r].xp, next.xp - SHADOW_RANKS[r].xp, 'exp', `${xp}/${next.xp} para ${next.name}`) : h('span', { class: 'item-desc' }, 'Rango máximo: ataca dos veces')));
    })) : null,
    p.sacrifice ? panel('Sacrificio', h('p', {}, `Bendición de ${CLASSES[p.sacrifice]?.name ?? p.sacrifice}: +15 % de daño, puntos de despertar al subir de nivel. Ya no puedes despertar.`)) : null,
    p.stardust ? panel('Polvo estelar', h('p', {}, `Consumido ${p.stardust} ${p.stardust === 1 ? 'vez' : 'veces'}: +${p.stardust * 6} % de daño, −${Math.min(40, p.stardust * 5)} % de vida máxima.`)) : null,
    aw ? panel(`👑 ${aw.title}`, h('p', {}, aw.passive)) : null,
    panel('Atributos', stats),
    panel('Combate', h('p', { class: 'note' }, `❤ ${d.maxHp} · ◆ ${d.maxMp}`), derivedGrid),
    panel('Afinidades', mastery),
    panel('Umbrales de atributos', perks),
    weapons.length ? panel('Dominio de armas', h('ul', { class: 'summary' }, ...weapons)) : panel('Dominio de armas', h('p', { class: 'note' }, `Derrota enemigos con un tipo de arma: a las ${WEAPON_EXPERTISE[0].at} y ${WEAPON_EXPERTISE[1].at} bajas ganas daño y crítico con ese tipo.`)),
    p.tempMods.length ? panel('Efectos temporales', h('ul', { class: 'summary' }, ...p.tempMods.map((m) => h('li', {}, `${m.reason}: ${m.amount > 0 ? '+' : ''}${m.amount} ${STAT_NAMES[m.stat]} (${m.days} días)`)))) : null,
    panel(`Habilidades (${p.skills.length}/${MAX_SKILLS})`, skills),
    fusionPanel(app, g),
    comps.length ? panel('Compañeros', ...comps) : null,
    (p.blessings ?? []).length ? panel('✦ Bendiciones', ...(p.blessings ?? []).map((id) => BLESSING_BY_ID[id] ? h('p', {}, h('strong', {}, `${BLESSING_BY_ID[id].duo ? '✦✦' : '✦'} ${BLESSING_BY_ID[id].name}`), ` · ${BLESSING_BY_ID[id].desc}`) : null)) : null,
    Object.keys(g.run.bonds ?? {}).length ? panel('🤝 Relaciones', h('p', { class: 'note' }, `Con ${BOND_BLESS} de relación un personaje puede bendecirte; con ${BOND_DUO} con dos a la vez, una bendición doble. Sube conociéndolos, en misiones y yendo con ellos.`),
      ...Object.entries(g.run.bonds ?? {}).sort((a, b) => b[1] - a[1]).map(([cid, v]) => h('div', { class: 'bond-row' }, h('span', {}, CHARACTERS[cid]?.name ?? cid), bar(v, 100, v >= BOND_DUO ? 'exp' : v >= BOND_BLESS ? 'mp' : 'loyal', `${v}`)))) : null,
    (g.run.stress ?? 0) > 0 || (p.traits ?? []).length ? panel('😰 Estrés', bar(g.run.stress ?? 0, 100, 'hp', `${g.run.stress ?? 0}/100`), h('p', { class: 'note' }, 'Sube en portales difíciles, al caer compañeros y al huir. A 100 sufres una crisis (o una virtud). Baja descansando y en la ciudad.'), ...(p.traits ?? []).map((t) => h('p', {}, TRAITS[t] ? `${TRAITS[t].good ? '🌟' : '💢'} ${TRAITS[t].name}: ${TRAITS[t].desc}` : t))) : null,
  );
  void AFFINITIES;
}

/** Fusiones de técnicas: las disponibles se hacen aquí cuando quieras (también se ofrecen tras los combates). */
function fusionPanel(app: App, g: Game): HTMLElement | null {
  const p = g.p;
  const avail = g.availableFusions();
  const known = FUSIONS.filter((f) => g.meta.recipes.includes(f.id) && !avail.includes(f.id) && !p.skills.includes(f.result));
  const name = (id: string) => SKILLS[id]?.name ?? id;
  return panel('🧪 Fusiones de técnicas',
    h('p', { class: 'note' }, 'Dos técnicas que tengas pueden fundirse en una más fuerte y liberar un hueco. Se desbloquea al usar una de ellas en combate (maestría 1) o si ya conoces la receta. Tras cada combate el sistema te las ofrece; si dices «ahora no», las tienes aquí.'),
    ...(avail.length
      ? avail.map((id) => { const f = FUSION_BY_ID[id]; return btn(`${name(f.a)} + ${name(f.b)} → ${name(f.result)}`, () => app.act((gg) => { gg.fuseSkills(id); }), { hint: SKILLS[f.result]?.desc }); })
      : [h('p', { class: 'note' }, 'Ahora mismo no tienes ninguna fusión lista. Usa en combate técnicas distintas: cuando dos resuenen, aparecerá aquí (y en combate verás «🧪 Esta técnica resuena con…»).')]),
    known.length ? h('details', {}, h('summary', {}, `Recetas conocidas (${known.length})`), h('ul', { class: 'summary' }, ...known.map((f) => h('li', { class: 'note' }, `${name(f.a)} + ${name(f.b)} → ${name(f.result)}${p.skills.includes(f.a) || p.skills.includes(f.b) ? ' · te falta una' : ''}`)))) : null,
  );
}
