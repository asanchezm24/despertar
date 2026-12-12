// Vibración. Android: navigator.vibrate. iOS (Safari 18+): no hay API, pero pulsar
// un <input type="checkbox" switch> produce una vibración leve; se simula con un
// interruptor oculto. Si no funciona, no pasa nada.

let enabled = true;
let label: HTMLLabelElement | null = null;

export function setHapticsEnabled(v: boolean): void {
  enabled = v;
}

function iosSwitch(): HTMLLabelElement {
  if (label) return label;
  label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none;';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.append(input);
  document.body.append(label);
  return label;
}

export function haptic(kind: 'light' | 'medium' | 'heavy' = 'light'): void {
  if (!enabled) return;
  try {
    if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
      navigator.vibrate(kind === 'light' ? 10 : kind === 'medium' ? 25 : [30, 40, 30]);
      return;
    }
    const l = iosSwitch();
    l.click();
    if (kind === 'heavy') setTimeout(() => l.click(), 90);
  } catch {
    /* sin vibración disponible */
  }
}
