import { h, backButton } from '../../js/ui.js';
import { getThemes } from '../../js/themes.js';
import { picture } from '../../js/pictures.js';
import { unlockAudio, tone, keepAwake, shuffle, celebrate } from '../../js/party.js';
import CARDS from './cards.js';

const KEY = 'juegos.prohibida.v1';
const classic = () => CARDS.split(';').map(c => { const [word, banned] = c.split(':'); return { word, banned: banned.split(',') }; });
const fromTheme = t => t.words.map(w => ({ word: picture(w.word).text, banned: w.hint ? [picture(w.hint).text] : [] })).filter(c => c.word);

function mount(root) {
  const cfg = { themeId: '', time: 60, turns: 3, teams: ['', ''], ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  let timer, game;
  const show = (...nodes) => { root.replaceChildren(...nodes.filter(Boolean)); window.scrollTo(0, 0); };
  const primary = (text, onclick) => h('button', { className: 'btn primary', onclick }, text);
  const stop = () => { clearInterval(timer); keepAwake(false); };
  const team = i => cfg.teams[i]?.trim() || `Equipo ${i + 1}`;
  const quit = () => h('button', { className: 'back', onclick: () => { if (confirm('¿Salir de la partida?')) setup(); } }, '‹ Salir');
  const scores = () => h('div', {}, ...[0, 1].map(i => h('p', { className: 'row' }, h('span', {}, team(i)), h('strong', {}, String(game.score[i])))));

  function select(key, options, parse = v => v) {
    const el = h('select', { onchange: () => { cfg[key] = parse(el.value); } },
      ...options.map(([value, label]) => h('option', { value }, label)));
    el.value = cfg[key];
    return el;
  }

  function setup() {
    stop();
    const themes = getThemes().filter(t => t.words.length);
    if (!themes.some(t => t.id === cfg.themeId)) cfg.themeId = '';
    show(backButton(), h('h1', {}, 'Palabra prohibida'),
      ...[0, 1].map(i => h('input', { type: 'text', value: cfg.teams[i] || '', placeholder: `Equipo ${i + 1}`, maxLength: 20,
        ariaLabel: `Nombre del equipo ${i + 1}`, oninput: e => { cfg.teams[i] = e.target.value; } })),
      h('label', { className: 'row' }, h('span', {}, 'Cartas'), select('themeId', [['', 'Clásicas (4 prohibidas)'], ...themes.map(t => [t.id, t.name])])),
      h('label', { className: 'row' }, h('span', {}, 'Tiempo'), select('time', [30, 60, 90].map(s => [s, `${s} segundos`]), Number)),
      h('label', { className: 'row' }, h('span', {}, 'Turnos por equipo'), select('turns', [1, 2, 3, 4, 5].map(n => [n, String(n)]), Number)),
      h('p', { className: 'muted' }, 'Describe la palabra a tu equipo sin decir las prohibidas. Alguien del otro equipo mira la pantalla y vigila.'),
      primary('Jugar', () => {
        localStorage.setItem(KEY, JSON.stringify(cfg));
        const theme = themes.find(t => t.id === cfg.themeId);
        const deck = theme ? fromTheme(theme) : classic();
        game = { deck, queue: shuffle(deck), turn: 0, score: [0, 0] };
        ready();
      }));
  }

  function ready() {
    stop();
    if (game.turn >= cfg.turns * 2) return end();
    const t = game.turn % 2;
    show(quit(), h('div', { className: 'stage' }, h('p', { className: 'muted' }, `Turno ${Math.floor(game.turn / 2) + 1} de ${cfg.turns}`),
      h('h1', {}, team(t)), h('p', {}, `Pasa el móvil a quien describe. Vigila alguien de ${team(1 - t)}.`)),
      scores(), primary('Empezar turno', play));
  }

  function play() {
    unlockAudio(); keepAwake(true);
    const t = game.turn % 2, end = Date.now() + cfg.time * 1000;
    let points = 0, locked = false;
    const clock = h('strong', {}, `${cfg.time} s`), count = h('strong', {}, '0 puntos'), card = h('div', { className: 'stage poster' });
    const next = () => {
      if (!game.queue.length) game.queue = shuffle(game.deck);
      const c = game.queue.pop();
      card.replaceChildren(h('p', { className: 'big' }, c.word),
        ...(c.banned.length ? [h('p', { className: 'muted' }, 'Prohibido decir'), ...c.banned.map(b => h('p', { className: 'banned' }, b))]
          : [h('p', { className: 'muted' }, 'Prohibido decir la palabra')]));
    };
    const act = (delta, freq) => () => {
      if (locked) return;
      locked = true; setTimeout(() => { locked = false; }, 350); // evita dobles toques
      points += delta; count.textContent = `${points} puntos`; tone(freq, 0.15); next();
    };
    show(quit(), h('div', { className: 'bar' }, count, clock), card,
      h('div', { className: 'controls' },
        h('button', { className: 'btn danger', onclick: act(-1, 200) }, 'Fallo −1'),
        h('button', { className: 'btn', onclick: act(0, 440) }, 'Pasar'),
        h('button', { className: 'btn primary', onclick: act(1, 880) }, 'Acierto +1')));
    next();
    timer = setInterval(() => {
      if (!clock.isConnected) return stop(); // se salió del turno
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      clock.textContent = `${left} s`;
      if (left) return;
      stop(); tone(180, 0.8, 'sawtooth', 0.4);
      game.score[t] += points; game.turn++;
      show(quit(), h('div', { className: 'stage' }, h('p', { className: 'muted' }, team(t)), h('h1', {}, '¡Tiempo!'),
        h('p', { className: 'big' }, `${points} puntos`)), scores(),
        primary(game.turn >= cfg.turns * 2 ? 'Ver resultado' : 'Siguiente turno', ready));
    }, 200);
  }

  function end() {
    const [a, b] = game.score;
    show(backButton(), h('div', { className: 'stage' }, h('div', { className: 'picture' }, a === b ? '🤝' : '🏆'),
      h('p', { className: 'big' }, a === b ? '¡Empate!' : `Gana ${team(a > b ? 0 : 1)}`)), scores(),
      primary('Nueva partida', setup));
    celebrate();
  }

  setup();
  return stop;
}

export default { id: 'prohibida', name: 'Palabra prohibida', description: 'Descríbela sin decir lo prohibido', mount };
