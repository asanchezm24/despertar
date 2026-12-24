// Tutorial de la primera run: el Sistema señala cada parte de la pantalla la primera vez que aparece.
// Solo explica: no cambia nada de la partida ni de su dificultad.
//
// Estado, dentro de la propia run (se guarda con ella):
//   flags.tut       día en que empezó (0 o ausente = apagado)
//   flags.tut_<id>  tema ya explicado

import { h } from './dom';
import { sfx } from './audio';
import { playedRuns } from '../core/meta';
import type { Game } from '../core/game';
import type { Meta } from '../core/types';
import type { App } from './app';

interface Page {
  title: string;
  lines: string[];
  /** Elemento que se ilumina. Si no está en la pantalla, la página se salta. */
  at?: string;
}

interface Topic {
  id: string;
  /** Pantalla en la que sale (principio de la clave de `App.build`). */
  screen: string;
  when?: (g: Game, day: number) => boolean;
  pages: (g: Game) => Page[];
}

const hurt = (g: Game) => {
  const pl = g.run.combat?.allies.find((a) => a.role === 'player');
  return !!pl && pl.hp > 0 && pl.hp <= pl.maxHp / 2;
};

/** Por orden de prioridad: en cada pantalla sale el primero pendiente. */
const TOPICS: Topic[] = [
  {
    id: 'ciudad', screen: 'day-',
    pages: (g) => [
      { title: 'BIENVENIDA', lines: [`Soy el Sistema, ${g.p.name}. Te guiaré en tus primeros pasos.`, `El día ${g.run.maxDays} se abre el Gran Portal. Hazte fuerte antes: si vences a su jefe, ganas la partida.`, 'Si caes en un portal, la partida termina y empiezas con otro cazador.'] },
      { title: 'TU ESTADO', at: '.hud', lines: ['Aquí ves tu rango, el día, el oro, la vida, el maná y la experiencia.', 'Mira tu vida antes de salir: entras en los portales con la que tengas.'] },
      { title: 'MISIÓN DIARIA', at: '.quest-box', lines: ['Cúmplela antes del día indicado y tendrás una recompensa.', 'Si no llegas, hay penalización.'] },
      { title: 'TU DÍA', at: '.option-list', lines: ['Elige qué haces hoy. La etiqueta ⏳ dice cuántos días cuesta cada cosa.', 'Entrenar sube un atributo y da experiencia. Quedarte en casa te cura del todo.'] },
      { title: 'PORTALES', at: '.option-card.portal', lines: ['Dan experiencia, oro y equipo: son la forma más rápida de crecer.', 'Mira su rango y compáralo con el tuyo. Estos primeros días siempre hay uno a tu alcance.'] },
      { title: 'CIUDAD', at: '.services', lines: ['Visitar la tienda o al herrero no gasta días.', 'En la tienda hay pociones y una oferta que cambia cada día.'] },
      { title: 'TUS COSAS', at: '.bottom-nav', lines: ['En Estado están tus atributos y habilidades; en Inventario, tu equipo y tus pociones.', 'Todo se guarda solo. Adelante, elige qué hacer hoy.'] },
    ],
  },
  {
    id: 'portal', screen: 'dungeon-',
    pages: () => [
      { title: 'DENTRO DEL PORTAL', at: '.dungeon-head', lines: ['Cada portal es una serie de salas. En la última espera el jefe.', 'Tu vida y tu maná se mantienen de una sala a otra.'] },
      { title: 'ELIGE CAMINO', at: '.option-list', lines: ['Escoge la siguiente sala. ⚔️ y 💀 son combates, 🎁 da botín y 🔥 te cura.'] },
      { title: 'LO QUE VIENE', at: '.map-ahead', lines: ['Aquí ves las salas que pueden salir después. Úsalo para planear cuándo arriesgar.'] },
      { title: 'RETIRADA A TIEMPO', at: '.dungeon-screen > .row', lines: ['Si vas mal, retírate: conservas el botín y sigues vivo.', 'En los portales rojos no se puede salir hasta vencer al jefe.'] },
    ],
  },
  {
    id: 'combate', screen: 'combat',
    pages: () => [
      { title: 'COMBATE', at: '.battle-stage, .enemy-grid', lines: ['Tu grupo está a la izquierda y los enemigos, a la derecha. Toca un enemigo para apuntarle.'] },
      { title: 'TU OBJETIVO', at: '.target-panel', lines: ['El aviso ⚠ dice qué hará en su turno: si prepara algo fuerte, defiéndete.', 'Los 🛡 son su guardia. Bájala con críticos o con el elemento al que es débil: al romperla pierde el turno y recibe un 50 % más de daño.'] },
      { title: 'HABILIDADES', at: '.skill-grid', lines: ['Tócalas para atacar. ◆ es su coste de maná; «libre» no gasta.', 'Con ⓘ ves el daño estimado y la probabilidad de acertar.'] },
      { title: 'OTRAS ACCIONES', at: '.combat-controls .tabs', lines: ['En Objetos están las pociones: puedes usar dos por combate.', '🛡 Defender reduce mucho el daño de ese turno. 🏃 Huir puede fallar.'] },
    ],
  },
  {
    id: 'vida', screen: 'combat', when: hurt,
    pages: () => [
      { title: 'VIDA BAJA', at: '.combat-controls .tabs', lines: ['Has perdido la mitad de la vida. Bebe una poción en Objetos o usa 🛡 Defender si viene un golpe fuerte.'] },
    ],
  },
  {
    id: 'impulso', screen: 'combat', when: (g) => (g.run.combat?.impulse ?? 0) >= 2,
    pages: () => [
      { title: 'IMPULSO', at: '.combat-controls .tabs .boost', lines: ['Cada turno acumulas ⚡ Impulso, hasta 3.', 'Actívalo antes de usar una habilidad y lo gastas todo en ella: un 30 % más de fuerza por punto.'] },
    ],
  },
  {
    id: 'nivel', screen: 'levelup', when: (g) => { const s = g.run.queue[0]; return s?.type === 'levelup' && !s.grant && s.options.length > 0; },
    pages: () => [
      { title: 'SUBES DE NIVEL', at: '.sys-actions', lines: ['Tus atributos han subido solos. Ahora elige una habilidad.', 'Caben 6, sin contar el ataque básico. Algunas pueden fusionarse entre ellas más adelante.'] },
    ],
  },
  {
    id: 'equipo', screen: 'day-', when: (g) => g.p.bag.some((i) => i.kind === 'equipo'),
    pages: () => [
      { title: 'EQUIPO NUEVO', at: '.bottom-nav button:nth-child(2)', lines: ['Llevas equipo sin poner. Ábrelo en Inventario, toca el objeto y elige Equipar.', 'Lo que no uses puedes venderlo en la tienda o fusionarlo en el herrero.'] },
    ],
  },
  {
    id: 'dia2', screen: 'day-', when: (_, day) => day >= 1,
    pages: () => [
      { title: 'DESCANSAR', at: '.option-card.home', lines: ['Con el paso de los días recuperas algo de vida, pero solo en casa te curas del todo.', 'Tras 6 días sin descansar aparece la fatiga y pierdes atributos.'] },
      { title: 'EL HERRERO', at: '.services', lines: ['Mejora tu equipo con oro y materiales. Empieza por el arma: es lo que más se nota.'] },
      { title: 'EL GREMIO', at: '.option-card.guild', lines: ['Aquí puedes reclutar compañeros, que cobran cada día, o aceptar encargos.'] },
    ],
  },
  {
    id: 'dia3', screen: 'day-', when: (_, day) => day >= 2,
    pages: (g) => [
      { title: 'TU CAMINO', at: '.hud', lines: ['Al nivel 7 podrás examinarte para subir a rango D, y al 10 elegirás clase según lo que hayas entrenado.', 'Con más rango salen portales mejores… y más peligrosos.'] },
      { title: 'FIN DEL TUTORIAL', lines: [`Ya sabes lo básico, ${g.p.name}. El resto depende de ti.`, 'Puedes repetirlo cuando quieras desde Ajustes.'] },
    ],
  },
];

/** ¿Debe salir en la próxima run? (la primera del perfil o si se ha pedido en Ajustes) */
export function wantsTutorial(m: Meta): boolean {
  return m.tutorial === 'again' || (!m.tutorial && playedRuns(m) === 0);
}

/** Lo enciende en esta run desde cero. */
export function startTutorial(g: Game): void {
  for (const k of Object.keys(g.run.flags)) if (k.startsWith('tut_')) delete g.run.flags[k];
  g.run.flags.tut = g.run.day;
  if (g.meta.tutorial === 'again') delete g.meta.tutorial;
}

/** Tema que toca en esta pantalla, con las páginas que se pueden señalar. */
function pending(g: Game, key: string, root: HTMLElement): { topic: Topic; pages: Page[] } | null {
  const f = g.run.flags;
  if (!f.tut || g.run.story || g.run.combat?.finished) return null;
  const screen = key.startsWith('scene-') ? key.split('-')[2] : key;
  for (const topic of TOPICS) {
    if (f[`tut_${topic.id}`] || !screen.startsWith(topic.screen) || (topic.when && !topic.when(g, g.run.day - f.tut))) continue;
    const pages = topic.pages(g).filter((p) => !p.at || root.querySelector(p.at));
    if (pages.length) return { topic, pages };
  }
  return null;
}

let layer: HTMLElement | null = null;
let timer = 0;

function close(app: App): void {
  clearInterval(timer);
  layer?.remove();
  layer = null;
  app.root.inert = false;
}

/** Tras cada redibujado: enseña el tema pendiente de esta pantalla, si lo hay. */
export function showTutorial(app: App, key: string): void {
  close(app);
  const g = app.view === 'game' ? app.g : null;
  const next = g && pending(g, key, app.root);
  if (!g || !next) return;
  const { topic, pages } = next;

  const ring = h('div', { class: 'tut-ring', 'aria-hidden': 'true' });
  const card = h('section', { class: 'sys-window tut-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Tutorial' });
  const el = layer = h('div', { class: 'tut-layer' }, ring, card);
  document.body.append(el);
  app.root.inert = true;
  let page = 0;

  const place = () => {
    if (!el.isConnected) { clearInterval(timer); return; }
    const at = pages[page].at;
    const r = at ? app.root.querySelector(at)?.getBoundingClientRect() : undefined;
    ring.classList.toggle('none', !r);
    const vh = window.innerHeight;
    const ch = card.offsetHeight;
    let top = (vh - ch) / 2;
    if (r) {
      ring.style.cssText = `left:${r.left - 4}px;top:${r.top - 4}px;width:${r.width + 8}px;height:${r.height + 8}px`;
      // Debajo si cabe; si no, encima; y si no cabe en ningún lado, pegada al borde inferior.
      if (r.bottom + 16 + ch <= vh - 12) top = r.bottom + 16;
      else if (r.top - 16 - ch >= 12) top = r.top - 16 - ch;
      else top = vh - ch - 12;
    }
    card.style.top = `${Math.max(12, Math.min(top, vh - ch - 12))}px`;
  };

  /** Lleva el elemento señalado a la vista (el combate suele caber entero). */
  const reveal = () => {
    const at = pages[page].at;
    const t = at ? app.root.querySelector(at) : null;
    if (!t || t.matches('.hud, .bottom-nav, .bottom-nav *')) return;
    const r = t.getBoundingClientRect();
    if (key === 'combat' && r.top >= 0 && r.bottom <= window.innerHeight) return;
    const room = window.innerHeight - card.offsetHeight - 40;
    const hud = app.root.querySelector('.hud')?.getBoundingClientRect().height ?? 0;
    window.scrollBy(0, r.top - Math.max(hud + 24, (room - r.height) / 2));
  };

  const finish = (skip: boolean) => {
    if (skip) g.run.flags.tut = 0;
    else g.run.flags[`tut_${topic.id}`] = 1;
    if (skip || topic.id === 'dia3') app.meta.tutorial = 'done';
    close(app);
    app.saveMeta();
    // Si al guardar se ha cargado la partida de otra pestaña, se dibuja esa.
    if (app.g !== g) app.render();
    else {
      window.scrollTo(0, 0);
      showTutorial(app, key);
    }
  };

  const draw = () => {
    const p = pages[page];
    const last = page === pages.length - 1;
    const go = h('button', { class: 'sys-btn primary', type: 'button', onclick: () => {
      sfx.click();
      if (last) finish(false);
      else { page++; draw(); }
    } }, h('span', { class: 'sys-btn-label' }, last ? 'Entendido' : 'Siguiente'));
    card.replaceChildren(
      h('header', { class: 'sys-header' }, h('span', { class: 'sys-icon', 'aria-hidden': 'true' }, '!'), h('span', { class: 'sys-title' }, p.title), pages.length > 1 ? h('small', { class: 'tut-count' }, `${page + 1}/${pages.length}`) : null),
      h('div', { class: 'sys-body', 'aria-live': 'polite' }, ...p.lines.map((l) => h('p', {}, l))),
      h('div', { class: 'tut-actions' },
        topic.id === 'dia3' && last ? null : h('button', { class: 'tut-skip', type: 'button', onclick: () => { sfx.click(); finish(true); } }, 'Saltar tutorial'),
        go));
    reveal();
    place();
    go.focus({ preventScroll: true });
  };
  draw();
  sfx.system();
  // La pantalla entra con una animación y las imágenes cargan después: se recoloca mientras esté abierto.
  timer = window.setInterval(place, 120);
}
