import { h, move, toast, narrow, calm } from './util.js';
import { api, whenLocked } from './api.js';
import { drawRoom, drawDiaries, diaryColour, fitRoom } from './room.js';
import { World } from './world.js';
import { Pets } from './pets.js';
import { showDoor, openDoor } from './door.js';
import { Book } from './book.js';
import { Reader } from './reader.js';
import { DUMMIES } from './library.js';
import { PHOTOS } from './options.js';
import { decoratePanel, booksPanel, photoPanel, wallpaperPanel } from './panels.js';
import { Radio } from './radio.js';
import { tap, thud, chime, click, soundOn, toggleSound } from './sound.js';

const $ = (id) => document.getElementById(id);
const stage = $('room'), hud = $('hud'), desk = $('desk'), root = document.documentElement;
let room = null, world = null, book = null, pets = null, busy = false, talk, greeting = '', pan = 0;

/* ---------- light: sky, curtains, ceiling light and desk lamp together ---------- */
const SKIES = ['day', 'dusk', 'night'];
const hour = new Date().getHours();
root.dataset.sky = hour >= 7 && hour < 17 ? 'day' : hour >= 5 && hour < 19 ? 'dusk' : 'night';
const isOn = (name) => root.dataset[name] === 'on';
function set(name, on) { root.dataset[name] = on ? 'on' : 'off'; localStorage.setItem(name, root.dataset[name]); shade(); }
function shade() {
  const sun = isOn('curtain') ? { day: .22, dusk: .1, night: 0 }[root.dataset.sky] : { day: .6, dusk: .3, night: .06 }[root.dataset.sky];
  const dark = isOn('light') ? (isOn('curtain') ? .1 : .03) : Math.max(.05, .74 - sun - (isOn('lamp') ? .12 : 0));
  root.style.setProperty('--dark', dark.toFixed(2));
}
for (const [name, start] of [['lamp', true], ['light', true], ['curtain', false], ['fan', false]]) root.dataset[name] = localStorage.getItem(name) ?? (start ? 'on' : 'off'); // curtain "on" means closed
shade();

/* ---------- the room ---------- */
const say = (line) => { if (talk) talk.textContent = line; };
const TOYS = {
  lamp() { set('lamp', !isOn('lamp')); click(); },
  light() { set('light', !isOn('light')); click(); say(isOn('light') ? 'Light on.' : 'Light off.'); },
  fan() { set('fan', !isOn('fan')); world.setFan(isOn('fan')); say(isOn('fan') ? 'Hold on to your homework.' : 'The fan slows down.'); },
  window() { root.dataset.sky = SKIES[(SKIES.indexOf(root.dataset.sky) + 1) % 3]; shade(); tap(); },
  curtain() { set('curtain', !isOn('curtain')); tap(); say(isOn('curtain') ? 'Curtains closed. Cosy.' : 'Good morning, room.'); },
  drawer(el) { el.classList.toggle('open'); thud(); },
  wallpaper: () => wallpaperPanel(room, draw),
  trophy: chime, star: chime, ball: thud, blanket: tap,
};

function draw() {
  world?.stop();
  const svg = drawRoom(stage, room);
  world = new World(svg, { say, onPan: panBy });
  world.onLampBroken = () => { root.dataset.lamp = 'off'; shade(); }; // not saved: a reload mends the lamp
  world.fan = isOn('fan'); world.wind = world.fan ? 1 : 0;
  fit();
  if (!book) world.start();
}
let seen = 0;
const fit = () => { ({ pan, seen } = fitRoom(world.svg, pan)); world.onPan = seen ? panBy : null; };
function panBy(dx) { pan += dx * seen / innerWidth; fit(); }
addEventListener('resize', () => { if (world) fit(); });

function enterRoom(name, open, note = '') {
  greeting = `Welcome back${name && `, ${name}`}. ${innerWidth / innerHeight < .9 ? 'Swipe the wall to look around.' : 'Your diaries are the ones glowing.'}${note && ` ${note}`}`;
  talk = h('p', { class: 'talk', 'aria-live': 'polite' }, greeting);
  const sound = h('button', { class: 'btn', onclick: () => { sound.textContent = toggleSound() ? 'Sound on' : 'Sound off'; } }, soundOn() ? 'Sound on' : 'Sound off');
  hud.replaceChildren(h('div', { class: 'corner' },
    h('button', { class: 'btn', onclick: () => booksPanel(room, draw, go) }, 'My books'),
    h('button', { class: 'btn', onclick: () => decoratePanel(room, draw) }, 'Decorate'),
    sound, !open && h('button', { class: 'btn', onclick: leave }, 'Lock the door')), talk);
  root.style.setProperty('--skin', room.settings.hand);
  draw();
  stage.hidden = hud.hidden = false;

  const act = (e) => {
    if (e.target.closest('.cat')) { world.petCat(); return say('Mishti is purring.'); }
    const open = e.target.closest('[data-open]');
    if (open) return go(open.dataset.open);
    if (e.target.closest('.add-year')) return askYear();
    const t = e.target.closest('.toy');
    if (!t) return;
    say(t.dataset.line);
    const id = t.dataset.toy;
    if (id in PHOTOS && id !== 'wallpaper') photoPanel(room, id, draw); else (TOYS[id] ?? tap)(t);
    t.classList.remove('poked'); void t.getBoundingClientRect(); t.classList.add('poked');
  };
  stage.onclick = act;
  stage.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[role=button]')) { e.preventDefault(); act(e); } };
  stage.onpointerover = (e) => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    say(e.target.closest('[data-line]')?.dataset.line ?? greeting);
  };
}

function askYear() {
  tap();
  const input = h('input', { type: 'number', min: '1950', max: '2100', required: true, value: String(Math.max(...room.years) + 1) });
  const d = h('dialog', { class: 'ask' },
    h('form', { onsubmit: async (e) => {
      e.preventDefault();
      try {
        ({ years: room.years } = await api('POST', 'years', { year: Number(input.value) }));
        $('diaries').innerHTML = drawDiaries(room.years);
        d.close(); chime(); toast(`The ${input.value} diary is on the shelf`);
      } catch (err) { toast(err.message); }
    } },
    h('label', {}, 'Which year is the new diary for?', input),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => d.close() }, 'Cancel'), h('button', { class: 'btn main' }, 'Add diary'))));
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal(); input.select();
}

async function leave() {
  try { await api('POST', 'logout'); location.replace('/'); } catch (err) { toast(err.message); }
}

/* ---------- walking up to the shelf and back ---------- */
let camera = null, saving;
const onShelf = (key) => stage.querySelector(`[data-open="#/${key}"]`); // may be missing: thrown and broken, or past the end of the shelf

async function makeVolume(route) {
  if (route.year) return new Book({ year: route.year, entries: (await api('GET', `entries?year=${route.year}`)).entries, colour: diaryColour(route.year), go });
  const b = route.book;
  const onPage = b.id && ((page) => { b.page = page; clearTimeout(saving); saving = setTimeout(() => api('PUT', `books/${b.id}`, { page }).catch(() => {}), 600); });
  return new Reader({ book: b, go, onPage, colour: b.id ? '#3f8f92' : `var(--book-${b.n % 6 + 1})` });
}

async function pickUp(route) {
  book = await makeVolume(route);
  const el = onShelf(book.key), spine = el?.querySelector('.spine') ?? el;
  document.body.classList.add('reading');
  desk.hidden = false;
  desk.replaceChildren(book.el);
  book.el.style.visibility = 'hidden';
  tap();

  // slide the book out, move the camera in, then swap the drawing for the real one
  let height = innerHeight * .5;
  const jobs = [move(desk, [{ backgroundColor: 'transparent' }, { backgroundColor: '#10162fb8' }], 950)];
  if (spine) {
    const r = spine.getBoundingClientRect(), s = Math.min(3.2, innerHeight * .6 / r.height);
    camera = `translate(${innerWidth / 2 - (r.left + r.width / 2) * s}px, ${innerHeight / 2 - (r.top + r.height / 2) * s}px) scale(${s})`;
    height = r.height * s;
    stage.style.transformOrigin = '0 0';
    spine.classList.add('out');
    jobs.push(move(stage, [{ transform: 'none' }, { transform: camera }], 950));
  }
  await Promise.all(jobs);
  world.stop();
  book.el.style.visibility = '';
  if (spine) spine.style.visibility = 'hidden';
  await book.arrive(height);
}

async function putBack() {
  const b = book, el = onShelf(b.key), spine = el?.querySelector('.spine') ?? el;
  pets?.leave(); pets = null;
  world.start();
  await b.depart(spine?.getBoundingClientRect().height || 400);
  if (spine) { spine.style.visibility = ''; spine.classList.remove('out'); }
  desk.replaceChildren();
  await Promise.all([camera && move(stage, [{ transform: camera }, { transform: 'none' }], 800), move(desk, [{ backgroundColor: '#10162fb8' }, { backgroundColor: 'transparent' }], 700)]);
  reset();
  el?.focus({ preventScroll: true });
}
function reset() {
  pets?.leave(); pets = null;
  desk.hidden = true; desk.replaceChildren();
  book = null; camera = null;
  stage.style.transform = '';
  for (const el of stage.querySelectorAll('.out')) { el.classList.remove('out'); el.style.visibility = ''; }
  document.body.classList.remove('reading');
  world?.start();
}

/* ---------- addresses: #/2026  #/2026/q1  #/2026/12  #/2026/12/23  #/book/d3 ---------- */
function parse(hash) {
  const key = hash.match(/^#\/book\/([dp]\d{1,9})$/)?.[1];
  if (key) {
    const mine = room.books.find((b) => `p${b.id}` === key);
    const found = mine ? Object.assign(mine, { key }) : DUMMIES.find((b) => b.key === key);
    return found ? { key: `book/${key}`, book: found } : null;
  }
  const m = hash.match(/^#\/(\d{4})(?:\/(?:q([1-4])|(\d{1,2})(?:\/(\d{1,2}))?))?$/);
  if (!m) return null;
  const [year, q, month, day] = m.slice(1).map((x) => (x ? Number(x) : 0));
  if (!room.years.includes(year) || month > 12 || (day && day > new Date(year, month, 0).getDate()) || (m[3] && !month)) return null;
  return { key: String(year), year, q, month, day };
}
const go = (hash) => { if (location.hash === hash) follow(); else location.hash = hash; };

let current = '#/';
async function follow() {
  if (busy) return;
  busy = true;
  let target;
  try {
    target = location.hash;
    if (book && !(await book.mayLeave())) { history.replaceState(null, '', current); return; }
    current = target;
    const route = parse(target);
    if (book && route?.key !== book.key) await putBack();
    if (route) {
      if (!book) await pickUp(route);
      await book.show(route);
      pets ??= new Pets(book.el, book.body, say);
    }
  } catch (err) {
    toast(err.message);
    if (!book?.shown) { reset(); history.replaceState(null, '', current = '#/'); }
  } finally { busy = false; }
  if (location.hash !== target && location.hash !== current) follow(); // moved on while the animation played
}

addEventListener('hashchange', follow);
addEventListener('beforeunload', (e) => { if (book?.dirty) e.preventDefault(); });
addEventListener('keydown', (e) => {
  if (!book || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') book.back(); else book.key_?.(e);
});

/* ---------- start ---------- */
async function start() {
  const me = await api('GET', 'me');
  const letIn = async (name, viaDoor) => {
    const [{ years }, rest] = await Promise.all([api('GET', 'years'), api('GET', 'room')]);
    room = { years, ...rest };
    enterRoom(name, me.state === 'open', me.note);
    api('GET', 'music').then(({ songs }) => { if (songs.length) new Radio(songs); }).catch(() => {}); // no music is no reason to stop
    if (viaDoor) await openDoor();
    else if (!calm() && !narrow()) move(stage, [{ transform: 'scale(1.08)' }, { transform: 'none' }], 900).then(() => { if (!book) stage.style.transform = ''; });
    follow();
  };
  if (me.state === 'in' || me.state === 'open') return letIn(me.name, false);
  showDoor(me.state, (name) => letIn(name, true));
}
whenLocked(() => {
  if (book?.dirty) return toast('You were logged out. Copy your text, then reload the page to log in.');
  location.reload();
});
start().catch((err) => toast(err.message));
