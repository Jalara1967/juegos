// Temáticas: compartidas por todos los juegos, guardadas en el móvil.
// Formato: { id, name, words: [{ word, hint }] }
const KEY = 'juegos.themes.v1';
import PACKS from './packs.js';
import { NEW, MORE } from './packs-extra.js';
import { picture } from './pictures.js';

const lines = text => text.split(';').join('\n');
const MORE_DONE = 'juegos.more.v1';

const SEEDED = 'juegos.seeded.v1';
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Una palabra por línea ("palabra: pista"). Las líneas sin pista admiten comas.
export function parseWords(text) {
  const seen = new Set(), out = [];
  for (const line of text.split(/\r?\n/)) {
    for (const part of line.includes(':') ? [line] : line.split(/[,;]/)) {
      const i = part.indexOf(':');
      const word = (i < 0 ? part : part.slice(0, i)).trim();
      const hint = i < 0 ? '' : part.slice(i + 1).trim();
      const k = word.toLocaleLowerCase('es');
      if (word && !seen.has(k)) { seen.add(k); out.push({ word, hint }); }
    }
  }
  return out;
}
export const formatWords = words => words.map(w => w.hint ? `${w.word}: ${w.hint}` : w.word).join('\n');

const EXAMPLES = [
  ['Animales', 'Perro: mascota\nElefante: grande\nDelfín: agua\nÁguila: vuela\nLeón: melena\nPingüino: frío\nSerpiente: repta\nJirafa: alto\nTiburón: dientes\nCanguro: salto\nBúho: noche\nTortuga: lento\nCaballo: carreras\nAbeja: dulce\nMurciélago: cueva\nCamello: desierto'],
  ['Comida', 'Paella: domingo\nPizza: horno\nTortilla: sartén\nHelado: verano\nSushi: palillos\nHamburguesa: pan\nChocolate: cacao\nSandía: pepitas\nCroquetas: abuela\nEnsalada: verde\nLentejas: cuchara\nChurros: desayuno\nQueso: leche\nPalomitas: cine\nGazpacho: tomate\nJamón: cerdo'],
  ['Profesiones', 'Bombero: fuego\nMédico: bata\nProfesor: aula\nPanadero: madrugar\nPiloto: altura\nPolicía: uniforme\nPeluquero: tijeras\nCocinero: cuchillo\nFontanero: agua\nAstronauta: espacio\nPintor: brocha\nJuez: mazo\nAgricultor: campo\nFotógrafo: enfoque\nCartero: buzón\nDentista: muelas'],
];
const save = list => localStorage.setItem(KEY, JSON.stringify(list));

// Cada temática incluida se añade una sola vez: si la borras, no vuelve
export function getThemes() {
  const raw = localStorage.getItem(KEY);
  const list = raw === null ? [] : JSON.parse(raw);
  const all = [...EXAMPLES, ...Object.entries({ ...PACKS, ...NEW }).map(([name, text]) => [name, lines(text)])];
  const seeded = new Set(JSON.parse(localStorage.getItem(SEEDED) || 'null')
    ?? (raw === null ? [] : EXAMPLES.map(([name]) => name)));
  const fresh = all.filter(([name]) => !seeded.has(name));
  if (fresh.length) {
    for (const [name, text] of fresh) {
      if (!list.some(t => t.name === name)) list.push({ id: newId(), name, words: parseWords(text) });
      seeded.add(name);
    }
    save(list);
    localStorage.setItem(SEEDED, JSON.stringify([...seeded]));
  }
  // Palabras nuevas para temáticas que ya estaban: se añaden una vez, sin repetir
  if (!localStorage.getItem(MORE_DONE)) {
    const key = w => picture(w.word).text.toLocaleLowerCase('es');
    for (const t of list.filter(t => Object.hasOwn(MORE, t.name))) {
      const have = new Set(t.words.map(key));
      t.words.push(...parseWords(lines(MORE[t.name])).filter(w => !have.has(key(w))));
    }
    save(list);
    localStorage.setItem(MORE_DONE, '1');
  }
  return list;
}
export const getTheme = id => getThemes().find(t => t.id === id);
export function saveTheme({ id, name, words }) {
  const list = getThemes(), theme = { id: id || newId(), name, words };
  const i = list.findIndex(t => t.id === theme.id);
  if (i < 0) list.push(theme); else list[i] = theme;
  save(list);
}
export const deleteTheme = id => save(getThemes().filter(t => t.id !== id));

export const exportThemes = () => JSON.stringify({ app: 'juegos', version: 1, themes: getThemes() }, null, 2);
// Las temáticas con el mismo nombre se sustituyen; el resto se añaden.
export function importThemes(json) {
  const data = JSON.parse(json);
  if (!Array.isArray(data?.themes)) throw new Error('formato');
  const incoming = data.themes.map(t => {
    if (typeof t?.name !== 'string' || !Array.isArray(t.words)) throw new Error('formato');
    const words = t.words.filter(w => typeof w?.word === 'string')
      .map(w => ({ word: w.word, hint: typeof w.hint === 'string' ? w.hint : '' }));
    return { name: t.name, words };
  });
  const list = getThemes();
  for (const t of incoming) {
    const old = list.find(o => o.name === t.name);
    if (old) old.words = t.words; else list.push({ id: newId(), ...t });
  }
  save(list);
  return incoming.length;
}
