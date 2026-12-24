// Modo historia: lista de capítulos, diálogos, descansos, reparto de puntos y cierre.
import { h } from '../dom';
import { btn, panel, playerPortrait } from '../components';
import { hunterSprite } from '../pixel-art';
import { drawnBox, hasDrawn, hunterBox } from '../../art/drawn-sprites';
import { faceUrl, storyBackground } from '../../art/story-art';
import { CHAPTERS, POINTS_PER_LEVEL, advance, beginFight, chapterOf, choose, defaultHero, leave, linesOf, nodeOf, say, spendPoint, storyOf, visit, type Hero } from '../../story/engine';
import { cast, type CastId } from '../../story/cast';
import type { Chapter, Line } from '../../story/types';
import { ADRI_PORTRAIT } from '../../data/art';
import { identityPanels } from './creation';
import { STAT_NAMES } from '../../core/player';
import { STAT_KEYS, type StoryState } from '../../core/types';
import type { Game } from '../../core/game';
import type { App } from '../app';
import { sfx } from '../audio';
import { haptic } from '../haptics';

const pct = (n: number) => `${n.toFixed(1).replace('.', ',')} %`;
const DIFF: Record<StoryState['diff'], { name: string; hint: string }> = {
  normal: { name: 'Normal', hint: 'Combates con riesgo' },
  historia: { name: 'Historia', hint: 'Combates suaves, para leer' },
};

let diff: StoryState['diff'] = 'normal';
/** Capítulo elegido y protagonista en preparación (pantalla «Tu cazador»). */
let setup: { chapter: Chapter; hero: Hero } | null = null;

/** Lo último que eligió el jugador: el final del capítulo anterior, o la partida a medias. */
function lastHero(app: App, c: Chapter): Hero {
  const p = (c.after ? app.ends[c.after]?.player : undefined) ?? app.ends[c.id]?.player ?? app.tale?.p;
  return p?.look ? { name: p.name, portrait: p.portrait, look: { ...p.look } } : defaultHero();
}

function heroScreen(app: App): HTMLElement {
  const { chapter, hero } = setup!;
  const from = chapter.after ? app.ends[chapter.after] : undefined;
  return h('main', { class: 'screen screen-top' },
    h('div', { class: 'overlay-head' }, h('h1', {}, 'Tu cazador'), btn('✕', () => { setup = null; app.render(); }, { variant: 'ghost' })),
    h('p', { class: 'note' }, 'El protagonista se llama Adri, pero puedes ponerle tu nombre y tu aspecto. Los diálogos lo tendrán en cuenta.'),
    chapter.after ? h('p', { class: 'note' }, from
      ? `Continúas donde acabó el capítulo ${chapter.n - 1}: nivel ${from.player.level}, sincronización ${pct(from.story.sync)} y tus decisiones.`
      : `No has terminado el capítulo ${chapter.n - 1}: empezarás con un cazador ya preparado, sin tus decisiones.`) : null,
    ...identityPanels(hero, () => app.render(), [ADRI_PORTRAIT]),
    h('div', { class: 'row' },
      btn('Como en la historia', () => { Object.assign(hero, defaultHero()); sfx.click(); app.render(); }, { variant: 'ghost', hint: 'Adri, tal cual' }),
      btn('Empezar', () => { setup = null; sfx.select(); app.startStory(chapter.id, diff, hero); }, { hint: `Capítulo ${chapter.n}` })));
}

export function chaptersScreen(app: App): HTMLElement {
  if (setup) return heroScreen(app);
  const cur = app.tale?.run.story;
  const open = cur && !cur.done ? cur : null;
  const start = (c: Chapter) => {
    if (open && !confirm('Perderás el avance del capítulo a medias. ¿Empezar de nuevo?')) return;
    sfx.select();
    setup = { chapter: c, hero: lastHero(app, c) };
    app.render();
  };
  return h('main', { class: 'screen screen-top' },
    h('div', { class: 'overlay-head' }, h('h1', {}, '📖 Historia'), btn('✕', () => app.go('title'), { variant: 'ghost' })),
    h('p', { class: 'note' }, 'Una historia en Barcelona, capítulo a capítulo. Es independiente de tu partida normal, y perder un combate solo te hace repetirlo.'),
    open ? panel('A medias',
      h('p', {}, `Capítulo ${chapterOf(open).n} · ${chapterOf(open).title}`),
      btn('Continuar', () => { sfx.select(); app.enterStory(); }, { hint: DIFF[open.diff].name })) : null,
    panel('Dificultad', h('div', { class: 'chip-row' }, ...(['normal', 'historia'] as const).map((d) => h('button', {
      class: `chip${diff === d ? ' selected' : ''}`, 'aria-pressed': String(diff === d), onclick: () => { diff = d; sfx.click(); app.render(); },
    }, DIFF[d].name))), h('p', { class: 'note' }, `${DIFF[diff].hint}. Se puede cambiar si pierdes un combate.`)),
    ...CHAPTERS.map((c) => {
      const end = app.ends[c.id];
      return panel(`Capítulo ${c.n}`,
        h('p', {}, h('strong', {}, c.title)),
        h('p', { class: 'note' }, c.desc),
        end ? h('p', { class: 'note' }, `✓ Completado · nivel ${end.player.level} · sincronización ${pct(end.story.sync)}`) : null,
        btn(end ? 'Repetir' : 'Empezar', () => start(c), { variant: open || end ? 'ghost' : 'primary' }));
    }),
    h('p', { class: 'note center' }, 'Más capítulos en camino.'),
  );
}

function head(app: App, g: Game): HTMLElement {
  const s = storyOf(g);
  return h('div', { class: 'story-head' },
    h('span', {}, `Capítulo ${chapterOf(s).n}`),
    s.sync ? h('span', { class: 'story-sync', title: 'Sincronización con el Sistema' }, `⟁ ${pct(s.sync)}`) : null,
    h('button', { class: 'mini-btn', type: 'button', onclick: () => app.leaveStory() }, 'Salir'));
}

function backdrop(s: StoryState, ...children: (Node | null)[]): HTMLElement {
  return h('div', { class: 'story-stage' }, storyBackground(s.bg, 'story-bg'), ...children);
}

/** Quién habla, a media figura. El protagonista va a la izquierda; los demás, a la derecha. */
function figure(g: Game, id: CastId, mood: number, quiet: boolean): HTMLElement {
  const hero = id === 'adri';
  const cls = `story-fig${hero ? ' left' : ''}${quiet ? ' quiet' : ''}`;
  if (hero && g.p.portrait !== ADRI_PORTRAIT) return h('div', { class: `${cls} card` }, playerPortrait(g.p.portrait, 132));
  const src = faceUrl(id, mood);
  if (src) return h('div', { class: `${cls} face` }, h('img', { src, alt: '', draggable: 'false' }));
  return h('div', { class: cls }, hunterSprite(hero ? g.p.look ?? cast(id).look : cast(id).look, 7, 'idle'));
}

/** Figura pequeña de cuerpo entero (grupo antes de un combate y en los descansos). */
function standing(g: Game, id: CastId): HTMLElement {
  const c = cast(id);
  if (id !== 'adri' && c.sprite && hasDrawn(c.sprite)) return h('div', { class: 'poses' }, drawnBox(c.sprite, 'right')!);
  const look = id === 'adri' ? g.p.look ?? c.look : c.look;
  const cls = c.fighter?.cls;
  const weapon = id === 'adri' ? g.p.equipment.arma?.baseId : cls === 'mago' || cls === 'sanador' ? 'baculo' : undefined;
  const box = hunterBox(look, weapon);
  return box ? h('div', { class: 'poses' }, box) : hunterSprite(look, 4, 'idle');
}

const party = (g: Game, ids: CastId[]) => {
  // La gente de casa no va en guardia: se dibuja a media figura.
  const home = ids.filter((id) => id !== 'adri' && !cast(id).fighter);
  if (home.length) return h('div', { class: 'story-party home' }, ...home.map((id) => h('img', { src: faceUrl(id) ?? '', alt: cast(id).name, draggable: 'false' })));
  return h('div', { class: `story-party${ids.length > 3 ? ' many' : ''}` }, ...ids.map((id) => standing(g, id)));
};

/** Carga por adelantado los retratos de la escena para que no parpadeen al cambiar de línea. */
function preload(lines: Line[]): void {
  const urls = new Set(lines.flatMap((l) => (l.who && l.who !== 'sis' ? [faceUrl(l.who, l.m)] : [])));
  for (const u of urls) if (u) new Image().src = u;
}

function lineEl(g: Game, l: Line, old: boolean): HTMLElement {
  const text = say(g, l.text);
  const cls = `story-line${old ? ' old' : ''}`;
  if (l.who === 'sis') return h('div', { class: `${cls} sis` }, ...text.split('\n').map((t) => h('div', {}, t)));
  if (!l.who) return h('p', { class: `${cls} narr` }, text);
  const c = cast(l.who);
  return h('p', { class: cls }, h('strong', { style: `color:${c.color}` }, l.who === 'adri' ? g.p.name : c.name), h('span', {}, `—${text}`));
}

export function storyScreen(app: App, g: Game): HTMLElement {
  const s = storyOf(g);
  const n = nodeOf(g);
  switch (n.t) {
    case 'talk': {
      const lines = linesOf(g);
      const i = Math.min(s.line, lines.length - 1);
      const l = lines[i];
      const end = i >= lines.length - 1;
      // El último que ha hablado sigue en escena (apagado) mientras narra el texto o la consola.
      const last = lines.slice(0, i + 1).reverse().find((x) => x.who && x.who !== 'sis');
      const who = last?.who && last.who !== 'sis' ? last.who : null;
      if (i === 0) preload(lines);
      const next = () => {
        if (end && n.choices) return;
        sfx.click();
        app.act((gg) => advance(gg));
      };
      return h('main', { class: 'screen story' },
        head(app, g),
        backdrop(s, who ? figure(g, who, last?.m ?? 0, l.who !== who) : null),
        h('div', { class: 'story-box', onclick: next },
          ...lines.slice(Math.max(0, i - 2), i).map((x) => lineEl(g, x, true)),
          h('div', { 'aria-live': 'polite' }, lineEl(g, l, false))),
        end && n.choices
          ? h('div', { class: 'story-choices' }, ...n.choices.map((c) => btn(say(g, c.label), () => { sfx.select(); haptic('light'); app.act((gg) => choose(gg, c)); }, { hint: c.hint && say(g, c.hint) })))
          : h('div', { class: 'story-nav' },
            btn('Continuar', next),
            btn('⏩', () => { sfx.click(); app.act((gg) => advance(gg, true)); }, { variant: 'ghost', hint: 'Saltar escena' })));
    }
    case 'fight': {
      const allies = n.allies(s);
      const retry = s.tries > 0;
      return h('main', { class: 'screen story' },
        head(app, g),
        backdrop(s, party(g, ['adri', ...allies])),
        panel(retry ? 'Has caído' : 'Combate',
          h('p', {}, h('strong', {}, n.title)),
          h('p', { class: 'note' }, retry ? 'El combate vuelve a empezar tal y como llegaste.' : allies.length ? `Contigo: ${allies.map((id) => cast(id).name).join(', ').replace(/, ([^,]*)$/, ' y $1')}.` : 'Estás solo.'),
          h('p', { class: 'note' }, `💡 ${say(g, n.tip)}`)),
        btn(retry ? 'Repetir combate' : 'Luchar', () => { sfx.select(); haptic('medium'); app.act((gg) => beginFight(gg)); }),
        retry && s.diff === 'normal'
          ? btn('Pasar a dificultad Historia', () => { sfx.click(); app.act((gg) => { storyOf(gg).diff = 'historia'; }); }, { variant: 'ghost', hint: 'Enemigos más débiles' })
          : null,
        h('div', { class: 'row' }, btn('🎒 Equipo', () => app.open('inventory'), { variant: 'ghost' }), btn('👤 Estado', () => app.open('sheet'), { variant: 'ghost' })));
    }
    case 'stats':
      return h('main', { class: 'screen story' },
        head(app, g),
        pointsPanel(app, g, say(g, n.text)),
        btn(s.points ? 'Guardar el resto y seguir' : 'Continuar', () => { sfx.select(); app.act((gg) => leave(gg)); }, { variant: s.points ? 'ghost' : 'primary' }));
    case 'rest':
      return h('main', { class: 'screen screen-top story' },
        head(app, g),
        backdrop(s, party(g, ['adri', ...(n.party ?? [])])),
        h('p', {}, say(g, n.text)),
        h('div', { class: 'story-choices' }, ...n.topics.map((t) => btn(s.seen.includes(t.to) ? `✓ ${t.label}` : t.label,
          () => { sfx.select(); app.act((gg) => visit(gg, t.to)); }, { variant: s.seen.includes(t.to) ? 'ghost' : 'primary', hint: s.seen.includes(t.to) ? 'Ya habéis hablado' : t.hint, disabled: s.seen.includes(t.to) }))),
        s.points ? pointsPanel(app, g, `${POINTS_PER_LEVEL} puntos por nivel. Lo que no repartas se guarda.`) : null,
        h('div', { class: 'row' }, btn('🎒 Equipo', () => app.open('inventory'), { variant: 'ghost' }), btn('👤 Estado', () => app.open('sheet'), { variant: 'ghost' })),
        btn(n.nextLabel, () => { sfx.select(); app.act((gg) => leave(gg)); }));
    case 'end':
      return h('main', { class: 'screen story' },
        h('h1', { class: 'story-end-title' }, 'FIN DEL CAPÍTULO ' + chapterOf(s).n),
        ...n.text.map((t) => h('p', { class: 'center' }, say(g, t))),
        panel(`Cómo ha quedado ${g.p.name}`,
          h('ul', { class: 'summary' },
            h('li', {}, `Nivel ${g.p.level} · sincronización ${pct(s.sync)}`),
            s.points ? h('li', {}, `${s.points} puntos guardados para el próximo capítulo`) : null,
            ...chapterOf(s).recap(s).map((t) => h('li', {}, say(g, t))),
            h('li', {}, s.losses ? `Combates repetidos: ${s.losses}` : 'Sin repetir ningún combate'))),
        btn('Volver a los capítulos', () => { sfx.select(); app.leaveStory(); }));
  }
}

function pointsPanel(app: App, g: Game, text: string): HTMLElement {
  const s = storyOf(g);
  const d = g.d;
  return panel(`Puntos por repartir: ${s.points}`,
    h('p', { class: 'note' }, text),
    h('div', { class: 'stat-grid' }, ...STAT_KEYS.map((k) => h('button', {
      class: 'stat-cell story-stat', type: 'button', disabled: !s.points, 'data-focus': `st-${k}`, 'aria-label': `Subir ${STAT_NAMES[k]}, ahora ${g.p.stats[k]}`,
      onclick: () => { sfx.click(); app.act((gg) => spendPoint(gg, k)); },
    }, h('span', { class: 'stat-key' }, STAT_NAMES[k]), h('span', { class: 'stat-val' }, String(g.p.stats[k]), s.points ? h('small', { class: 'up' }, ' +') : null)))),
    h('p', { class: 'note' }, `❤ ${d.maxHp} · ◆ ${d.maxMp} · ATQ ${d.atk} · MAG ${d.mag} · Crítico ${Math.round(d.crit)} %`));
}
