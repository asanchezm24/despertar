// Registro del service worker y detección de instalación en iOS.

import { registerSW } from 'virtual:pwa-register';
import { toast } from './ui/system-window';

let updateSW: ((reload?: boolean) => Promise<void>) | null = null;
let updateReady = false;

/** Hay una versión nueva esperando. Se aplica desde el menú para no cortar la partida. */
export function hasUpdate(): boolean {
  return updateReady;
}

let reloadPending = false;
const ASKED = 'despertar-update-asked';

export function applyUpdate(): void {
  sessionStorage.setItem(ASKED, '1');
  void updateSW?.(true);
}

/**
 * Al activarse la versión nueva, solo recarga la pestaña que la pidió o una que esté en el
 * menú. Las demás (p. ej. otra pestaña en mitad de un combate) recargan al volver al menú.
 */
export function reloadIfPending(): void {
  if (reloadPending) window.location.reload();
}

export function setupPwa(onUpdate: () => void, inMenu: () => boolean): void {
  updateSW = registerSW({
    immediate: true,
    onNeedReload() {
      const asked = sessionStorage.getItem(ASKED) === '1';
      sessionStorage.removeItem(ASKED);
      if (asked || inMenu()) window.location.reload();
      else {
        reloadPending = true;
        toast('Versión nueva instalada: se aplicará al volver al menú.');
      }
    },
    onOfflineReady() {
      toast('Sistema listo para jugar sin conexión.');
    },
    onNeedRefresh() {
      updateReady = true;
      toast('Hay una versión nueva. Actualiza desde el menú cuando quieras.');
      onUpdate();
    },
  });
}

/** true si se ejecuta como app instalada (pantalla de inicio). */
export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIos(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}
