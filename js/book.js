import { h, move, toast, ask, narrow, calm, MONTHS, QUARTERS, iso, daysIn, parts, today, dayName, rangeName } from './util.js';
import { api } from './api.js';
import { photo, video } from './media.js';
import { chime, tap } from './sound.js';
import { Volume } from './volume.js';

const STICKERS = ['📖', '✈️', '🏖️', '⛰️', '🎂', '🎉', '🎓', '📚', '💻', '🎮', '🏏', '⚽', '🎬', '🎵', '🍛', '☕', '🌧️', '🌙', '🐱', '❤️'];
const COLOURS = ['yellow', 'blue', 'green', 'pink'];

export class Book extends Volume {
  constructor({ year, entries, colour, go }) {
    super({ key: String(year), colour, plate: [String(year), 'Dear Diary'] });
    Object.assign(this, { year, entries, go, route: null, draft: null, openId: null });
    this.tabs = h('nav', { class: 'tabs', 'aria-label': 'Months' });
    this.boards.after(this.tabs);
  }
  closing() { this.tabs.classList.remove('ready'); }

  async show(route) {
    const place = (r) => (r.month ? r.month + r.day / 100 : r.q ? (r.q - 1) * 3 + .5 : 0);
    const direction = this.route ? Math.sign(place(route) - place(this.route)) : 1;
    if (!this.route || route.month !== this.route.month || route.day !== this.route.day) this.openId = null;
    this.route = route;
    this.draft = null; this.dirty = false;
    await this.turnTo(...this.pages(), direction);
    this.shown = true;
    this.body.classList.remove('closed');
    this.drawTabs(); this.drawTrail();
    this.tabs.classList.add('ready');
  }
  refresh(direction = 0) { this.drawTabs(); return this.turnTo(...this.pages(), direction); }

  pages() {
    const { q, month, day } = this.route;
    if (this.draft) return this.editor();
    if (day) return this.dayPages();
    if (month) return this.monthPages();
    if (q) return this.quarterPages();
    return this.indexPages();
  }

  back() {
    const { q, month, day } = this.route ?? {};
    if (this.draft) return this.cancelEdit();
    this.go(day ? this.href(month) : month || q ? this.href() : '#/');
  }
  async mayLeave() {
    if (!this.dirty) return true;
    const leave = await ask('This page has writing you have not saved.', 'Discard it', 'Keep writing');
    if (leave) this.dirty = false;
    return leave;
  }

  /* ---------- shared bits ---------- */

  href(month, day) { return `#/${this.year}${month ? `/${month}` : ''}${day ? `/${day}` : ''}`; }
  between(from, to) { return this.entries.filter((e) => e.date <= to && e.endDate >= from); }
  inMonth(m) { return this.between(iso(this.year, m, 1), iso(this.year, m, daysIn(this.year, m))); }

  drawTrail() {
    const { q, month, day } = this.route;
    const b = (label, hash) => h('button', { class: 'btn', onclick: () => this.go(hash) }, label);
    this.trail.replaceChildren(...[
      b('Back to shelf', '#/'), (q || month) && b(`${this.year} index`, this.href()), day && b(MONTHS[month - 1], this.href(month)),
    ].filter(Boolean));
  }
  drawTabs() {
    this.tabs.replaceChildren(...MONTHS.map((name, i) => h('button', {
      class: `tab q${Math.floor(i / 3) + 1}${this.inMonth(i + 1).length ? ' has' : ''}`,
      'aria-current': this.route.month === i + 1 ? 'page' : undefined,
      'aria-label': name, onclick: () => this.go(this.href(i + 1)),
    }, name.slice(0, 3))));
    if (narrow()) { const t = this.tabs.querySelector('[aria-current]'); if (t) this.tabs.scrollLeft = t.offsetLeft - this.tabs.clientWidth / 2; }
  }

  calendar(m, small) {
    const lead = (new Date(this.year, m - 1, 1).getDay() + 6) % 7; // weeks start on Monday
    const cells = Array.from({ length: lead }, () => h('span'));
    const events = this.inMonth(m);
    for (let d = 1; d <= daysIn(this.year, m); d++) {
      const date = iso(this.year, m, d);
      const here = events.filter((e) => e.date <= date && e.endDate >= date);
      const cls = `day${here.length ? ' has' : ''}${date === today() ? ' today' : ''}`;
      if (small) cells.push(h('i', { class: cls }));
      else cells.push(h('button', { class: cls, 'aria-label': `${d} ${MONTHS[m - 1]}${here.length ? `, ${here.map((e) => e.title).join(', ')}` : ''}`, onclick: () => this.go(this.href(m, d)) },
        String(d), here.length ? h('small', { 'aria-hidden': 'true' }, here[0].sticker || '📖') : null));
    }
    return h('div', { class: small ? 'cal small' : 'cal' }, !small && ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => h('b', {}, d)), cells);
  }

  eventList(events, empty) {
    if (!events.length) return h('p', { class: 'empty' }, empty);
    return h('ul', { class: 'events' }, events.map((e) => {
      const [, m, d] = parts(e.date);
      return h('li', {}, h('button', { onclick: () => this.go(this.href(m, d)) },
        h('span', { class: 'sticker', 'aria-hidden': 'true' }, e.sticker || '📖'),
        h('span', {}, h('strong', {}, e.title), h('small', {}, rangeName(e)))));
    }));
  }

  /* ---------- index, quarter, month ---------- */

  indexPages() {
    const quarter = (q) => h('section', { class: `quarter q${q}` },
      h('button', { class: 'quarter-name', onclick: () => this.go(`#/${this.year}/q${q}`) }, QUARTERS[q - 1]),
      h('div', { class: 'months' }, [1, 2, 3].map((i) => {
        const m = (q - 1) * 3 + i, events = this.inMonth(m);
        const stickers = [...new Set(events.map((e) => e.sticker || '📖'))].slice(0, 3).join('');
        return h('button', { class: `month${events.length ? ' has' : ''}`, onclick: () => this.go(this.href(m)) },
          h('span', { class: 'month-name' }, MONTHS[m - 1]), this.calendar(m, true),
          h('span', { class: 'month-foot' }, events.length ? `${stickers} ${events.length} ${events.length === 1 ? 'event' : 'events'}` : ''));
      })));
    const samples = this.entries.some((e) => e.sample);
    return [
      [h('h1', {}, String(this.year)), quarter(1), quarter(2)],
      [quarter(3), quarter(4), h('div', { class: 'row end' },
        samples && h('button', { class: 'btn', onclick: () => this.clearSamples() }, 'Remove samples'),
        today().startsWith(String(this.year)) && h('button', { class: 'btn main', onclick: () => { const [, m, d] = parts(today()); this.go(this.href(m, d)); } }, 'Open today'))],
    ];
  }

  async clearSamples() {
    if (!(await ask('Remove every sample event from all your diaries? Your own events stay.', 'Remove samples', 'Keep them'))) return;
    try {
      await api('DELETE', 'samples');
      this.entries = this.entries.filter((e) => !e.sample);
      this.refresh(); toast('Samples removed');
    } catch (err) { toast(err.message); }
  }

  quarterPages() {
    const { q } = this.route, first = (q - 1) * 3 + 1;
    const events = this.between(iso(this.year, first, 1), iso(this.year, first + 2, daysIn(this.year, first + 2)));
    return [
      [h('h1', {}, QUARTERS[q - 1]), h('div', { class: `quarter q${q} tall` }, [0, 1, 2].map((i) => h('button', { class: `month${this.inMonth(first + i).length ? ' has' : ''}`, onclick: () => this.go(this.href(first + i)) },
        h('span', { class: 'month-name' }, MONTHS[first + i - 1]), this.calendar(first + i, true))))],
      [h('h2', {}, 'What happened'), this.eventList(events, 'Nothing in these three months yet. Open a month and pick a day to write the first event.')],
    ];
  }

  monthPages() {
    const { month } = this.route;
    return [
      [h('h1', {}, MONTHS[month - 1]), this.calendar(month, false)],
      [h('h2', {}, 'This month'), this.eventList(this.inMonth(month), `Nothing in ${MONTHS[month - 1]} yet. Pick a day on the calendar to write about it.`)],
    ];
  }

  /* ---------- one day ---------- */

  dayPages() {
    const { month, day } = this.route, date = iso(this.year, month, day);
    const events = this.between(date, date);
    const open = events.find((e) => e.id === this.openId) ?? events[0];
    this.openId = open?.id ?? null;
    const step = (n) => {
      const t = new Date(this.year, month - 1, day + n);
      return t.getFullYear() === this.year ? this.href(t.getMonth() + 1, t.getDate()) : null;
    };
    const arrow = (n, label) => h('button', { class: 'btn', disabled: !step(n), onclick: () => this.go(step(n)) }, label);
    const head = h('header', { class: 'date' }, h('h1', {}, `${day} ${MONTHS[month - 1]}`), h('span', {}, dayName(date)));
    const foot = h('div', { class: 'row foot' }, arrow(-1, 'Day before'), arrow(1, 'Day after'));

    if (!open) {
      return [[head, h('div', { class: 'blank' }, h('p', { class: 'empty' }, 'This page is blank.'),
        h('button', { class: 'btn main', onclick: () => this.edit() }, 'Write about this day')), foot],
      [h('p', { class: 'empty centre' }, 'Photos, videos and sticky notes for this day will be taped in here.')]];
    }
    return [
      [head,
        ...events.map((e) => (e === open
          ? h('article', { class: 'entry' },
            h('h2', {}, h('span', { class: 'sticker', 'aria-hidden': 'true' }, e.sticker), e.title),
            e.date !== e.endDate && h('p', { class: 'range' }, rangeName(e)),
            h('p', { class: 'writing' }, e.text),
            h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => this.edit(e) }, 'Edit'), h('button', { class: 'btn', onclick: () => this.remove(e) }, 'Delete')))
          : h('button', { class: 'entry-tab', onclick: () => { this.openId = e.id; tap(); this.refresh(); } }, h('span', { 'aria-hidden': 'true' }, e.sticker), ` ${e.title}`))),
        h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => this.edit() }, 'Add another event')), foot],
      [open.widgets.length ? h('div', { class: 'scrapbook' }, open.widgets.map(showWidget)) : h('p', { class: 'empty centre' }, 'Nothing taped in yet. Edit this event to add photos, videos or sticky notes.')],
    ];
  }

  async remove(e) {
    if (!(await ask(`Delete “${e.title}”? This cannot be undone.`, 'Delete event', 'Keep it'))) return;
    try {
      await api('DELETE', `entries/${e.id}`);
      this.entries = this.entries.filter((x) => x.id !== e.id);
      this.refresh(); toast('Event deleted');
    } catch (err) { toast(err.message); }
  }

  /* ---------- writing ---------- */

  edit(e) {
    const date = iso(this.year, this.route.month, this.route.day);
    this.draft = e ? structuredClone(e) : { date, endDate: date, title: '', text: '', sticker: '📖', widgets: [] };
    this.dirty = false;
    this.refresh(1).then(() => this.left.querySelector('input').focus());
  }
  async cancelEdit() {
    if (!(await this.mayLeave())) return;
    this.draft = null;
    this.refresh(-1);
  }

  async save(button) {
    const d = this.draft;
    if (!d.title.trim()) { toast('Give the event a title first'); this.left.querySelector('input').focus(); return; }
    const bad = d.widgets.find((w) => (w.type === 'photo' && !photo(w.url)) || (w.type === 'video' && !video(w.url)));
    if (bad) return toast(`Fix the ${bad.type} link marked in red, or take that ${bad.type} out`);
    button.disabled = true;
    try {
      const { entry } = await api(d.id ? 'PUT' : 'POST', d.id ? `entries/${d.id}` : 'entries', d);
      this.entries = [...this.entries.filter((x) => x.id !== entry.id), entry].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
      this.draft = null; this.dirty = false; this.openId = entry.id;
      chime(); toast('Page saved');
      const here = iso(this.year, this.route.month, this.route.day);
      if (here < entry.date || here > entry.endDate) { const [, m, dd] = parts(entry.date); this.route = { ...this.route, month: m, day: dd }; history.replaceState(null, '', this.href(m, dd)); this.drawTrail(); }
      await this.refresh(-1);
    } catch (err) { toast(err.message); button.disabled = false; }
  }

  editor() {
    const d = this.draft, min = `${this.year}-01-01`, max = `${this.year}-12-31`;
    const field = (el, key, target = d) => { el.addEventListener('input', () => { target[key] = el.value; this.dirty = true; }); return el; };
    const from = field(h('input', { type: 'date', min, max, required: true, value: d.date }), 'date');
    const to = field(h('input', { type: 'date', min, max, required: true, value: d.endDate }), 'endDate');
    from.addEventListener('change', () => { if (d.endDate < d.date) to.value = d.endDate = d.date; });

    const stickers = h('div', { class: 'sticker-row', role: 'group', 'aria-label': 'Sticker' }, STICKERS.map((s) => h('button', {
      type: 'button', 'aria-pressed': String(s === d.sticker), onclick: (e) => {
        d.sticker = s; this.dirty = true; tap();
        for (const b of stickers.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
      },
    }, s)));
    const save = h('button', { class: 'btn main', onclick: () => this.save(save) }, 'Save page');

    const items = h('div', { class: 'scrapbook editing' });
    const drawItems = () => items.replaceChildren(...d.widgets.map((w) => this.widgetForm(w, field, () => {
      d.widgets.splice(d.widgets.indexOf(w), 1); this.dirty = true; drawItems();
    })));
    drawItems();
    const add = (label, make) => h('button', { class: 'btn', type: 'button', onclick: () => {
      if (d.widgets.length >= 40) return toast('A page can hold 40 items at most');
      d.widgets.push(make()); this.dirty = true; tap(); drawItems();
      const last = items.lastElementChild;
      last.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
      last.querySelector('textarea, input').focus({ preventScroll: true });
    } }, label);

    return [
      [h('div', { class: 'form' },
        h('label', {}, 'Title', field(h('input', { maxlength: '120', value: d.title, placeholder: 'What happened?' }), 'title')),
        h('div', { class: 'row dates' }, h('label', {}, 'From', from), h('label', {}, 'To', to)),
        stickers,
        h('label', { class: 'grow' }, 'Dear diary,', field(h('textarea', { class: 'writing', maxlength: '20000', value: d.text }), 'text')),
        h('div', { class: 'row' }, save, h('button', { class: 'btn', onclick: () => this.cancelEdit() }, 'Cancel')))],
      [h('div', { class: 'row adders' },
        add('Sticky note', () => ({ type: 'sticky', text: '', color: COLOURS[d.widgets.length % 4] })), add('Note', () => ({ type: 'note', text: '' })),
        add('Photo', () => ({ type: 'photo', url: '', caption: '' })), add('Video', () => ({ type: 'video', url: '', caption: '' }))),
      items],
    ];
  }

  widgetForm(w, field, remove) {
    const out = h('button', { class: 'btn', type: 'button', onclick: remove }, 'Take out');
    if (w.type === 'sticky') {
      const card = h('div', { class: `widget sticky ${w.color}` },
        field(h('textarea', { maxlength: '500', rows: '3', value: w.text, 'aria-label': 'Sticky note' }), 'text', w),
        h('div', { class: 'row' }, COLOURS.map((c) => h('button', { type: 'button', class: `swatch ${c}`, 'aria-label': c, onclick: () => { w.color = c; this.dirty = true; card.className = `widget sticky ${c}`; } })), out));
      return card;
    }
    if (w.type === 'note') return h('div', { class: 'widget note-card' }, field(h('textarea', { maxlength: '5000', rows: '5', value: w.text, 'aria-label': 'Note' }), 'text', w), h('div', { class: 'row' }, out));

    const isPhoto = w.type === 'photo';
    const link = field(h('input', { type: 'url', maxlength: '2000', value: w.url, placeholder: 'https://' }), 'url', w);
    const hint = h('small', { class: 'hint' }), preview = h('div', { class: 'preview' });
    const check = () => {
      const ok = isPhoto ? photo(w.url) : video(w.url);
      const thumb = isPhoto ? ok : ok?.thumb;
      link.classList.toggle('bad', !!w.url && !ok);
      hint.textContent = ok ? '' : isPhoto ? 'Paste an https link to an image, or a shared Google Drive photo.' : 'Paste a YouTube, Vimeo or shared Google Drive link, or a direct .mp4 link.';
      preview.replaceChildren(...(thumb ? [image(thumb, '')] : []));
    };
    link.addEventListener('change', check); check();
    return h('div', { class: 'widget frame' }, preview, h('label', {}, isPhoto ? 'Photo link' : 'Video link', link), hint,
      h('label', {}, 'Caption', field(h('input', { maxlength: '200', value: w.caption }), 'caption', w)), h('div', { class: 'row' }, out));
  }
}

/* ---------- widgets on a finished page ---------- */

function image(src, alt) {
  const img = h('img', { src, alt, loading: 'lazy', referrerpolicy: 'no-referrer' });
  img.addEventListener('error', () => img.replaceWith(h('p', { class: 'broken' }, 'This picture did not load. Check that its link is shared publicly.')));
  return img;
}

function showWidget(w) {
  if (w.type === 'sticky') return h('div', { class: `widget sticky ${w.color}` }, w.text);
  if (w.type === 'note') return h('div', { class: 'widget note-card' }, w.text);
  if (w.type === 'photo') {
    const src = photo(w.url);
    return h('figure', { class: 'widget polaroid' },
      h('button', { 'aria-label': `Enlarge photo${w.caption ? `: ${w.caption}` : ''}`, onclick: (e) => enlarge(src, w.caption, e.currentTarget) }, image(src, w.caption)), h('figcaption', {}, w.caption));
  }
  const v = video(w.url);
  const screen = h('div', { class: 'screen' });
  if (!v) screen.append(h('p', { class: 'broken' }, 'This video link cannot be played here.'));
  else if (v.file) screen.append(h('video', { src: v.file, controls: true, preload: 'metadata' }));
  else {
    // the player is heavy, so it only loads once you press play
    screen.append(h('button', { class: 'play', 'aria-label': `Play video${w.caption ? `: ${w.caption}` : ''}`, onclick: () => screen.replaceChildren(
      h('iframe', { src: v.embed, title: w.caption || 'Video', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', referrerpolicy: 'strict-origin-when-cross-origin' })) },
    v.thumb && image(v.thumb, ''), h('span', { class: 'triangle' })));
  }
  return h('figure', { class: 'widget tv' }, screen, h('figcaption', {}, w.caption));
}

function enlarge(src, caption, from) {
  const r = from.getBoundingClientRect();
  const fig = h('figure', { class: 'polaroid' }, image(src, caption), h('figcaption', {}, caption));
  const d = h('dialog', { class: 'lightbox', 'aria-label': caption || 'Photo', onclick: () => shut() }, fig, h('button', { class: 'btn' }, 'Close photo'));
  const small = () => {
    const f = fig.getBoundingClientRect();
    return `translate(${r.left + r.width / 2 - f.left - f.width / 2}px, ${r.top + r.height / 2 - f.top - f.height / 2}px) scale(${r.width / f.width}) rotate(-2deg)`;
  };
  let closing = false;
  const shut = async () => { if (closing) return; closing = true; await move(fig, [{ transform: 'none' }, { transform: small(), opacity: .2 }], 260); d.close(); };
  d.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal(); tap();
  const grow = () => move(fig, [{ transform: small() }, { transform: 'none' }], 380, 'cubic-bezier(.2,1.2,.4,1)');
  const img = fig.querySelector('img');
  if (!img || img.complete) grow(); else img.addEventListener('load', grow, { once: true });
}
