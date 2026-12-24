import { h } from '../dom';
import { panel, btn, characterPortrait } from '../components';
import { SYNERGIES } from '../../data/synergies';
import { CLASSES } from '../../data/classes';
import { CHARACTERS } from '../../data/characters';
import { ENEMIES, BOSSES } from '../../data/enemies';
import { AFFINITIES } from '../../data/affinities';
import { FUSIONS } from '../../data/fusions';
import { SKILLS } from '../../data/skills';
import { BEATS, ELEMENTS } from '../../data/elements';
import type { App } from '../app';
import { toast } from '../system-window';
import { exportCode } from '../../core/save';
import { bestiarySprite } from '../battle-stage';

function close(app: App): void {
  if (app.overlay) app.close();
  else app.go('title');
}

export function codexScreen(app: App): HTMLElement {
  const c = app.meta.codex;
  const syn = SYNERGIES.map((s) => {
    const known = c.synergies.includes(s.id);
    return h('div', { class: `codex-row${known ? '' : ' locked'}` },
      h('span', { class: 'item-name' }, known ? `✦ ${s.name}` : '✦ ???'),
      h('span', { class: 'item-desc' }, known ? s.desc : `Pista: ${s.hint}`));
  });
  const classes = Object.values(CLASSES).map((cl) => {
    const known = c.classes.includes(cl.id) || cl.kind === 'base';
    return h('div', { class: `codex-row${known ? '' : ' locked'}` },
      h('span', { class: 'item-name' }, known ? `${cl.icon} ${cl.name}` : `❔ Clase ${cl.kind === 'hibrida' ? 'de fusión' : cl.kind}`),
      h('span', { class: 'item-desc' }, known ? cl.desc : 'Aún no descubierta.'));
  });
  const chars = h('div', { class: 'char-grid' }, ...Object.values(CHARACTERS).map((ch) => {
    const known = c.characters.includes(ch.id);
    return h('div', { class: `char-cell${known ? '' : ' locked'}` }, known ? characterPortrait(ch.id, 56) : h('div', { class: 'char-portrait unknown' }, '?'), h('small', {}, known ? ch.name : '???'));
  }));
  const enemies = [...ENEMIES, ...BOSSES].map((e) => {
    const known = c.enemies.includes(e.id);
    return h('div', { class: `best-cell${known ? '' : ' locked'}`, title: known ? e.name : 'Sin descubrir' }, bestiarySprite(e.id, 64, known), h('small', {}, known ? e.name : '???'));
  });
  const recipes = FUSIONS.map((f) => {
    const known = app.meta.recipes.includes(f.id);
    return h('div', { class: `codex-row${known ? '' : ' locked'}` },
      h('span', { class: 'item-name' }, known ? `🧪 ${SKILLS[f.result].name}` : '🧪 ???'),
      h('span', { class: 'item-desc' }, known ? `${SKILLS[f.a].name} + ${SKILLS[f.b].name}. ${SKILLS[f.result].desc}` : `Pista: ${f.hint}`));
  });
  const cycle = h('div', { class: 'codex-row' },
    h('span', { class: 'item-name' }, 'Tabla elemental'),
    h('span', { class: 'item-desc' }, ELEMENTS.map((a) => `${AFFINITIES[a].icon} vence a ${AFFINITIES[BEATS[a]].icon}`).join(' · ') + '. Golpear la debilidad: ×1,5 y rompe la guardia. Mismo elemento: ×0,6.'));
  const weak = Object.entries(app.meta.weak ?? {}).filter(([, v]) => v.length).map(([id, v]) => {
    const e = [...ENEMIES, ...BOSSES].find((x) => x.id === id);
    return h('span', { class: 'chip' }, `${e?.icon ?? '?'} ${e?.name ?? id}: ${v.map((a) => AFFINITIES[a].icon).join(' ')}`);
  });
  return h('main', { class: 'screen screen-top' },
    h('div', { class: 'overlay-head' }, h('h1', {}, '📖 Códice'), btn('✕', () => close(app), { variant: 'ghost' })),
    panel('Elementos', cycle, weak.length ? h('div', { class: 'chip-row' }, ...weak) : h('p', { class: 'note' }, 'Golpea la debilidad de un enemigo para apuntarla aquí.')),
    panel(`Fusiones de ataques (${app.meta.recipes.length}/${FUSIONS.length})`, ...recipes),
    panel(`Sinergias (${c.synergies.length}/${SYNERGIES.length})`, ...syn),
    panel('Clases', ...classes),
    panel(`Personajes (${c.characters.length}/${Object.keys(CHARACTERS).length})`, chars),
    panel(`Bestiario (${c.enemies.length}/${ENEMIES.length + BOSSES.length})`, h('div', { class: 'best-grid' }, ...enemies)),
  );
}

export function historyScreen(app: App): HTMLElement {
  const m = app.meta;
  const byAff = Object.entries(m.winsByAffinity).filter(([, n]) => n).map(([a, n]) => `${AFFINITIES[a as keyof typeof AFFINITIES].icon} ${n}`).join(' · ');
  return h('main', { class: 'screen screen-top' },
    h('div', { class: 'overlay-head' }, h('h1', {}, '📜 Historial'), btn('✕', () => close(app), { variant: 'ghost' })),
    panel('Totales', h('ul', { class: 'summary' },
      h('li', {}, `Runs: ${m.runsFinished} · victorias: ${m.wins} · racha actual: ${m.winStreak}`),
      h('li', {}, `Victorias por afinidad: ${byAff || 'ninguna'}`),
      h('li', {}, m.towerUnlocked ? `Torre: récord piso ${m.towerRecord} · legado actual: piso ${m.legacyFloor}` : 'Torre: bloqueada'))),
    panel('Últimas runs', ...(m.history.length ? m.history.slice().reverse().map((r) => h('div', { class: `codex-row ${r.result}` },
      h('span', { class: 'item-name' }, `${r.result === 'win' ? '🏆' : '💀'} ${r.name} · ${r.rank} · Nv.${r.level}`),
      h('span', { class: 'item-desc' }, `${r.date.slice(0, 10)} · día ${r.day} · ${r.classId ? CLASSES[r.classId]?.name : 'sin clase'} · ${AFFINITIES[r.affinity]?.name ?? ''}${r.awakening ? ` · 👑 ${r.awakening}` : ''}${r.tower ? ` · Torre ${r.tower}` : ''}`))) : [h('p', { class: 'note' }, 'Todavía no has terminado ninguna run.')])),
  );
}

export function settingsScreen(app: App): HTMLElement {
  const s = app.meta.settings;
  const toggle = (label: string, key: 'sound' | 'haptics' | 'pixelArt') => h('label', { class: 'toggle' },
    h('span', {}, label),
    h('input', { type: 'checkbox', checked: s[key] !== false, onchange: (e: Event) => { s[key] = (e.target as HTMLInputElement).checked; app.saveMeta(); app.applySettings(); } }));
  const speed = h('select', { class: 'text-input', onchange: (e: Event) => { s.textSpeed = Number((e.target as HTMLSelectElement).value); app.saveMeta(); } },
    ...[[0, 'Instantáneo'], [10, 'Rápido'], [18, 'Normal'], [32, 'Lento']].map(([v, l]) => h('option', { value: v, selected: s.textSpeed === v }, String(l))));
  return h('main', { class: 'screen screen-top' },
    h('div', { class: 'overlay-head' }, h('h1', {}, '⚙ Ajustes'), btn('✕', () => close(app), { variant: 'ghost' })),
    panel('Opciones', toggle('Sonido', 'sound'), toggle('Vibración', 'haptics'), toggle('Enemigos en pixel art (si no, ilustraciones)', 'pixelArt'), h('label', { class: 'toggle' }, h('span', {}, 'Velocidad del texto'), speed)),
    panel('Ayuda',
      h('p', { class: 'note' }, 'El Sistema vuelve a explicarte lo básico en la partida en curso o, si no tienes, en la próxima.'),
      btn('Repetir tutorial', () => app.repeatTutorial(), { variant: 'ghost' })),
    panel('Datos',
      h('p', { class: 'note' }, 'Todo se guarda en este dispositivo tras cada acción. Puedes copiar un código de seguridad para guardarlo fuera o pasarlo a otro dispositivo.'),
      btn('Copiar código de seguridad', async () => {
        const code = exportCode(app.meta);
        try {
          await navigator.clipboard.writeText(code);
          toast('Código copiado. Guárdalo en Notas, por ejemplo.');
        } catch {
          prompt('Copia este código:', code);
        }
      }, { variant: 'ghost' }),
      btn('Cargar código de seguridad', () => {
        const code = prompt('Pega el código de seguridad (sustituye todo el progreso actual):');
        if (!code) return;
        let ok = false;
        try {
          ok = app.importSave(code);
        } catch (err) {
          toast(err instanceof Error && /versión|incompleta/.test(err.message) ? err.message + '.' : 'Ese código no es válido.');
          return;
        }
        if (!ok) return; // persist() ya avisó del fallo
        toast('Partida cargada.');
        app.go('title');
      }, { variant: 'ghost' }),
      h('p', { class: 'note' }, 'Borrar elimina la partida en curso, el Códice, el historial y el legado.'),
      btn('Borrar todos los datos', () => {
        if (!confirm('¿Borrar TODO el progreso? No se puede deshacer.')) return;
        app.wipe();
        toast('Datos borrados.');
        app.go('title');
      }, { variant: 'danger' })),
    h('p', { class: 'note center' }, 'Juego fan sin ánimo de lucro inspirado en Solo Leveling. Los personajes y la obra pertenecen a sus autores.'),
  );
}
