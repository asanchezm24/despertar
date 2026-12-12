// Registro del service worker y detección de instalación en iOS.

import { registerSW } from 'virtual:pwa-register';
import { toast } from './ui/system-window';

export function setupPwa(): void {
  registerSW({
    immediate: true,
    onOfflineReady() {
      toast('Sistema listo para jugar sin conexión.');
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
