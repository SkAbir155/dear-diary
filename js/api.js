// The online demo has no server. This file replaces js/api.js there and keeps everything in the visitor's own browser.
import { HttpError, text, cleanEntry, cleanRoom } from './clean.js';
import { seed } from './samples.js';
import { SONGS } from './songs.js';
import { PHOTOS } from './options.js';

const KEY = 'dear-diary-demo';
const MAX_PHOTO = 3 * 1024 * 1024, MAX_BOOK = 50 * 1024 * 1024;
const clone = (x) => JSON.parse(JSON.stringify(x));
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id);

let data;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { throw new Error('This browser has no room left to save that.'); }
}
function addEntry(e, sample = false) { const entry = { id: data.next++, ...e, sample }; data.entries.push(entry); return entry; }
function load() {
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch { data = null; }
  if (data?.entries && data?.years) return;
  data = { next: 1, years: [], entries: [], room: {}, photos: {}, books: [] };
  seed({ years: () => data.years, addYear: (y) => data.years.push(y), addEntry });
  save();
}
load();

/* ---------- photos and PDF books are files, so they live in IndexedDB ---------- */
const wait = (req) => new Promise((ok, no) => { req.onsuccess = () => ok(req.result); req.onerror = () => no(new Error('This browser could not save the file.')); });
let opened;
const db = () => (opened ??= (() => { const r = indexedDB.open(KEY, 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); return wait(r); })());
const files = async (mode = 'readonly') => (await db()).transaction('files', mode).objectStore('files');
const urls = new Map();
function remember(name, blob) { URL.revokeObjectURL(urls.get(name)); urls.delete(name); if (blob) urls.set(name, URL.createObjectURL(blob)); }
async function putFile(name, blob) { await wait((await files('readwrite')).put(blob, name)); remember(name, blob); }
async function dropFile(name) { await wait((await files('readwrite')).delete(name)); remember(name); }
async function loadFiles() {
  const names = [...Object.keys(data.photos).map((s) => `photos/${s}`), ...data.books.map((b) => `books/${b.id}/file`)];
  for (const n of names) if (!urls.has(n)) remember(n, await wait((await files()).get(n)).catch(() => null));
}

export const fileUrl = (path) => (path.startsWith('music/') ? path : urls.get(path.split('?')[0]) ?? '');
export const whenLocked = () => {};

export async function api(method, path, body) {
  const [name, query] = path.split('?'), [kind, key] = name.split('/'), route = `${method} ${name}`, id = Number(key);
  if (route === 'GET me') return { state: 'open', name: '', note: 'This is a demo: what you add is saved only in this browser.' };
  if (route === 'GET music') return { songs: SONGS };
  if (route === 'GET years') return { years: [...data.years] };
  if (route === 'POST years') {
    if (!Number.isInteger(body.year) || body.year < 1950 || body.year > 2100) throw new HttpError(400, 'Choose a year between 1950 and 2100.');
    if (!data.years.includes(body.year)) { data.years.push(body.year); data.years.sort(); save(); }
    return { years: [...data.years] };
  }
  if (route === 'GET room') { await loadFiles().catch(() => {}); return clone({ settings: cleanRoom(data.room), photos: data.photos, books: data.books }); }
  if (route === 'PUT room') { data.room = cleanRoom(body); save(); return { settings: clone(data.room) }; }
  if (route === 'GET entries') { const year = new URLSearchParams(query).get('year'); return { entries: clone(data.entries.filter((e) => e.date.startsWith(year)).sort(byDate)) }; }
  if (route === 'POST entries') { const entry = addEntry(cleanEntry(body, data.years)); save(); return { entry: clone(entry) }; }
  if (route === 'DELETE samples') { const n = data.entries.length; data.entries = data.entries.filter((e) => !e.sample); save(); return { removed: n - data.entries.length }; }
  const at = kind === 'entries' ? data.entries.findIndex((e) => e.id === id) : kind === 'books' ? data.books.findIndex((b) => b.id === id) : -1;
  if (kind === 'entries') {
    if (at < 0) throw new HttpError(404, 'That event was already deleted.');
    if (method === 'DELETE') { data.entries.splice(at, 1); save(); return {}; }
    data.entries[at] = { id, ...cleanEntry(body, data.years), sample: false }; save();
    return { entry: clone(data.entries[at]) };
  }
  if (kind === 'photos' && method === 'DELETE') { delete data.photos[key]; save(); await dropFile(name); return { photos: { ...data.photos } }; }
  if (kind === 'books' && at >= 0) {
    if (method === 'DELETE') { data.books.splice(at, 1); save(); await dropFile(`books/${id}/file`); return {}; }
    if (Number.isInteger(body.page) && body.page > 0) data.books[at].page = body.page;
    data.books[at].title = text(body.title, 150, 'Title').trim() || data.books[at].title;
    save(); return { book: { ...data.books[at] } };
  }
  throw new HttpError(404, 'Not found.');
}

export async function send(method, path, blob) {
  const [name, query] = path.split('?'), slot = name.split('/')[1];
  if (name === 'books') {
    if (blob.size > MAX_BOOK) throw new HttpError(413, 'Choose a PDF smaller than 50 MB for this demo.');
    if (!(await blob.slice(0, 1024).text()).includes('%PDF-')) throw new HttpError(400, 'That file is not a PDF.');
    const book = { id: data.next++, title: text(new URLSearchParams(query).get('title'), 150, 'Title').trim() || 'Untitled book', size: blob.size, page: 1 };
    await putFile(`books/${book.id}/file`, blob);
    data.books.push(book); save();
    return { book: { ...book } };
  }
  if (!Object.hasOwn(PHOTOS, slot)) throw new HttpError(404, 'Not found.');
  if (blob.size > MAX_PHOTO) throw new HttpError(413, 'That picture is too big.');
  await putFile(name, blob);
  data.photos[slot] = Date.now(); save();
  return { photos: { ...data.photos } };
}
