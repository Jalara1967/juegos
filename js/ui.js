// Crea elementos sin innerHTML (los nombres de temáticas son texto del usuario)
export function h(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children.filter(c => c != null && c !== false));
  return el;
}
export const go = hash => { location.hash = hash; };
export const backButton = (to = '') => h('button', { className: 'back', onclick: () => go(to) }, '‹ Atrás');
