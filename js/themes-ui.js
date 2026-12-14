import { h, go, backButton } from './ui.js';
import * as T from './themes.js';
import { download } from './photos.js';

function downloadButton(label, themes) {
  const button = h('button', { className: 'btn', onclick: async () => {
    button.disabled = true;
    const { total, missing } = await download(themes(), (n, all) => { button.textContent = `Descargando ${n} de ${all}…`; });
    button.disabled = false; button.textContent = label;
    alert(`Imágenes listas: ${total - missing.length} de ${total}.` + (missing.length ? `\nSin imagen: ${missing.slice(0, 25).join(', ')}${missing.length > 25 ? '…' : ''}` : ''));
  } }, label);
  return button;
}

export function themesList(root) {
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
  file.onchange = async () => {
    try {
      const n = T.importThemes(await file.files[0].text());
      alert(`Temáticas importadas: ${n}`);
      root.replaceChildren(); themesList(root);
    } catch { alert('Ese archivo no es una copia de temáticas válida.'); }
    file.value = '';
  };
  async function doExport() {
    const f = new File([T.exportThemes()], 'tematicas.json', { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = h('a', { href: URL.createObjectURL(f), download: f.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  root.append(
    backButton(), h('h1', {}, 'Temáticas'),
    h('button', { className: 'btn primary', onclick: () => go('tema/nuevo') }, '+ Nueva temática'),
    ...T.getThemes().map(t => h('button', { className: 'card', onclick: () => go('tema/' + t.id) },
      h('strong', {}, t.name), h('span', { className: 'muted' }, `${t.words.length} palabras`))),
    downloadButton('Descargar todas las imágenes', T.getThemes),
    h('p', { className: 'muted' }, 'Para jugar con imágenes sin internet. Fuentes: Wikipedia y AniList.'),
    h('button', { className: 'btn', onclick: doExport }, 'Exportar'),
    h('button', { className: 'btn', onclick: () => file.click() }, 'Importar'),
    h('p', { className: 'muted' }, 'Al importar, las temáticas con el mismo nombre se sustituyen.'),
    file);
}

export function themeEdit(root, id) {
  const theme = id === 'nuevo' ? { name: '', words: [] } : T.getTheme(id);
  if (!theme) return go('temas');
  const name = h('input', { type: 'text', value: theme.name, placeholder: 'Nombre de la temática' });
  const text = h('textarea', { value: T.formatWords(theme.words), placeholder: 'Una palabra por línea (o separadas por comas).\nPista opcional: Perro: mascota\nDibujo opcional: Perro 🐶' });
  const count = h('p', { className: 'muted' });
  const update = () => { count.textContent = `${T.parseWords(text.value).length} palabras (las repetidas se quitan)`; };
  text.oninput = update; update();
  root.append(
    backButton('temas'), h('h1', {}, theme.id ? 'Editar temática' : 'Nueva temática'),
    name, text, count,
    h('button', { className: 'btn primary', onclick: () => {
      const words = T.parseWords(text.value);
      if (!name.value.trim() || !words.length) return alert('Pon un nombre y al menos una palabra.');
      T.saveTheme({ id: theme.id, name: name.value.trim(), words });
      go('temas');
    } }, 'Guardar'),
    theme.id && downloadButton('Descargar imágenes', () => [T.getTheme(theme.id)]),
    theme.id && h('button', { className: 'btn danger', onclick: () => {
      if (confirm(`¿Borrar "${theme.name}"?`)) { T.deleteTheme(theme.id); go('temas'); }
    } }, 'Borrar temática'));
}
