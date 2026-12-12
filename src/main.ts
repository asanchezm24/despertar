import '@fontsource/orbitron/latin-600.css';
import '@fontsource/orbitron/latin-800.css';
import '@fontsource/rajdhani/latin-500.css';
import '@fontsource/rajdhani/latin-700.css';
import './style.css';

import { setupPwa } from './pwa';
import { requestPersistence } from './core/save';
import { App } from './ui/app';
import { h } from './ui/dom';

function manaParticles(): HTMLElement {
  const layer = h('div', { class: 'mana-layer', 'aria-hidden': 'true' });
  for (let i = 0; i < 26; i++) {
    const p = h('span', { class: 'mana' });
    p.style.setProperty('--x', `${Math.random() * 100}%`);
    p.style.setProperty('--d', `${8 + Math.random() * 10}s`);
    p.style.setProperty('--delay', `${-Math.random() * 18}s`);
    p.style.setProperty('--s', `${2 + Math.random() * 3}px`);
    layer.append(p);
  }
  return layer;
}

const app = document.getElementById('app')!;
document.body.prepend(manaParticles());
void requestPersistence();
const game = new App(app);
game.render();
setupPwa(() => { if (game.view !== 'game') game.render(); }, () => game.view !== 'game');
// Depuración desde la consola del navegador.
(window as unknown as { despertar: App }).despertar = game;
