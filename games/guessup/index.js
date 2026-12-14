import { h, backButton } from '../../js/ui.js';
export default {
  id: 'guessup', name: 'Guess Up', description: 'Adivina la palabra de tu frente',
  mount(root) { root.append(backButton(), h('h1', {}, 'Guess Up'), h('p', { className: 'muted' }, 'Próximamente.')); },
};
