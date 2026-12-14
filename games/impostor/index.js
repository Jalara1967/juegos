import { h, go, backButton } from '../../js/ui.js';
import { getThemes } from '../../js/themes.js';
import { picture } from '../../js/pictures.js';
import { illustration, preload } from '../../js/photos.js';
import { celebrate, unlockAudio } from '../../js/party.js';

const KEY = 'juegos.impostor.v1';
const MIN = 3, MAX = 20;
const maxImpostors = players => Math.floor((players - 1) / 2);
const used = new Set(); // para no repetir palabra mientras la app siga abierta
const random = n => Math.floor(Math.random() * n);

function loadConfig() {
  return { players: 4, impostors: 1, themeId: '', hint: true, names: [], ...JSON.parse(localStorage.getItem(KEY) || '{}') };
}
function newRound(cfg, theme) {
  let pool = theme.words.filter(w => !used.has(theme.id + w.word));
  if (!pool.length) { theme.words.forEach(w => used.delete(theme.id + w.word)); pool = theme.words; }
  const secret = pool[random(pool.length)];
  used.add(theme.id + secret.word);
  const impostors = new Set();
  while (impostors.size < cfg.impostors) impostors.add(random(cfg.players));
  preload(theme.name, secret.word);
  if (cfg.hint && secret.hint) preload(theme.name, secret.hint);
  return { theme: theme.name, secret, impostors, starter: random(cfg.players) };
}

function mount(root) {
  const cfg = loadConfig();
  const show = (...nodes) => { root.replaceChildren(...nodes.filter(Boolean)); window.scrollTo(0, 0); };
  const quit = () => h('button', { className: 'back', onclick: () => { if (confirm('¿Salir de la partida?')) setup(); } }, '‹ Salir');
  const primary = (text, onclick) => h('button', { className: 'btn primary', onclick }, text);

  const save = () => localStorage.setItem(KEY, JSON.stringify(cfg));
  const playerName = i => cfg.names[i]?.trim() || `Jugador ${i + 1}`;
  const nameInputs = () => Array.from({ length: cfg.players }, (_, i) => h('input', {
    type: 'text', value: cfg.names[i] || '', placeholder: `Jugador ${i + 1}`, maxLength: 20, autocomplete: 'off',
    ariaLabel: `Nombre del jugador ${i + 1}`, oninput: e => { cfg.names[i] = e.target.value; save(); } }));
  function illustrated(theme, raw, prefix = '', className = 'big') {
    const { text } = picture(raw);
    return [illustration(theme, raw), text && h('p', { className }, prefix + text)];
  }

  function stepper(label, key, min, max) {
    const change = d => () => {
      cfg[key] += d;
      cfg.impostors = Math.min(cfg.impostors, maxImpostors(cfg.players));
      setup();
    };
    return h('div', { className: 'row' }, h('span', {}, label),
      h('button', { className: 'btn step', disabled: cfg[key] <= min, onclick: change(-1), ariaLabel: 'Menos ' + label }, '−'),
      h('strong', {}, String(cfg[key])),
      h('button', { className: 'btn step', disabled: cfg[key] >= max, onclick: change(1), ariaLabel: 'Más ' + label }, '+'));
  }

  function setup() {
    const themes = getThemes().filter(t => t.words.length);
    if (!themes.length) return show(backButton(), h('h1', {}, 'El Impostor'),
      h('p', {}, 'Necesitas al menos una temática.'), primary('Crear temática', () => go('tema/nuevo')));
    if (!themes.some(t => t.id === cfg.themeId)) cfg.themeId = themes[0].id;
    const select = h('select', { onchange: () => { cfg.themeId = select.value; } },
      ...themes.map(t => h('option', { value: t.id }, t.name)));
    select.value = cfg.themeId;
    const hint = h('input', { type: 'checkbox', checked: cfg.hint, onchange: () => { cfg.hint = hint.checked; } });
    show(backButton(), h('h1', {}, 'El Impostor'),
      stepper('Jugadores', 'players', MIN, MAX),
      stepper('Impostores', 'impostors', 1, maxImpostors(cfg.players)),
      h('p', { className: 'muted' }, 'Nombres (opcional)'), ...nameInputs(),
      h('label', { className: 'row' }, h('span', {}, 'Temática'), select),
      h('label', { className: 'row' }, h('span', {}, 'Pista para impostores'), hint),
      primary('Empezar', () => {
        save();
        pass(newRound(cfg, themes.find(t => t.id === cfg.themeId)), 0);
      }));
  }

  function pass(round, i) {
    const button = primary('Ver mi palabra', () => reveal(round, i));
    button.disabled = true; // evita que un doble toque destape la palabra del siguiente
    setTimeout(() => { button.disabled = false; }, 600);
    show(quit(), h('div', { className: 'stage' },
      h('p', { className: 'muted' }, 'Pasa el móvil a'), h('h1', {}, playerName(i)),
      h('p', { className: 'muted' }, 'Que nadie más mire la pantalla.')), button);
  }

  function reveal(round, i) {
    const impostor = round.impostors.has(i);
    const last = i === cfg.players - 1;
    show(quit(), h('div', { className: 'stage poster' },
      h('p', { className: 'muted' }, playerName(i)),
      ...(impostor
        ? [h('p', { className: 'big danger' }, 'Eres el impostor'),
           ...(cfg.hint && round.secret.hint ? illustrated(round.theme, round.secret.hint, 'Pista: ', 'hint') : [])]
        : illustrated(round.theme, round.secret.word)).filter(Boolean)),
      primary(last ? 'Ocultar y empezar' : 'Ocultar y pasar', () => last ? talk(round) : pass(round, i + 1)));
  }

  function talk(round) {
    show(quit(), h('div', { className: 'stage' },
      h('p', { className: 'big' }, `Empieza ${playerName(round.starter)}`),
      h('p', {}, 'Por turnos, cada uno dice una pista. Después votad en voz alta quién es el impostor.')),
      primary('Revelar impostores', () => { if (confirm('¿Ya habéis votado?')) { unlockAudio(); result(round); celebrate(); } }));
  }

  function result(round) {
    const who = [...round.impostors].sort((a, b) => a - b).map(playerName).join(', ');
    show(backButton(), h('div', { className: 'stage poster' },
      h('p', { className: 'muted' }, round.impostors.size > 1 ? 'Los impostores eran' : 'El impostor era'),
      h('p', { className: 'big danger' }, who),
      h('p', { className: 'muted' }, 'La palabra era'), ...illustrated(round.theme, round.secret.word).filter(Boolean)),
      primary('Otra ronda', () => {
        const theme = getThemes().find(t => t.id === cfg.themeId);
        pass(newRound(cfg, theme), 0);
      }),
      h('button', { className: 'btn', onclick: setup }, 'Cambiar ajustes'));
  }

  setup();
}

export default { id: 'impostor', name: 'El Impostor', description: 'Descubre quién no sabe la palabra', mount };
