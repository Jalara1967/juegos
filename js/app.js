import { h, go } from './ui.js';
import games from '../games/registry.js';
import { themesList, themeEdit } from './themes-ui.js';

const root = document.querySelector('main');
let cleanup; // un juego puede devolver una función para parar sensores o relojes

function menu() {
  root.append(h('h1', { className: 'logo' }, 'Verbena'),
    ...games.map(g => h('button', { className: 'card ticket', onclick: () => go('juego/' + g.id) },
      h('span', {}, h('strong', {}, g.name), h('span', { className: 'muted' }, g.description)))),
    h('button', { className: 'btn', onclick: () => go('temas') }, 'Mis temáticas'));
}
function render() {
  cleanup?.(); cleanup = undefined;
  root.replaceChildren(); window.scrollTo(0, 0);
  const [page, id] = location.hash.slice(1).split('/');
  const game = page === 'juego' && games.find(g => g.id === id);
  if (game) cleanup = game.mount(root);
  else if (page === 'temas') themesList(root);
  else if (page === 'tema') themeEdit(root, id);
  else menu();
}
addEventListener('hashchange', render);
render();
navigator.serviceWorker?.register('sw.js');
navigator.storage?.persist?.();
