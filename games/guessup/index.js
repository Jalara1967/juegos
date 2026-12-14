import { h, go, backButton } from '../../js/ui.js';
import { getThemes } from '../../js/themes.js';
import { picture } from '../../js/pictures.js';
import { illustration, preload } from '../../js/photos.js';
import { celebrate } from '../../js/party.js';

const KEY = 'juegos.guessup.v1';
const TIMES = [30, 60, 90, 120];
// Umbrales de inclinación: 0 = móvil vertical, 1 = pantalla al techo, -1 = pantalla al suelo
const TILT = 0.6, NEUTRAL = 0.35;
const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

function mount(root) {
  const cfg = { themeId: '', time: 60, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  let timer, flashTimer, onTilt, wakeLock, audio, stage, run = 0;

  const show = (...nodes) => { root.replaceChildren(...nodes.filter(Boolean)); window.scrollTo(0, 0); };
  const primary = (text, onclick) => h('button', { className: 'btn primary', onclick }, text);

  function stop() {
    run++;
    clearInterval(timer); clearTimeout(flashTimer);
    if (onTilt) removeEventListener('deviceorientation', onTilt);
    wakeLock?.release().catch(() => {});
    stage?.remove();
    onTilt = wakeLock = stage = undefined;
  }

  function beep(freq) {
    if (!audio) return;
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq; g.gain.value = 0.2;
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.18);
  }

  function setup(note) {
    stop();
    const themes = getThemes().filter(t => t.words.length);
    if (!themes.length) return show(backButton(), h('h1', {}, 'Guess Up'),
      h('p', {}, 'Necesitas al menos una temática.'), primary('Crear temática', () => go('tema/nuevo')));
    if (!themes.some(t => t.id === cfg.themeId)) cfg.themeId = themes[0].id;
    const theme = h('select', { onchange: () => { cfg.themeId = theme.value; } },
      ...themes.map(t => h('option', { value: t.id }, t.name)));
    theme.value = cfg.themeId;
    const time = h('select', { onchange: () => { cfg.time = Number(time.value); } },
      ...TIMES.map(s => h('option', { value: s }, `${s} segundos`)));
    time.value = cfg.time;
    show(backButton(), h('h1', {}, 'Guess Up'),
      h('label', { className: 'row' }, h('span', {}, 'Temática'), theme),
      h('label', { className: 'row' }, h('span', {}, 'Tiempo'), time),
      h('p', { className: 'muted' }, 'Ponte el móvil en la frente, en horizontal. Inclina hacia abajo si aciertas y hacia arriba para pasar.'),
      note && h('p', { className: 'muted' }, note),
      primary('Jugar', () => {
        localStorage.setItem(KEY, JSON.stringify(cfg));
        start(themes.find(t => t.id === cfg.themeId));
      }));
  }

  // Debe llamarse desde un toque: el iPhone solo así deja pedir el permiso del sensor
  async function start(theme) {
    stop();
    const mine = run;
    try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
    let sensor = 'DeviceOrientationEvent' in window;
    if (sensor && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try { sensor = await DeviceOrientationEvent.requestPermission() === 'granted'; } catch { sensor = false; }
    }
    if (mine !== run) return; // se salió mientras respondía al permiso
    navigator.wakeLock?.request('screen').then(l => { if (mine === run) wakeLock = l; else l.release(); }).catch(() => {});

    let queue = shuffle(theme.words), current, playing = false, armed = false, busy = false;
    const results = [];
    const warm = () => queue.slice(-4).forEach(w => preload(theme.name, w.word));
    warm(); // se van descargando durante la cuenta atrás
    const clock = h('strong', {}, '');
    const word = h('div', { className: 'word poster' });
    const answer = ok => {
      if (!playing || busy) return;
      busy = true;
      results.push({ word: picture(current.word).text || current.word, ok });
      beep(ok ? 880 : 330);
      stage.classList.add(ok ? 'ok' : 'pass');
      word.replaceChildren(h('p', { className: 'huge' }, ok ? '¡Acierto!' : 'Pasa'));
      flashTimer = setTimeout(() => { stage.classList.remove('ok', 'pass'); next(); busy = false; }, 700);
    };
    const next = () => {
      if (!queue.length) queue = shuffle(theme.words);
      current = queue.pop();
      const { text } = picture(current.word);
      word.replaceChildren(...[illustration(theme.name, current.word), text && h('p', { className: 'huge' }, text)].filter(Boolean));
      warm();
    };
    const controls = h('div', { className: 'controls' },
      h('button', { className: 'btn', onclick: () => answer(false) }, 'Pasar'),
      h('button', { className: 'btn', onclick: () => answer(true) }, 'Acierto'));
    stage = h('div', { className: 'play' },
      h('div', { className: 'bar' }, h('button', { className: 'back', onclick: () => setup() }, '✕ Salir'), clock), word, controls);
    show();
    document.body.append(stage);

    if (sensor) {
      onTilt = e => {
        if (e.beta == null || e.gamma == null) return;
        const rad = Math.PI / 180, cb = Math.cos(e.beta * rad);
        const screen = cb * Math.cos(e.gamma * rad);   // hacia dónde mira la pantalla
        const side = -cb * Math.sin(e.gamma * rad);    // qué lateral del móvil está arriba
        // Con la rotación bloqueada la página sigue en vertical: se gira el contenido
        if (Math.abs(side) > 0.6) stage.classList.toggle('flip', side < 0);
        if (Math.abs(screen) < NEUTRAL) armed = true;
        else if (armed && playing && !busy && Math.abs(screen) > TILT) { armed = false; answer(screen < 0); }
      };
      addEventListener('deviceorientation', onTilt);
    }

    const countdown = 3000, end = Date.now() + countdown + cfg.time * 1000;
    controls.hidden = true;
    const tick = () => {
      const left = Math.ceil((end - Date.now()) / 1000);
      if (left > cfg.time) {
        word.replaceChildren(h('p', { className: 'muted' }, sensor ? 'A la frente…' : 'Sin sensor: usad los botones'),
          h('p', { className: 'huge' }, String(left - cfg.time)));
        return;
      }
      if (!playing) { playing = true; controls.hidden = false; next(); }
      clock.textContent = `${Math.max(left, 0)} s`;
      if (left <= 0) finish(theme, results);
    };
    tick();
    timer = setInterval(tick, 200);
  }

  function finish(theme, results) {
    beep(220);
    stop();
    const score = results.filter(r => r.ok).length;
    show(backButton(), h('h1', {}, '¡Tiempo!'),
      h('p', { className: 'big center' }, score === 1 ? '1 acierto' : `${score} aciertos`),
      h('ul', { className: 'results' }, ...results.map(r => h('li', { className: r.ok ? 'ok' : 'pass' }, `${r.ok ? '✓' : '↷'} ${r.word}`))),
      primary('Otra vez', () => start(theme)),
      h('button', { className: 'btn', onclick: () => setup() }, 'Cambiar ajustes'));
    if (score) celebrate();
  }

  setup();
  return stop;
}

export default { id: 'guessup', name: 'Guess Up', description: 'Adivina la palabra de tu frente', mount };
