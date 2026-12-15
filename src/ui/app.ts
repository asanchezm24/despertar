// Controlador de la interfaz: decide qué pantalla toca según el estado y
// guarda tras cada acción.

import { Game } from '../core/game';
import { bestWeekly, normalizeMeta } from '../core/meta';
import { parseCode, peek, read, SAVE_KEY, StaleSaveError, write } from '../core/save';
import type { Meta, RunState } from '../core/types';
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

function defaultMetaPlaceholder(): Meta {
  return normalizeMeta(null);
}

export class App {
  root: HTMLElement;
  meta: Meta;
  g: Game | null;
  view: View = 'title';
  overlay: Overlay = null;
  private lastKey = '';

  constructor(root: HTMLElement) {
    this.root = root;
    this.meta = defaultMetaPlaceholder();
    this.g = null;
    this.reload();
    // Audio: iOS exige un gesto; se reintenta en cada toque mientras siga suspendido.
    for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(ev, () => unlockAudio(), { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) unlockAudio(); });
    // Otra pestaña ha guardado: recargar el estado bueno en vez de pisarlo después.
    window.addEventListener('storage', (e) => {
      if (e.key !== SAVE_KEY) return;
      this.reload();
      if (this.view === 'game' && !this.g) this.view = 'title';
      toast('La partida se ha actualizado desde otra pestaña.');
      this.render();
    });
  }

  /** Carga run + meta desde el guardado (y marca su revisión como la conocida). */
  reload(): void {
    const snap = read();
    this.meta = normalizeMeta(snap.meta);
    this.g = snap.run ? new Game(snap.run, this.meta) : null;
    this.applySettings();
  }

  applySettings(): void {
    setSoundEnabled(this.meta.settings.sound);
    setHapticsEnabled(this.meta.settings.haptics);
  }

  /** Guarda el estado actual (p. ej. tras cambiar ajustes). */
  saveMeta(): void {
    this.persist(() => write(this.g && this.g.run.phase !== 'ended' ? this.g.run : null, this.meta));
  }

  /**
   * Ejecuta una escritura. Si otra pestaña guardó antes, recarga su estado; si falla
   * (cuota llena…), restaura el estado anterior en memoria. Devuelve si se guardó.
   */
  private persist(save: () => void, before?: { run: RunState | null; meta: Meta }): boolean {
    try {
      save();
      return true;
    } catch (err) {
      console.error(err);
      if (err instanceof StaleSaveError) {
        this.reload();
        if (!this.g && this.view === 'game') this.view = 'title';
        toast('Esta pestaña estaba desactualizada: se ha cargado la partida más reciente.');
      } else {
        if (before) {
          this.meta = before.meta;
          this.g = before.run ? new Game(before.run, this.meta) : null;
        }
        toast('No se ha podido guardar: la acción se ha deshecho.');
      }
      sfx.error();
      return false;
    }
  }

  /** Ejecuta una acción sobre la partida, guarda y redibuja. */
  act(fn: (g: Game) => void): void {
    const g = this.g;
    if (!g) return;
    const before = { run: structuredClone(g.run), meta: structuredClone(this.meta) };
    try {
      fn(g);
      g.settle();
    } catch (err) {
      // Error de lógica: se vuelve al estado anterior sin guardar nada.
      console.error(err);
      this.meta = before.meta;
      this.g = new Game(before.run, this.meta);
      toast('Error del sistema: la acción se ha deshecho.');
      sfx.error();
      this.render();
      return;
    }
    this.persist(() => g.commit(), before);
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
    const before = { run: null, meta: structuredClone(this.meta) };
    this.meta = g.meta;
    this.g = g;
    if (!this.persist(() => g.commit(), before)) {
      this.g = null;
      this.view = 'title';
    } else {
      this.view = 'game';
    }
    this.overlay = null;
    this.render();
  }

  /** Vuelve al título tras una run terminada. */
  leaveEndedRun(): void {
    this.g = null;
    this.view = 'title';
    this.render();
  }

  /** Abandona una run en curso: cuenta como derrota (corta la racha) o, en la Torre, como retirada. */
  abandonRun(): void {
    const g = this.g;
    if (g && g.run.phase !== 'ended') {
      this.act((gg) => gg.abandon());
    }
    this.g = null;
    this.view = 'title';
    this.render();
  }

  /** Borra todo el progreso. */
  /** Guardado manual (además del automático tras cada acción). */
  saveNow(): boolean {
    if (!this.g) return false;
    const g = this.g;
    return this.persist(() => g.commit());
  }

  lastSaved(): string {
    const at = peek().savedAt;
    return at ? new Date(at).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  }

  /**
   * Sustituye todo el progreso por el de un código de copia de seguridad.
   * Valida y abre la partida ANTES de escribir; devuelve si se guardó y adoptó.
   */
  importSave(code: string): boolean {
    const snap = parseCode(code); // lanza si el código no vale
    const meta = normalizeMeta(snap.meta);
    // Una copia antigua no puede rebajar el récord semanal del perfil.
    meta.weekly = bestWeekly(this.meta.weekly, meta.weekly);
    if (snap.run) new Game(structuredClone(snap.run), meta); // lanza si no se puede abrir
    read(); // adopta la revisión actual: importar es una sustitución explícita
    if (!this.persist(() => write(snap.run, meta))) return false;
    this.reload();
    return true;
  }

  wipe(): void {
    this.meta = normalizeMeta(null);
    this.g = null;
    this.persist(() => write(null, this.meta));
    this.applySettings();
  }

  render(): void {
    const { el, key } = this.build();
    const animate = key !== this.lastKey;
    this.lastKey = key;
    const scrollY = window.scrollY;
    // Conserva el foco (teclado, VoiceOver) en el mismo control tras redibujar.
    const focusKey = (document.activeElement as HTMLElement | null)?.dataset?.focus;
    this.root.replaceChildren(el);
    if (focusKey) (el.querySelector(`[data-focus="${focusKey}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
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
