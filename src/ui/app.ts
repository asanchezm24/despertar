// Controlador de la interfaz: decide qué pantalla toca según el estado y
// guarda tras cada acción.

import { Game } from '../core/game';
import { loadMeta, saveMeta } from '../core/meta';
import type { Meta } from '../core/types';
import { setSoundEnabled, sfx, unlockAudio } from './audio';
import { haptic, setHapticsEnabled } from './haptics';
import { titleScreen } from './screens/title';
import { creationScreen } from './screens/creation';
import { hubScreen } from './screens/hub';
import { sceneScreen } from './screens/scene';
import { combatScreen } from './screens/combat';
import { dungeonScreen, towerScreen } from './screens/dungeon';
import { endScreen } from './screens/end';
import { inventoryScreen } from './screens/inventory';
import { sheetScreen } from './screens/sheet';
import { merchantScreen, shopScreen, smithScreen } from './screens/shops';
import { codexScreen, historyScreen, settingsScreen } from './screens/codex';
import { toast } from './system-window';

export type View = 'title' | 'creation' | 'codex' | 'history' | 'settings' | 'game';
export type Overlay = 'inventory' | 'sheet' | 'shop' | 'smith' | 'merchant' | 'codex' | null;

export class App {
  root: HTMLElement;
  meta: Meta;
  g: Game | null;
  view: View = 'title';
  overlay: Overlay = null;
  private lastKey = '';

  constructor(root: HTMLElement) {
    this.root = root;
    this.meta = loadMeta();
    this.g = Game.loadRun(this.meta);
    this.applySettings();
    document.addEventListener('pointerdown', () => unlockAudio(), { once: true });
  }

  applySettings(): void {
    setSoundEnabled(this.meta.settings.sound);
    setHapticsEnabled(this.meta.settings.haptics);
  }

  saveMeta(): void {
    saveMeta(this.meta);
  }

  /** Ejecuta una acción sobre la partida, guarda y redibuja. */
  act(fn: (g: Game) => void): void {
    const g = this.g;
    if (!g) return;
    try {
      fn(g);
      g.settle();
      g.commit();
    } catch (err) {
      console.error(err);
      toast('Error del sistema: se ha guardado el estado anterior.');
      sfx.error();
    }
    this.render();
  }

  go(view: View): void {
    this.view = view;
    this.overlay = null;
    sfx.click();
    this.render();
  }

  open(o: Overlay): void {
    this.overlay = o;
    sfx.click();
    haptic('light');
    this.render();
  }

  close(): void {
    this.overlay = null;
    this.render();
  }

  newGame(g: Game): void {
    this.g = g;
    g.commit();
    this.view = 'game';
    this.overlay = null;
    this.render();
  }

  abandonRun(): void {
    this.g = null;
    localStorage.removeItem('despertar:run');
    this.view = 'title';
    this.render();
  }

  render(): void {
    const { el, key } = this.build();
    const animate = key !== this.lastKey;
    this.lastKey = key;
    const scrollY = window.scrollY;
    this.root.replaceChildren(el);
    if (animate) {
      el.classList.add('screen-enter');
      window.scrollTo(0, 0);
    } else {
      window.scrollTo(0, scrollY);
    }
  }

  private build(): { el: HTMLElement; key: string } {
    if (this.view !== 'game' || !this.g) {
      switch (this.view) {
        case 'creation': return { el: creationScreen(this), key: 'creation' };
        case 'codex': return { el: codexScreen(this), key: 'codex' };
        case 'history': return { el: historyScreen(this), key: 'history' };
        case 'settings': return { el: settingsScreen(this), key: 'settings' };
        default: return { el: titleScreen(this), key: 'title' };
      }
    }
    const g = this.g;
    const r = g.run;
    const scene = r.queue[0];
    if (scene) return { el: sceneScreen(this, g, scene), key: `scene-${r.queue.length}-${scene.type}-${JSON.stringify(scene).length}` };
    if (r.combat) return { el: combatScreen(this, g), key: 'combat' };
    if (r.phase === 'ended') return { el: endScreen(this, g), key: 'end' };
    if (this.overlay) {
      switch (this.overlay) {
        case 'inventory': return { el: inventoryScreen(this, g), key: 'inventory' };
        case 'sheet': return { el: sheetScreen(this, g), key: 'sheet' };
        case 'shop': return { el: shopScreen(this, g), key: 'shop' };
        case 'smith': return { el: smithScreen(this, g), key: 'smith' };
        case 'merchant': return { el: merchantScreen(this, g), key: 'merchant' };
        case 'codex': return { el: codexScreen(this), key: 'codex-ov' };
      }
    }
    if (r.phase === 'dungeon') return { el: dungeonScreen(this, g), key: `dungeon-${r.dungeon?.room}` };
    if (r.phase === 'tower') return { el: towerScreen(this, g), key: `tower-${r.tower?.floor}` };
    return { el: hubScreen(this, g), key: `day-${r.day}` };
  }
}
