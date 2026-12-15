import { h } from '../dom';
import { systemWindow } from '../system-window';
import { characterPortrait, itemRow, panel, btn } from '../components';
import { EVENTS } from '../../data/events';
import { SKILLS } from '../../data/skills';
import { CLASSES } from '../../data/classes';
import { AFFINITIES, awakeningFor } from '../../data/affinities';
import { SYNERGY_BY_ID } from '../../data/synergies';
import { FUSION_BY_ID } from '../../data/fusions';
import { hasShadowSprite, shadowSprite } from '../pixel-art';
import { SUMMONS } from '../../data/enemies';
import { masteryPath } from '../../data/mastery';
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
          systemWindow({ title: 'HABILIDADES LLENAS', lines: [`Para aprender ${sk.name} debes olvidar otra habilidad (máximo 6, sin contar el ataque básico).`, 'Consejo: fusionar dos ataques compatibles libera un hueco.'], typeSpeed: 0 }),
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
          title: scene.title ?? `NIVEL ${scene.level}`,
          lines: scene.grant ? ['Has obtenido una habilidad nueva, pero tus 6 huecos están ocupados.', 'Elige qué olvidar o renuncia a ella.'] : opts.length ? ['Elige una habilidad nueva.'] : ['No hay habilidades nuevas disponibles.'],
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
            { label: scene.grant ? 'Renunciar a ella' : opts.length ? 'Saltar' : 'Continuar', variant: 'ghost' as const, onSelect: next },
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
          label: `${c.icon} ${c.name}${scene.recommended?.includes(id) ? ' ★ Recomendada' : ''}`,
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
            : ['Has alcanzado el nivel 10.', ...(scene.advice ? [`[CONSEJO] ${scene.advice}`, scene.recommended?.length ? '★ marca las clases que cubren esa carencia.' : 'Ninguna opción cubre del todo esa carencia: elige con cuidado.'] : []), 'Según tu camino, puedes elegir entre estas clases:'],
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
          ],
          typeSpeed: speed,
          actions: [{ label: 'Aceptar el poder', onSelect: next }],
        }),
      );
    }

    case 'extract': {
      const sm = SUMMONS[scene.shadow];
      const owned = g.p.shadows.includes(scene.shadow);
      const done = scene.last === 'ok' || scene.tries <= 0;
      const lines = [
        `El cadáver de ${scene.name} aún conserva su maná.`,
        owned ? `Ya tienes a ${sm?.name}: si lo consigues, su sombra se fortalece.` : `Sombra: ${sm?.icon ?? ''} ${sm?.name ?? scene.shadow}.`,
        `Probabilidad: ${Math.round(scene.chance * 100)} % · intentos: ${scene.tries}`,
      ];
      if (scene.last === 'ok') lines.push(owned ? '✦ La sombra se funde con la tuya: +5 de experiencia.' : `✦ «Levántate». ${sm?.name} se une a tu ejército.`);
      else if (scene.last === 'fail') lines.push(scene.tries > 0 ? '✖ La sombra se resiste. Inténtalo otra vez.' : '✖ La sombra se disipa.');
      return h('main', { class: 'screen' },
        hasShadowSprite(scene.shadow) ? h('div', { class: `extract-sprite${scene.last === 'ok' ? ' risen' : ''}` }, shadowSprite(scene.shadow, 4, 'idle')) : null,
        systemWindow({
          title: '¡LEVÁNTATE!',
          lines,
          typeSpeed: 0,
          actions: done
            ? [{ label: 'Continuar', onSelect: () => app.act((gg) => gg.popScene()) }]
            : [
              { label: '🌑 ¡Levántate!', onSelect: () => { sfx.epic(); haptic('heavy'); app.act((gg) => gg.tryExtract()); } },
              { label: 'Dejarlo', variant: 'ghost' as const, onSelect: () => app.act((gg) => gg.popScene()) },
            ],
        }));
    }

    case 'branch': {
      const sk = SKILLS[scene.skill];
      const path = masteryPath(scene.skill);
      sfx.epic();
      const pick = (b: number) => app.act((gg) => { gg.popScene(); gg.chooseBranch(scene.skill, b); });
      return h(
        'main',
        { class: 'screen' },
        systemWindow({
          title: 'MAESTRÍA 2',
          lines: [`${sk?.name ?? scene.skill} ha alcanzado la maestría 2.`, 'Elige cómo quieres que mejore. No se puede cambiar.', `Nivel 1: ${path.l1.text}`, `Nivel 3: ${path.l3.text}`],
          typeSpeed: 0,
          actions: [
            { label: `A · ${path.a.text}`, onSelect: () => pick(0) },
            { label: `B · ${path.b.text}`, onSelect: () => pick(1) },
          ],
        }),
      );
    }

    case 'fusion': {
      if (!FUSION_BY_ID[scene.recipe]) g.availableFusions();
      const f = FUSION_BY_ID[scene.recipe];
      if (!f) { queueMicrotask(() => app.act((gg) => gg.popScene())); return h('main', { class: 'screen' }); }
      const res = SKILLS[f.result];
      sfx.epic();
      haptic('medium');
      return h(
        'main',
        { class: 'screen' },
        systemWindow({
          title: 'FUSIÓN DE ATAQUES',
          lines: [`${SKILLS[f.a].name} + ${SKILLS[f.b].name} pueden fundirse en «${res.name}».`, res.desc, `◆ ${res.cost} maná${res.cooldown ? ` · recarga ${res.cooldown}` : ''}`, 'Al fusionar, los dos ataques desaparecen y liberas un hueco. La maestría empieza de cero.'],
          typeSpeed: 0,
          actions: [
            { label: 'Fusionar', onSelect: () => app.act((gg) => { gg.popScene(); gg.fuseSkills(scene.recipe); }) },
            { label: 'Ahora no', variant: 'ghost' as const, onSelect: () => app.act((gg) => { gg.popScene(); gg.refuseFusion(scene.recipe); }) },
          ],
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
