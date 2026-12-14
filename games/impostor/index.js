import { h, backButton } from '../../js/ui.js';
export default {
  id: 'impostor', name: 'El Impostor', description: 'Descubre quién no sabe la palabra',
  mount(root) { root.append(backButton(), h('h1', {}, 'El Impostor'), h('p', { className: 'muted' }, 'Próximamente.')); },
};
