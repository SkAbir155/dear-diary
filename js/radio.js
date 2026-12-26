// The little record radio. Press it for another song, drag it to any corner, knob for on and off.
import { h, move, calm } from './util.js';
import { fileUrl } from './api.js';
import { click } from './sound.js';

const CORNERS = ['tl', 'tr', 'bl', 'br'];
const LABELS = ['var(--red)', 'var(--yellow)', 'var(--teal)', 'var(--blush)'];
const FADE = 2500;
const holes = Array.from({ length: 24 }, (_, i) => `<circle cx="${139 + i % 6 * 9}" cy="${80 + Math.floor(i / 6) * 10}" r="2.6"/>`).join('');
const BODY = `<svg viewBox="0 0 200 184" aria-hidden="true"><g stroke="var(--ink)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
  <path d="M34 176v6M166 176v6" stroke-width="9"/>
  <rect x="4" y="38" width="192" height="138" rx="18" fill="var(--wood)"/>
  <path d="M6 122H194V158Q194 174 178 174H22Q6 174 6 158Z" fill="var(--wood-dark)" stroke="none"/>
  <path d="M20 50q50 -5 90 0M130 48h42" stroke="var(--wood-dark)" stroke-width="3" fill="none"/>
  <rect x="129" y="69" width="65" height="50" rx="9" fill="var(--cloth)" transform="translate(-4)"/>
  <g fill="var(--ink)" stroke="none" transform="translate(-4)">${holes}</g>
  <rect x="14" y="129" width="126" height="24" rx="7" fill="var(--ink)"/>
</g></svg>`;
const DISC = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#20222e" stroke="var(--ink)" stroke-width="4"/>
  <g fill="none" stroke="#3f4358" stroke-width="1.6"><circle cx="60" cy="60" r="47"/><circle cx="60" cy="60" r="40"/><circle cx="60" cy="60" r="33"/></g>
  <path d="M60 60L22 28A50 50 0 0 1 40 14ZM60 60L98 92A50 50 0 0 1 80 106Z" fill="#fff" opacity=".13"/>
  <circle class="label" cx="60" cy="60" r="23" stroke="var(--ink)" stroke-width="3"/>
  <path d="M46 55q4 5 8 0M66 55q4 5 8 0M55 68q5 5 10 0" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>
  <circle cx="60" cy="60" r="2.5" fill="var(--ink)"/></svg>`;
const ARM = `<svg viewBox="0 0 60 80" aria-hidden="true"><path d="M44 14L38 46L16 60" fill="none" stroke="var(--ink)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 14L38 46L16 60" fill="none" stroke="var(--cloth)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="44" cy="14" r="10" fill="var(--yellow)" stroke="var(--ink)" stroke-width="4"/></svg>`;

export class Radio {
  constructor(songs) {
    this.songs = songs; this.queue = []; this.song = null; this.bad = 0; this.dragged = false;
    this.volume = Number(localStorage.getItem('volume') ?? .35);
    this.audio = new Audio();
    this.audio.addEventListener('ended', () => this.next());
    this.audio.addEventListener('playing', () => { this.bad = 0; });
    this.audio.addEventListener('error', () => { if (this.on && ++this.bad < songs.length) this.next(); });
    for (const e of ['play', 'pause']) this.audio.addEventListener(e, () => this.show());

    this.title = h('span');
    this.disc = h('button', { class: 'disc', 'aria-label': 'Play another song' });
    this.disc.innerHTML = DISC;
    this.knob = h('button', { class: 'knob', 'aria-label': 'Music' });
    this.dial = h('input', { type: 'range', class: 'dial', min: '0', max: '1', step: '.05', value: String(this.volume), 'aria-label': 'Music volume' });
    this.arm = h('div', { class: 'arm' }); this.arm.innerHTML = ARM;
    this.el = h('aside', { class: 'radio', 'aria-label': 'Radio', title: 'Press for another song. Drag to move.' });
    this.el.innerHTML = BODY;
    this.el.append(this.disc, this.arm, h('div', { class: 'song' }, this.title), this.dial, this.knob);
    this.place(localStorage.getItem('radio-corner'));

    this.el.addEventListener('click', (e) => {
      if (this.dragged) { this.dragged = false; return; }
      if (e.target.closest('.dial')) return;
      if (e.target.closest('.knob')) this.toggle(); else this.next();
    });
    this.dial.addEventListener('input', () => { this.volume = Number(this.dial.value); localStorage.setItem('volume', this.volume); clearInterval(this.fade); this.audio.volume = this.volume; });
    this.el.addEventListener('pointerdown', (e) => this.grab(e));
    this.el.addEventListener('keydown', (e) => this.key(e));
    // A video in the diary should not have to talk over the music.
    document.addEventListener('click', (e) => { if (e.target.closest('.play')) this.audio.pause(); });
    document.body.append(this.el);

    this.on = localStorage.getItem('radio') !== 'off';
    this.pick();
    if (this.on) this.play();
    this.show();
  }

  /** Every song once in random order, and never the same song twice in a row. */
  pick() {
    if (!this.queue.length) {
      this.queue = this.songs.map((s) => [Math.random(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      if (this.queue.length > 1 && this.queue[0] === this.song) this.queue.push(this.queue.shift());
    }
    this.song = this.queue.shift();
    this.audio.src = fileUrl(`music/${this.song.id}`);
    this.title.textContent = this.song.title;
    this.el.style.setProperty('--label', LABELS[this.songs.indexOf(this.song) % LABELS.length]);
  }
  next() {
    this.on = true; localStorage.setItem('radio', 'on');
    this.pick(); this.play();
    move(this.disc, [{ transform: 'none' }, { transform: 'translateY(-22%) scale(1.06)', offset: .4 }, { transform: 'none' }], 420);
  }
  toggle() {
    click();
    this.on = this.audio.paused; localStorage.setItem('radio', this.on ? 'on' : 'off');
    if (this.on) this.play(); else this.audio.pause();
  }
  async play() {
    this.audio.volume = 0;
    try { await this.audio.play(); } catch (err) {
      if (err.name === 'NotAllowedError') this.waitForTouch();
      return;
    }
    const from = performance.now();
    clearInterval(this.fade);
    this.fade = setInterval(() => {
      const u = Math.min(1, (performance.now() - from) / FADE);
      this.audio.volume = this.volume * u;
      if (u === 1) clearInterval(this.fade);
    }, 60);
  }
  /** Browsers keep a page silent until it is touched, so start with the first touch. */
  waitForTouch() {
    if (this.waiting) return;
    this.waiting = (e) => {
      for (const t of ['pointerup', 'keydown']) document.removeEventListener(t, this.waiting, true);
      this.waiting = null;
      if (this.on && this.audio.paused && !this.el.contains(e.target)) this.play();
    };
    for (const t of ['pointerup', 'keydown']) document.addEventListener(t, this.waiting, true);
  }
  show() {
    const playing = !this.audio.paused;
    this.el.classList.toggle('playing', playing);
    this.knob.setAttribute('aria-pressed', playing);
  }

  /* ---------- moving it ---------- */
  place(corner) { this.corner = CORNERS.includes(corner) ? corner : 'bl'; this.el.dataset.corner = this.corner; localStorage.setItem('radio-corner', this.corner); }
  async moveTo(corner) {
    const a = this.el.getBoundingClientRect();
    this.el.style.translate = '';
    this.place(corner);
    const b = this.el.getBoundingClientRect();
    if (!calm()) await this.el.animate([{ translate: `${a.x - b.x}px ${a.y - b.y}px` }, { translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(.3,1.4,.5,1)' }).finished;
  }
  grab(e) {
    this.dragged = false;
    if (e.button || e.target.closest('.dial')) return;
    const { clientX: x0, clientY: y0, pointerId } = e;
    const drag = (m) => {
      if (m.pointerId !== pointerId) return;
      const dx = m.clientX - x0, dy = m.clientY - y0;
      if (!this.dragged && Math.hypot(dx, dy) < 8) return;
      if (!this.dragged) { this.dragged = true; this.el.setPointerCapture(pointerId); }
      this.el.style.translate = `${dx}px ${dy}px`;
    };
    const drop = (m) => {
      if (m.pointerId !== pointerId) return;
      removeEventListener('pointermove', drag); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop);
      if (!this.dragged) return;
      const r = this.el.getBoundingClientRect();
      this.moveTo((r.y + r.height / 2 < innerHeight / 2 ? 't' : 'b') + (r.x + r.width / 2 < innerWidth / 2 ? 'l' : 'r'));
      setTimeout(() => { this.dragged = false; }); // the click that ends a drag is not a press
    };
    addEventListener('pointermove', drag); addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  }
  key(e) {
    if (e.key === 'Escape') return;
    e.stopPropagation(); // arrow keys here must not turn diary pages
    if (e.target === this.dial) return;
    const [v, s] = this.corner, to = { ArrowUp: `t${s}`, ArrowDown: `b${s}`, ArrowLeft: `${v}l`, ArrowRight: `${v}r` }[e.key];
    if (to) { e.preventDefault(); this.moveTo(to); }
  }
}
