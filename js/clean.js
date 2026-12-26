// Checks everything a page sends before it is saved. No Node parts here: the online demo runs this file in the browser.
import { FRAMES, WALLPAPERS, ITEMS, SPOTS, DEFAULTS } from './options.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function realDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s;
}
export function text(value, max, label) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new HttpError(400, `${label} must be text.`);
  if (value.length > max) throw new HttpError(400, `${label} is too long (${max} characters at most).`);
  return value;
}
function link(value) {
  const s = text(value, 2000, 'Link').trim();
  let url;
  try { url = new URL(s); } catch { throw new HttpError(400, 'A photo or video link is missing or not a full web address.'); }
  if (url.protocol !== 'https:') throw new HttpError(400, 'Photo and video links must start with https://');
  return url.href;
}
function cleanWidget(w) {
  if (!w || typeof w !== 'object') throw new HttpError(400, 'Unknown item on the page.');
  switch (w.type) {
    case 'sticky': return {
      type: 'sticky', text: text(w.text, 500, 'Sticky note'),
      color: ['yellow', 'blue', 'green', 'pink'].includes(w.color) ? w.color : 'yellow',
    };
    case 'note': return { type: 'note', text: text(w.text, 5000, 'Note') };
    case 'photo': case 'video': return { type: w.type, url: link(w.url), caption: text(w.caption, 200, 'Caption') };
    default: throw new HttpError(400, 'Unknown item on the page.');
  }
}
export function cleanEntry(b, years) {
  const date = b.date, endDate = b.endDate || b.date;
  if (!realDate(date) || !realDate(endDate)) throw new HttpError(400, 'Choose a real date.');
  if (endDate < date) throw new HttpError(400, 'The last day is before the first day.');
  if (date.slice(0, 4) !== endDate.slice(0, 4)) throw new HttpError(400, 'One diary holds one year. Split this event at 31 December.');
  if (!years.includes(Number(date.slice(0, 4)))) throw new HttpError(400, 'There is no diary for that year on the shelf.');
  const title = text(b.title, 120, 'Title').trim();
  if (!title) throw new HttpError(400, 'Give the event a title.');
  if (b.widgets !== undefined && !Array.isArray(b.widgets)) throw new HttpError(400, 'Unknown item on the page.');
  const widgets = b.widgets ?? [];
  if (widgets.length > 40) throw new HttpError(400, 'A page can hold 40 items at most.');
  return { date, endDate, title, text: text(b.text, 20000, 'Text'), sticker: text(b.sticker, 16, 'Sticker'), widgets: widgets.map(cleanWidget) };
}

export function cleanRoom(b) {
  const pick = (list, value, fallback) => (Object.hasOwn(list, value) ? value : fallback);
  return {
    hand: /^#[0-9a-f]{6}$/i.test(b.hand) ? b.hand : DEFAULTS.hand,
    frame: pick(FRAMES, b.frame, DEFAULTS.frame),
    wallpaper: b.wallpaper === 'photo' ? 'photo' : pick(WALLPAPERS, b.wallpaper, DEFAULTS.wallpaper),
    decor: Object.fromEntries(Object.keys(SPOTS).map((s) => [s, pick(ITEMS, b.decor?.[s], DEFAULTS.decor[s])])),
  };
}
