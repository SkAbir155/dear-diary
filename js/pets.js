// Visitors on the top edge of an open book: Mishti, a small bird and two butterflies. All can be picked up.
import { catMarkup, Cat } from './cat.js';
import { face } from './room.js';
import { calm } from './util.js';
import { purr, meow, chirp } from './sound.js';

const NS = 'http://www.w3.org/2000/svg';
const rand = (a, b) => a + Math.random() * (b - a);
const wing = (c, d) => `<path d="M0 -8C-4 -34 -34 -38 -32 -18C-31 -8 -14 -4 0 -6C-14 -2 -24 6 -18 14C-12 20 -2 8 0 -2Z" fill="${c}" stroke-width="3"/><circle cx="-20" cy="-20" r="4.5" fill="${d}" stroke="none"/>`;
const butterfly = (c, d) => `<rect x="-30" y="-42" width="60" height="58" fill="transparent" stroke="none"/><g class="wing">${wing(c, d)}</g><g class="wing" ><g transform="scale(-1 1)">${wing(c, d)}</g></g><path d="M0 -18V10M0 -18q-3 -10 -9 -11M0 -18q3 -10 9 -11" stroke-width="4" fill="none"/>`;
const BIRD = `<path d="M-6 -4V2M5 -4V2" stroke-width="3.5"/><path d="M-20 -14l-20 -7l6 14z" fill="var(--q1)" stroke-width="3"/><path d="M-24 -18q0 -26 24 -26t24 24q0 18 -24 18t-24 -16z" fill="var(--q1)" stroke-width="3.5"/><path d="M-6 -4q16 4 22 -10q-12 -8 -22 -2z" fill="var(--paper)" stroke="none"/><path d="M23 -28l12 5l-12 5z" fill="var(--yellow)" stroke-width="3"/><circle cx="12" cy="-28" r="3.4" fill="var(--ink)" stroke="none"/><path class="flap" d="M-14 -22q8 -8 18 0q-4 14 -14 12z" fill="#a5d3ea" stroke-width="3"/>`;

class Flyer {
  constructor(el, kind, place) { Object.assign(this, { el, kind, place, x: innerWidth + 60, y: -60, from: null, u: 1, wait: 0, dir: 1, held: false, seed: rand(0, 9) }); this.go(); }
  go(x = null, y = null) {
    this.from = [this.x, this.y]; this.u = 0;
    this.spot = x === null ? { fx: rand(.06, .94) } : { x, y };
    const [tx, ty] = this.target(); this.time = Math.max(.5, Math.hypot(tx - this.x, ty - this.y) / (this.kind === 'bird' ? 420 : 210));
  }
  target() { const r = this.place(); return 'fx' in this.spot ? [r.left + r.width * this.spot.fx, r.top] : [this.spot.x, this.spot.y]; }
  step(dt, t) {
    if (this.held) return this.draw(true);
    const [tx, ty] = this.target();
    if (this.u < 1) {
      this.u = Math.min(1, this.u + dt / this.time); const e = this.u * this.u * (3 - 2 * this.u), arc = Math.sin(Math.PI * this.u);
      const x = this.from[0] + (tx - this.from[0]) * e + (this.kind === 'bird' ? 0 : Math.sin(t * 5 + this.seed) * 22 * arc);
      if (Math.abs(x - this.x) > .3) this.dir = Math.sign(x - this.x); this.x = x;
      this.y = this.from[1] + (ty - this.from[1]) * e - arc * 70 + (this.kind === 'bird' ? 0 : Math.cos(t * 7 + this.seed) * 14 * arc);
      if (this.u === 1) { this.wait = rand(6, 16); if (this.kind === 'bird' && Math.random() < .4) chirp(); }
    } else { this.x = tx; this.y = ty; this.wait -= dt * (document.documentElement.classList.contains('windy') ? 3 : 1); if (this.wait <= 0 && !calm()) this.go(); }
    this.draw(this.u < 1);
  }
  draw(flying) {
    const s = innerWidth < 860 ? .75 : 1;
    this.el.setAttribute('transform', `translate(${this.x.toFixed(1)} ${this.y.toFixed(1)}) scale(${(this.kind === 'bird' ? this.dir : 1) * s} ${s})`);
    this.el.classList.toggle('flying', flying);
  }
}

export class Pets {
  constructor(host, body, say) {
    this.place = () => body.getBoundingClientRect(); this.say = say;
    this.svg = document.createElementNS(NS, 'svg'); this.svg.setAttribute('class', 'pets'); this.svg.setAttribute('aria-hidden', 'true');
    this.svg.innerHTML = `<g stroke="var(--ink)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><g class="cat pet">${catMarkup(face)}</g><g class="butterfly pet">${butterfly('var(--yellow)', 'var(--red)')}</g><g class="butterfly pet">${butterfly('var(--q1)', 'var(--paper)')}</g><g class="bird pet">${BIRD}</g></g>`;
    host.append(this.svg);
    const [c, b1, b2, bird] = this.svg.querySelectorAll('.pet'), r = this.place(), small = innerWidth < 860;
    this.level = { y: r.top - 6, from: r.left + 40, to: r.right - 40 };
    this.cat = new Cat(c, { levels: [this.level], x: r.right - 70, scale: small ? .42 : .55, nap: 2.5 });
    this.flyers = [new Flyer(b1, 'butterfly', this.place), new Flyer(b2, 'butterfly', this.place), new Flyer(bird, 'bird', this.place)];
    this.owner = new Map([[c, this.cat], [b1, this.flyers[0]], [b2, this.flyers[1]], [bird, this.flyers[2]]]);
    this.svg.addEventListener('pointerdown', (e) => this.down(e));
    let last = performance.now();
    const tick = (now) => { if (!this.svg.isConnected) return; this.step(Math.min(.033, (now - last) / 1000), now / 1000); last = now; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  step(dt, t) {
    const r = this.place();
    Object.assign(this.level, { y: r.top - 6, from: r.left + 40, to: r.right - 40 });
    if (!this.cat.held && !this.cat.falling) this.cat.y = this.level.y;
    if (!calm() || this.cat.falling) this.cat.step(dt); else this.cat.draw();
    for (const f of this.flyers) {
      f.step(dt, t);
      if (f.kind === 'bird' && f.u === 1 && !f.held && !this.cat.napping && Math.abs(f.x - this.cat.x) < 62 && Math.abs(f.y - this.cat.y) < 40) { chirp(); f.go(); }
    }
  }
  down(e) {
    const el = e.target.closest('.pet'), pet = this.owner.get(el);
    if (!pet) return;
    e.preventDefault();
    const start = [e.clientX, e.clientY]; let moved = false;
    el.setPointerCapture(e.pointerId);
    const isCat = pet === this.cat;
    const move = (m) => {
      if (!moved) { if (Math.hypot(m.clientX - start[0], m.clientY - start[1]) < 5) return; moved = true; if (isCat) { pet.grab(); meow(); } else { pet.held = true; if (pet.kind === 'bird') chirp(); } }
      if (isCat) pet.moveTo(m.clientX, m.clientY + 32); else { pet.x = m.clientX; pet.y = m.clientY + 14; }
    };
    const up = () => {
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      if (isCat) { if (!moved) { pet.love(); purr(); } else if (pet.y > this.level.y) { pet.held = false; pet.x = Math.max(this.level.from, Math.min(this.level.to, pet.x)); pet.y = this.level.y; pet.wait = 1; pet.draw(); } else pet.drop(); return; }
      pet.held = false;
      if (!moved) { if (pet.kind === 'bird') chirp(); pet.go(); return; }
      // a butterfly rests wherever you leave it; the bird prefers the top of the book
      if (pet.kind === 'bird') { const r = this.place(); pet.go(); pet.spot = { fx: Math.max(.05, Math.min(.95, (pet.x - r.left) / r.width)) }; }
      else { pet.go(pet.x, pet.y); pet.u = 1; pet.wait = rand(8, 18); }
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  leave() { this.svg.remove(); }
}
