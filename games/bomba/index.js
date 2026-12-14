import { h, go, backButton } from '../../js/ui.js';
import { getThemes } from '../../js/themes.js';
import { unlockAudio, tone, keepAwake, shuffle } from '../../js/party.js';

const KEY = 'juegos.bomba.v1';
// Segundos mínimos y máximos; el momento exacto es secreto
const FUSES = { corta: [10, 30], media: [20, 60], larga: [40, 90] };

function mount(root) {
  const cfg = { themeId: '', fuse: 'media', ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  let boom, ticker, bag = [];
  const show = (...nodes) => { root.replaceChildren(...nodes.filter(Boolean)); window.scrollTo(0, 0); };
  const primary = (text, onclick) => h('button', { className: 'btn primary', onclick }, text);
  const stop = () => { clearTimeout(boom); clearTimeout(ticker); keepAwake(false); };

  function setup() {
    stop();
    const themes = getThemes();
    if (!themes.length) return show(backButton(), h('h1', {}, 'La bomba'),
      h('p', {}, 'Necesitas al menos una temática.'), primary('Crear temática', () => go('tema/nuevo')));
    if (!themes.some(t => t.id === cfg.themeId)) cfg.themeId = '';
    const theme = h('select', { onchange: () => { cfg.themeId = theme.value; } },
      h('option', { value: '' }, 'Al azar'), ...themes.map(t => h('option', { value: t.id }, t.name)));
    theme.value = cfg.themeId;
    const fuse = h('select', { onchange: () => { cfg.fuse = fuse.value; } },
      ...Object.entries(FUSES).map(([k, [a, b]]) => h('option', { value: k }, `${k[0].toUpperCase() + k.slice(1)} (${a}-${b} s)`)));
    fuse.value = cfg.fuse;
    show(backButton(), h('h1', {}, 'La bomba'),
      h('label', { className: 'row' }, h('span', {}, 'Categoría'), theme),
      h('label', { className: 'row' }, h('span', {}, 'Mecha'), fuse),
      h('p', { className: 'muted' }, 'Di algo de la categoría y pasa el móvil. No vale repetir. Pierde quien lo tenga cuando explote.'),
      primary('Encender la mecha', () => { localStorage.setItem(KEY, JSON.stringify(cfg)); light(); }));
  }

  function category() {
    const themes = getThemes();
    const chosen = themes.find(t => t.id === cfg.themeId);
    if (chosen) return chosen.name;
    if (!bag.length) bag = shuffle(themes.map(t => t.name));
    return bag.pop();
  }

  function light() {
    stop(); unlockAudio(); keepAwake(true);
    const [min, max] = FUSES[cfg.fuse] || FUSES.media;
    const name = category(), start = Date.now();
    show(h('button', { className: 'back', onclick: setup }, '‹ Salir'),
      h('div', { className: 'stage poster' }, h('p', { className: 'muted' }, 'Categoría'), h('p', { className: 'big' }, name),
        h('div', { className: 'picture ticking' }, '💣')));
    const tick = () => {
      tone(900, 0.05, 'square', 0.15);
      // Se acelera según pasa el tiempo, sin delatar cuánto queda
      ticker = setTimeout(tick, Math.max(250, 900 - (Date.now() - start) / 80));
    };
    tick();
    boom = setTimeout(() => explode(name), (min + Math.random() * (max - min)) * 1000);
  }

  function explode(name) {
    stop();
    tone(90, 1.2, 'sawtooth', 0.6); tone(55, 1.4, 'square', 0.4);
    navigator.vibrate?.(600);
    show(backButton(), h('div', { className: 'stage boom' }, h('div', { className: 'picture' }, '💥'),
      h('p', { className: 'big danger' }, '¡BOOM!'), h('p', {}, 'Pierde quien tenga el móvil.'), h('p', { className: 'muted' }, name)),
      primary('Otra ronda', light), h('button', { className: 'btn', onclick: setup }, 'Cambiar ajustes'));
  }

  setup();
  return stop;
}

export default { id: 'bomba', name: 'La bomba', description: 'Responde y pásala antes de que explote', mount };
