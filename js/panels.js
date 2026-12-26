// "Decorate" and "My books". Both change the shared room object, then ask for a redraw.
import { h, toast, ask } from './util.js';
import { api, send, fileUrl } from './api.js';
import { TONES, FRAMES, WALLPAPERS, ITEMS, SPOTS, PHOTOS } from './options.js';
import { handArt } from './hand.js';
import { tap, chime } from './sound.js';

function panel(title, ...content) {
  const d = h('dialog', { class: 'panel', 'aria-label': title }, h('header', {}, h('h2', {}, title), h('button', { class: 'btn', onclick: () => d.close() }, 'Done')), ...content);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.body.append(d);
  d.showModal(); tap();
  return d;
}
function pickFile(accept, multiple = false) {
  return new Promise((resolve) => { const input = h('input', { type: 'file', accept, multiple, onchange: () => resolve([...input.files]), oncancel: () => resolve([]) }); input.click(); });
}
/** Shrink the photo in the browser first, so the diary stays small. */
async function shrink(file) {
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { throw new Error('That picture could not be read. Try a JPG or PNG.'); }
  const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const c = h('canvas', { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('That picture could not be read.'))), 'image/jpeg', .86));
}

const tryTo = async (fn) => { try { await fn(); } catch (err) { toast(err.message); } };

async function putPhoto(room, slot, redraw) {
  const [file] = await pickFile('image/*');
  if (!file) return false;
  ({ photos: room.photos } = await send('PUT', `photos/${slot}`, await shrink(file), 'image/jpeg'));
  if (slot === 'wallpaper') await saveSettings(room, { wallpaper: 'photo' });
  redraw(); chime();
  return true;
}
async function dropPhoto(room, slot, redraw) {
  ({ photos: room.photos } = await api('DELETE', `photos/${slot}`));
  redraw(); tap();
}
async function saveSettings(room, change) {
  ({ settings: room.settings } = await api('PUT', 'room', { ...room.settings, ...change }));
  document.documentElement.style.setProperty('--skin', room.settings.hand);
}

/** Tapping one frame or poster in the room. */
export function photoPanel(room, slot, redraw) {
  const d = panel(PHOTOS[slot], h('div', { class: 'row' },
    h('button', { class: 'btn main', onclick: () => tryTo(async () => { if (await putPhoto(room, slot, redraw)) d.close(); }) }, 'Choose a photo'),
    room.photos[slot] && h('button', { class: 'btn', onclick: () => tryTo(async () => { await dropPhoto(room, slot, redraw); d.close(); }) }, 'Use the original picture')));
}

export function wallpaperPicker(room, redraw) {
  const box = h('div', { class: 'choices' });
  const fill = () => box.replaceChildren(...Object.entries(WALLPAPERS).map(([k, name]) => h('button', { class: 'btn', 'aria-pressed': String(room.settings.wallpaper === k), onclick: () => tryTo(async () => { await saveSettings(room, { wallpaper: k }); redraw(); tap(); fill(); }) }, name)),
    h('button', { class: 'btn', 'aria-pressed': String(room.settings.wallpaper === 'photo'), onclick: () => tryTo(async () => { await putPhoto(room, 'wallpaper', redraw); fill(); }) }, 'My own photo'));
  fill();
  return box;
}
export const wallpaperPanel = (room, redraw) => panel('PC wallpaper', wallpaperPicker(room, redraw));

export function decoratePanel(room, redraw) {
  const preview = h('div', { class: 'hand-preview' });
  preview.innerHTML = `<svg viewBox="-20 -60 250 330">${handArt}</svg>`;
  const swatches = h('div', { class: 'tones' });
  const custom = h('input', { type: 'color', value: room.settings.hand, 'aria-label': 'Any other skin tone', oninput: () => document.documentElement.style.setProperty('--skin', custom.value), onchange: () => setTone(custom.value) });
  const setTone = (hand) => tryTo(async () => { await saveSettings(room, { hand }); custom.value = hand; fillTones(); });
  const fillTones = () => swatches.replaceChildren(...TONES.map((t, i) => h('button', { class: 'tone', vars: { '--tone': t }, 'aria-label': `Skin tone ${i + 1}`, 'aria-pressed': String(room.settings.hand === t), onclick: () => { tap(); setTone(t); } })), h('label', { class: 'any' }, 'Any tone', custom));
  fillTones();

  const photos = h('div', { class: 'photo-list' });
  const fillPhotos = () => photos.replaceChildren(...Object.entries(PHOTOS).filter(([s]) => s !== 'wallpaper').map(([slot, name]) => h('div', { class: 'photo-row' },
    room.photos[slot] ? h('img', { src: fileUrl(`photos/${slot}?v=${room.photos[slot]}`), alt: '' }) : h('i'), h('span', {}, name),
    h('button', { class: 'btn', onclick: () => tryTo(async () => { await putPhoto(room, slot, redraw); fillPhotos(); }) }, room.photos[slot] ? 'Change' : 'Add photo'),
    room.photos[slot] && h('button', { class: 'btn', onclick: () => tryTo(async () => { await dropPhoto(room, slot, redraw); fillPhotos(); }) }, 'Remove'))));
  fillPhotos();

  const frames = h('div', { class: 'choices' });
  const fillFrames = () => frames.replaceChildren(...Object.entries(FRAMES).map(([k, c]) => h('button', { class: 'tone', vars: { '--tone': c }, 'aria-label': `${k} frames`, 'aria-pressed': String(room.settings.frame === k), onclick: () => tryTo(async () => { await saveSettings(room, { frame: k }); redraw(); tap(); fillFrames(); }) })));
  fillFrames();

  const spots = h('div', { class: 'spots' }, Object.entries(SPOTS).map(([spot, name]) => {
    const select = h('select', { onchange: () => tryTo(async () => { await saveSettings(room, { decor: { ...room.settings.decor, [spot]: select.value } }); redraw(); tap(); }) },
      Object.entries(ITEMS).map(([k, n]) => h('option', { value: k, selected: room.settings.decor[spot] === k }, n)));
    return h('label', {}, name, select);
  }));

  panel('Decorate', h('section', { class: 'hand-section' }, preview, h('div', {}, h('h3', {}, 'My hand'), swatches)),
    h('section', {}, h('h3', {}, 'Things on the shelf'), spots),
    h('section', {}, h('h3', {}, 'Photos'), photos),
    h('section', {}, h('h3', {}, 'Frame colour'), frames),
    h('section', {}, h('h3', {}, 'PC wallpaper'), wallpaperPicker(room, redraw)));
}

export function booksPanel(room, redraw, go) {
  const list = h('ul', { class: 'book-list' }), add = h('button', { class: 'btn main' }, 'Add PDF books');
  const fill = () => list.replaceChildren(...(room.books.length ? room.books.map((b) => h('li', {}, h('strong', {}, b.title), h('small', {}, `${(b.size / 1048576).toFixed(1)} MB, page ${b.page}`),
    h('button', { class: 'btn', onclick: () => { d.close(); go(`#/book/p${b.id}`); } }, 'Read'),
    h('button', { class: 'btn', onclick: () => tryTo(async () => {
      if (!(await ask(`Take “${b.title}” off your shelf? The copy inside this diary is deleted. Your original file stays where it is.`, 'Remove book', 'Keep it'))) return;
      await api('DELETE', `books/${b.id}`); room.books = room.books.filter((x) => x !== b); redraw(); fill();
    }) }, 'Remove'))) : [h('p', {}, 'No books of your own yet. Until you add some, the shelf holds dummy books with made-up text.')]));
  add.onclick = () => tryTo(async () => {
    const files = await pickFile('application/pdf,.pdf', true);
    if (!files.length) return;
    add.disabled = true;
    try {
      for (const [i, f] of files.entries()) {
        add.textContent = `Adding ${i + 1} of ${files.length}`;
        if (f.size > 200 * 1048576) { toast(`${f.name} is bigger than 200 MB`); continue; }
        const title = f.name.replace(/\.pdf$/i, '').replace(/_/g, ' ').slice(0, 150);
        room.books.push((await send('POST', `books?title=${encodeURIComponent(title)}`, f, 'application/pdf')).book);
        fill();
      }
      chime();
    } finally { add.disabled = false; add.textContent = 'Add PDF books'; redraw(); }
  });
  fill();
  const d = panel('My books', h('p', {}, 'Your PDFs take the first places on the shelf and are marked with a gold star.'), list, h('div', { class: 'row' }, add));
}
