// Imágenes reales: Wikipedia y, para anime, AniList. Se guardan en el móvil para usarlas sin internet.
import { h } from './ui.js';
import { picture } from './pictures.js';
import { EN, ES, ANIME, SKIP } from './photo-titles.js';

const KEY = 'juegos.photos.v1';
const found = JSON.parse(localStorage.getItem(KEY) || '{}'); // búsqueda -> dirección ('' = no hay)
const pending = new Map();

function query(theme, raw) {
  const { text } = picture(raw);
  if (!text || SKIP.includes(theme)) return null;
  if (/anime|manga/i.test(theme)) return ['anime', ANIME[text] || text];
  const title = EN[theme] ? (EN[theme][text] || text) : (ES[text] || text);
  if (title.startsWith('es:')) return ['es', title.slice(3)];
  return [EN[theme] ? 'en' : 'es', title];
}

async function search(source, title) {
  let res;
  if (source === 'anime') {
    res = await fetch('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'query($s:String){Character(search:$s,sort:[SEARCH_MATCH,FAVOURITES_DESC]){image{large}}}', variables: { s: title } }) });
    if (res.status === 404) return '';
  } else {
    res = await fetch(`https://${source}.wikipedia.org/w/api.php?` + new URLSearchParams({ action: 'query', format: 'json', origin: '*',
      redirects: '1', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '500', pilicense: 'any', titles: title }));
  }
  if (!res.ok) throw Object.assign(new Error('http'), { wait: res.status === 429 ? Number(res.headers.get('Retry-After')) || 30 : 0 });
  const data = await res.json();
  return (source === 'anime' ? data.data?.Character?.image?.large : Object.values(data.query?.pages || {})[0]?.thumbnail?.source) || '';
}

// Devuelve la dirección de la imagen, '' si no existe. Lanza error si no hay conexión.
export function lookup(theme, raw) {
  const q = query(theme, raw);
  if (!q) return Promise.resolve('');
  const key = q.join(':');
  if (key in found) return Promise.resolve(found[key]);
  if (!pending.has(key)) pending.set(key, search(...q).then(url => {
    found[key] = url; localStorage.setItem(KEY, JSON.stringify(found));
    return url;
  }).finally(() => pending.delete(key)));
  return pending.get(key);
}

const blobs = new Map();
async function source(url) {
  if (blobs.has(url)) return blobs.get(url);
  try {
    const cache = await caches.open('juegos.img');
    let res = await cache.match(url);
    if (!res) {
      res = await fetch(url, { mode: 'cors' });
      if (!res.ok) return url;
      await cache.put(url, res.clone());
    }
    const local = URL.createObjectURL(await res.blob());
    blobs.set(url, local);
    return local;
  } catch { return url; }
}

export const preload = (theme, raw) => lookup(theme, raw).then(u => u && source(u)).catch(() => {});

// Muestra el emoji mientras llega la imagen (o si no la hay)
export function illustration(theme, raw) {
  const box = h('div', { className: 'picture', ariaHidden: 'true' }, picture(raw).emoji);
  lookup(theme, raw).then(async url => {
    if (!url) return;
    const img = h('img', { className: 'photo', alt: '' });
    img.onload = () => box.replaceChildren(img);
    img.src = await source(url);
  }).catch(() => {});
  return box;
}

// Descarga todas las imágenes de unas temáticas, de tres en tres
export async function download(themes, onProgress) {
  const jobs = themes.filter(t => !SKIP.includes(t.name)).flatMap(t => t.words.map(w => [t.name, w.word]));
  const missing = [];
  let done = 0, failed = 0;
  const worker = async () => {
    for (let job; (job = jobs[done + failed]) !== undefined;) {
      done++;
      for (let attempt = 0; ; attempt++) {
        try {
          const url = await lookup(...job);
          if (url) await source(url); else missing.push(picture(job[1]).text);
          break;
        } catch (e) {
          if (attempt >= 2 || !navigator.onLine) { missing.push(picture(job[1]).text); break; }
          await new Promise(r => setTimeout(r, (e.wait || 2) * 1000));
        }
      }
      onProgress(done, jobs.length);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return { total: jobs.length, missing };
}
