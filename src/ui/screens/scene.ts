import { h } from '../dom';
import { systemWindow } from '../system-window';
import { characterPortrait, itemRow, panel, btn } from '../components';
import { EVENTS } from '../../data/events';
import { SKILLS } from '../../data/skills';
import { CLASSES } from '../../data/classes';
import { AFFINITIES, awakeningFor } from '../../data/affinities';
import { SYNERGY_BY_ID } from '../../data/synergies';
import { CHARACTERS } from '../../data/characters';
import type { Game } from '../../core/game';
import type { Scene } from '../../core/types';
import type { App } from '../app';
import { sfx } from '../audio';
import { haptic } from '../haptics';

/** Estado local de la escena de subida de nivel (habilidad elegida pendiente de sustituir). */
let pendingSkill: string | null = null;

export function sceneScreen(app: App, g: Game, scene: Scene): HTMLElement {
  const speed = app.meta.settings.textSpeed;
  const next = () => {
    sfx.click();
    app.act((gg) => gg.popScene());
  };

  switch (scene.type) {
    case 'message': {
      if (scene.tone === 'epic') sfx.epic();
      else if (scene.tone === 'good') sfx.system();
      else if (scene.tone === 'bad') sfx.hurt();
      return h(
        'main',
        { class: `screen tone-${scene.tone ?? 'system'}` },
        systemWindow({ title: scene.title, lines: scene.lines, typeSpeed: speed, actions: [{ label: 'Continuar', onSelect: next }] }),
      );
    }

    case 'event': {
      const ev = EVENTS.find((e) => e.id === scene.eventId);
      if (!ev) return h('main', { class: 'screen' }, btn('Continuar', next));
      const vars = scene.vars ?? {};
      const lines = typeof ev.text === 'function' ? ev.text(g, vars) : Array.isArray(ev.text) ? ev.text : [ev.text];
      const choices = g.eventChoices(ev, vars);
      sfx.system();
      const portrait = ev.character
        ? h('div', { class: 'event-character' }, characterPortrait(ev.character, 96), h('div', { class: 'event-character-name' }, CHARACTERS[ev.character]?.name ?? '', h('small', {}, CHARACTERS[ev.character]?.title ?? '')))
        : null;
      return h(
        'main',
        { class: 'screen' },
        portrait,
        systemWindow({
          title: ev.title.toUpperCase(),
          lines,
          typeSpeed: speed,
          actions: choices.map((c, i) => {
            const enabled = !c.enabled || c.enabled(g, vars);
            return {
              label: c.label,
              hint: c.hint,
              disabled: !enabled,
              variant: c.tone === 'bad' ? ('danger' as const) : ('primary' as const),
              onSelect: () => {
                sfx.select();
                haptic('light');
                app.act((gg) => gg.resolveEvent(i));
              },
            };
          }),
        }),
      );
    }

    case 'levelup': {
      sfx.levelup();
      if (pendingSkill) {
        const sk = SKILLS[pendingSkill];
        const replaceable = g.p.skills.filter((s) => s !== 'atacar');
        return h(
          'main',
          { class: 'screen' },
          systemWindow({ title: 'HABILIDADES LLENAS', lines: [`Para aprender ${sk.name} debes olvidar otra habilidad.`], typeSpeed: 0 }),
          h('div', { class: 'list' },
            ...replaceable.map((id) => btn(`Olvidar ${SKILLS[id].name}`, () => {
              const learn = pendingSkill!;
              pendingSkill = null;
              app.act((gg) => {
                gg.learnSkill(learn, id);
                gg.popScene();
              });
            }, { variant: 'ghost', hint: SKILLS[id].desc })),
            btn('Cancelar', () => { pendingSkill = null; app.render(); }, { variant: 'ghost' }),
          ),
        );
      }
      const opts = scene.options.filter((id) => !g.p.skills.includes(id));
      return h(
        'main',
        { class: 'screen' },
        systemWindow({
          title: `NIVEL ${scene.level}`,
          lines: opts.length ? ['Elige una habilidad nueva.'] : ['No hay habilidades nuevas disponibles.'],
          typeSpeed: 0,
          actions: [
            ...opts.map((id) => {
              const s = SKILLS[id];
              return {
                label: s.name,
                hint: `${s.desc}${s.cost ? ` · ${s.cost} maná` : ''}`,
                onSelect: () => {
                  sfx.select();
                  if (g.skillsFull()) {
                    pendingSkill = id;
                    app.render();
                    return;
                  }
                  app.act((gg) => {
                    gg.learnSkill(id);
                    gg.popScene();
                  });
                },
              };
            }),
            { label: opts.length ? 'Saltar' : 'Continuar', variant: 'ghost' as const, onSelect: next },
          ],
        }),
      );
    }

    case 'classChange': {
      sfx.epic();
      haptic('heavy');
      const actions = scene.options.map((id) => {
        const c = CLASSES[id];
        return {
          label: `${c.icon} ${c.name}`,
          hint: `${c.desc} ${c.passiveText ?? ''}`,
          onSelect: () => app.act((gg) => {
            gg.popScene();
            gg.setClass(id);
            gg.say('CAMBIO DE CLASE', [`Ahora eres ${c.name}.`, c.passiveText ?? ''], 'epic');
          }),
        };
      });
      if (scene.fusion) {
        const f = CLASSES[scene.fusion];
        actions.unshift({
          label: `⚠ ${f.icon} ${f.name}`,
          hint: `FUSIÓN · ${f.desc} ${f.passiveText ?? ''}`,
          onSelect: () => app.act((gg) => {
            gg.popScene();
            gg.setClass(scene.fusion!);
            gg.resonance(15);
            gg.say('FUSIÓN DE CLASES', ['Dos caminos se han fundido en uno.', `Clase oculta: ${f.name}.`], 'epic');
          }),
        });
      }
      return h(
        'main',
        { class: 'screen' },
        systemWindow({
          title: 'MISIÓN DE CAMBIO DE CLASE',
          lines: scene.fusion
            ? ['Has alcanzado el nivel 10.', '⚠ ERROR: varios caminos se superponen. Se ha detectado una clase desconocida.']
            : ['Has alcanzado el nivel 10.', 'Según tu camino, puedes elegir entre estas clases:'],
          typeSpeed: speed,
          actions,
        }),
      );
    }

    case 'loot':
      sfx.coin();
      return h(
        'main',
        { class: 'screen' },
        panel(scene.title, ...(scene.items.length ? scene.items.map((it) => itemRow(it)) : [h('p', {}, 'Nada de valor.')])),
        btn('Continuar', next),
      );

    case 'awakening': {
      const def = awakeningFor(scene.affinity, scene.faction);
      const aff = AFFINITIES[scene.affinity];
      sfx.epic();
      haptic('heavy');
      return h(
        'main',
        { class: `screen awakening ${scene.faction}` },
        h('div', { class: 'awakening-glyph' }, scene.faction === 'monarca' ? '👑' : '✦'),
        systemWindow({
          title: scene.mega ? 'MEGA DESPERTAR' : scene.faction === 'monarca' ? 'DESPERTAR DEL MONARCA' : 'FRAGMENTO DE LUZ',
          lines: [
            scene.mega ? '[SISTEMA] Resonancia crítica. Algo dentro de ti se rompe… y renace.' : '[SISTEMA] Tu afinidad ha alcanzado un nivel imposible.',
            `${aff.icon} Has despertado como ${def.title}.`,
            `Pasiva: ${def.passive}`,
            `Habilidades: ${def.skills.map((s) => SKILLS[s].name).join(', ')}.`,
            ...(scene.mega ? ['Tu rango sube de inmediato.'] : []),
          ],
          typeSpeed: speed,
          actions: [{ label: 'Aceptar el poder', onSelect: next }],
        }),
      );
    }

    case 'synergy': {
      const syn = SYNERGY_BY_ID[scene.id];
      sfx.epic();
      haptic('medium');
      return h(
        'main',
        { class: 'screen' },
        systemWindow({
          title: 'SINERGIA DESCUBIERTA',
          lines: [`✦ ${syn.name}`, syn.desc, 'Se ha añadido al Códice.'],
          typeSpeed: 0,
          actions: [{ label: 'Continuar', onSelect: next }],
        }),
      );
    }
  }
}
