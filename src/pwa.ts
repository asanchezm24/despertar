// Registro del service worker y detección de instalación en iOS.

import { registerSW } from 'virtual:pwa-register';
import { toast } from './ui/system-window';

let updateSW: ((reload?: boolean) => Promise<void>) | null = null;
let updateReady = false;

/** Hay una versión nueva esperando. Se aplica desde el menú para no cortar la partida. */
export function hasUpdate(): boolean {
  return updateReady;
}

export function applyUpdate(): void {
  void updateSW?.(true);
}

export function setupPwa(onUpdate: () => void): void {
  updateSW = registerSW({
    immediate: true,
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
