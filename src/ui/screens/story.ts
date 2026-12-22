// Modo historia: lista de capítulos, diálogos, descansos, reparto de puntos y cierre.
import { h } from '../dom';
import { btn, panel } from '../components';
import { hunterSprite } from '../pixel-art';
import { battleBackgroundPng } from '../../art/backgrounds';
import { CHAPTERS, POINTS_PER_LEVEL, advance, beginFight, chapterOf, choose, leave, linesOf, nodeOf, spendPoint, storyOf, visit } from '../../story/engine';
import { CAST, cast, type CastId } from '../../story/cast';
import type { Line } from '../../story/types';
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

export function chaptersScreen(app: App): HTMLElement {
  const cur = app.tale?.run.story;
  const open = cur && !cur.done ? cur : null;
  const start = (id: string) => {
    if (open && !confirm('Perderás el avance del capítulo a medias. ¿Empezar de nuevo?')) return;
    sfx.select();
    app.startStory(id, diff);
  };
  return h('main', { class: 'screen screen-top' },
    h('div', { class: 'overlay-head' }, h('h1', {}, '📖 Historia'), btn('✕', () => app.go('title'), { variant: 'ghost' })),
    h('p', { class: 'note' }, 'La historia de Adri, capítulo a capítulo. Es independiente de tu partida normal, y perder un combate solo te hace repetirlo.'),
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
        btn(end ? 'Repetir' : 'Empezar', () => start(c.id), { variant: open || end ? 'ghost' : 'primary' }));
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
  return h('div', { class: 'story-stage' }, h('img', { class: 'story-bg', src: battleBackgroundPng(s.bg), alt: '', draggable: 'false' }), ...children);
}

function figure(id: CastId, quiet: boolean): HTMLElement {
  return h('div', { class: `story-fig${id === 'adri' ? ' left' : ''}${quiet ? ' quiet' : ''}` }, hunterSprite(cast(id).look, 7, 'idle'));
}

function lineEl(l: Line, old: boolean): HTMLElement {
  const cls = `story-line${old ? ' old' : ''}`;
  if (l.who === 'sis') return h('div', { class: `${cls} sis` }, ...l.text.split('\n').map((t) => h('div', {}, t)));
  if (!l.who) return h('p', { class: `${cls} narr` }, l.text);
  const c = cast(l.who);
  return h('p', { class: cls }, h('strong', { style: `color:${c.color}` }, c.name), h('span', {}, `—${l.text}`));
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
      const talker = lines.slice(0, i + 1).reverse().find((x) => x.who && x.who !== 'sis')?.who;
      const who = talker && talker !== 'sis' ? talker : null;
      const next = () => {
        if (end && n.choices) return;
        sfx.click();
        app.act((gg) => advance(gg));
      };
      return h('main', { class: 'screen story' },
        head(app, g),
        backdrop(s, who ? figure(who, l.who !== who) : null),
        h('div', { class: 'story-box', onclick: next },
          ...lines.slice(Math.max(0, i - 2), i).map((x) => lineEl(x, true)),
          h('div', { 'aria-live': 'polite' }, lineEl(l, false))),
        end && n.choices
          ? h('div', { class: 'story-choices' }, ...n.choices.map((c) => btn(c.label, () => { sfx.select(); haptic('light'); app.act((gg) => choose(gg, c)); }, { hint: c.hint })))
          : h('div', { class: 'story-nav' },
            btn('Continuar', next),
            btn('⏩', () => { sfx.click(); app.act((gg) => advance(gg, true)); }, { variant: 'ghost', hint: 'Saltar escena' })));
    }
    case 'fight': {
      const allies = n.allies(s);
      const retry = s.tries > 0;
      return h('main', { class: 'screen story' },
        head(app, g),
        backdrop(s, h('div', { class: 'story-party' }, ...(['adri', ...allies] as CastId[]).map((id) => hunterSprite(cast(id).look, 4, 'idle')))),
        panel(retry ? 'Has caído' : 'Combate',
          h('p', {}, h('strong', {}, n.title)),
          h('p', { class: 'note' }, retry ? 'El combate vuelve a empezar tal y como llegaste.' : allies.length ? `Contigo: ${allies.map((id) => CAST[id].name).join(' y ')}.` : 'Estás solo.'),
          h('p', { class: 'note' }, `💡 ${n.tip}`)),
        btn(retry ? 'Repetir combate' : 'Luchar', () => { sfx.select(); haptic('medium'); app.act((gg) => beginFight(gg)); }),
        retry && s.diff === 'normal'
          ? btn('Pasar a dificultad Historia', () => { sfx.click(); app.act((gg) => { storyOf(gg).diff = 'historia'; }); }, { variant: 'ghost', hint: 'Enemigos más débiles' })
          : null,
        h('div', { class: 'row' }, btn('🎒 Equipo', () => app.open('inventory'), { variant: 'ghost' }), btn('👤 Estado', () => app.open('sheet'), { variant: 'ghost' })));
    }
    case 'stats':
      return h('main', { class: 'screen story' },
        head(app, g),
        pointsPanel(app, g, n.text),
        btn(s.points ? 'Guardar el resto y seguir' : 'Continuar', () => { sfx.select(); app.act((gg) => leave(gg)); }, { variant: s.points ? 'ghost' : 'primary' }));
    case 'rest':
      return h('main', { class: 'screen screen-top story' },
        head(app, g),
        backdrop(s, h('div', { class: 'story-party' }, ...(['adri', 'pol', 'nuria', 'clara'] as CastId[]).map((id) => hunterSprite(cast(id).look, 4, 'idle')))),
        h('p', {}, n.text),
        h('div', { class: 'story-choices' }, ...n.topics.map((t) => btn(s.seen.includes(t.to) ? `✓ ${t.label}` : t.label,
          () => { sfx.select(); app.act((gg) => visit(gg, t.to)); }, { variant: s.seen.includes(t.to) ? 'ghost' : 'primary', hint: s.seen.includes(t.to) ? 'Ya habéis hablado' : t.hint, disabled: s.seen.includes(t.to) }))),
        s.points ? pointsPanel(app, g, `${POINTS_PER_LEVEL} puntos por nivel. Lo que no repartas se guarda.`) : null,
        h('div', { class: 'row' }, btn('🎒 Equipo', () => app.open('inventory'), { variant: 'ghost' }), btn('👤 Estado', () => app.open('sheet'), { variant: 'ghost' })),
        btn(n.nextLabel, () => { sfx.select(); app.act((gg) => leave(gg)); }));
    case 'end':
      return h('main', { class: 'screen story' },
        h('h1', { class: 'story-end-title' }, 'FIN DEL CAPÍTULO ' + chapterOf(s).n),
        ...n.text.map((t) => h('p', { class: 'center' }, t)),
        panel('Cómo ha quedado Adri',
          h('ul', { class: 'summary' },
            h('li', {}, `Nivel ${g.p.level} · sincronización ${pct(s.sync)}`),
            s.points ? h('li', {}, `${s.points} puntos guardados para el próximo capítulo`) : null,
            h('li', {}, s.flags.clara ? 'Cubriste a Clara: te debe una.' : 'Dejaste a Clara sola y no se le ha olvidado.'),
            h('li', {}, s.flags.aviso ? 'Avisaste al grupo: Marc confía en ti.' : 'Callaste lo del núcleo: Laurent sabe que ocultas algo.'),
            h('li', {}, s.flags.pol ? 'Pol sabe que te ha pasado algo raro, y no va a presionarte.' : 'Pol sabe que mientes fatal.'),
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
