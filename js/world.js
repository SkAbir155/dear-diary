// Gravity, throwing, breaking, wind and the walking cat. Works in the room drawing's own units.
import { Cat } from './cat.js';
import { calm } from './util.js';
import { crash, thud, purr, meow, click } from './sound.js';

const G = 2200, SMASH = 850, NS = 'http://www.w3.org/2000/svg';
const UNBREAKABLE = new Set(['ball', 'sheet', 'shard', 'diary']);
const LEDGES = [{ y: 164, from: 468, to: 1132 }, { y: 572, from: 1160, to: 1600 }, { y: 636, from: -60, to: 430 }]; // shelf top, desk, bed
const BOARDS = [345, 510, 676].map((y) => ({ y, from: 520, to: 1080 }));
const FLUTTERS = new Set(['sheet', 'paper']);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class World {
  constructor(svg, { say, onPan }) {
    this.svg = svg; this.say = say; this.onPan = onPan;
    this.bodies = new Map(); this.fan = false; this.wind = 0; this.phase = 0; this.t = 0; this.running = false;
    this.blades = svg.querySelector('#blades'); this.shards = svg.querySelector('#shards'); this.top = svg.querySelector('#held');
    this.catEl = svg.querySelector('.cat');
    this.cat = new Cat(this.catEl, { x: 985, level: 0, nap: 7, levels: [{ y: 164, from: 530, to: 1060 }, { y: 572, from: 1190, to: 1390 }, { y: 634, from: 190, to: 390 }, { y: 862, from: 80, to: 1500 }] });
    svg.addEventListener('pointerdown', (e) => this.down(e));
    svg.addEventListener('pointermove', (e) => this.moved(e));
    for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, (e) => this.up(e));
    // a throw must not also count as a tap
    svg.addEventListener('click', (e) => { if (this.swallow) { e.stopPropagation(); this.swallow = false; } }, true);
  }
  point(e) { return new DOMPoint(e.clientX, e.clientY).matrixTransform(this.svg.getScreenCTM().inverse()); }
  bounds() {
    const m = this.svg.getScreenCTM().inverse();
    return [Math.max(-240, new DOMPoint(0, 0).matrixTransform(m).x), Math.min(1840, new DOMPoint(innerWidth, 0).matrixTransform(m).x)];
  }

  start() { if (this.running) return; this.running = true; let last = performance.now(); const tick = (now) => { if (!this.running) return; this.step(Math.min(.033, (now - last) / 1000)); last = now; this.raf = requestAnimationFrame(tick); }; this.raf = requestAnimationFrame(tick); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  body(el) {
    let b = this.bodies.get(el);
    if (!b) {
      const glows = el.querySelectorAll('[fill="url(#gold)"]');
      glows.forEach((g) => { g.style.display = 'none'; });
      const r = (el.querySelector('.solid, .spine') ?? el).getBBox();
      glows.forEach((g) => { g.style.display = ''; });
      const bottom = r.y + r.height;
      b = { el, mat: el.dataset.mat, cx: r.x + r.width / 2, cy: r.y + r.height / 2, w: r.width, h: r.height, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, flap: 1, seed: rand(0, 9), floor: bottom > 700 ? Math.max(bottom, 815) : rand(812, 868), state: 'rest' };
      this.bodies.set(el, b);
    }
    return b;
  }
  place(b) { b.el.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.a.toFixed(1)} ${b.cx} ${b.cy})${b.flap === 1 ? '' : ` translate(0 ${(b.cy * (1 - b.flap)).toFixed(1)}) scale(1 ${b.flap.toFixed(2)})`}`); }

  /* ---------- holding and throwing ---------- */
  down(e) {
    if (e.button || this.grip) return;
    const p = this.point(e), cat = e.target.closest('.cat'), thing = e.target.closest('.thing');
    this.swallow = false;
    this.grip = { id: e.pointerId, p, px: e.clientX, py: e.clientY, cat, thing, moved: false, trail: [], pan: !cat && !thing };
  }
  moved(e) {
    const g = this.grip;
    if (!g || g.id !== e.pointerId) return;
    if (!g.moved) {
      if (Math.hypot(e.clientX - g.px, e.clientY - g.py) < 7) return;
      g.moved = true;
      if (g.pan && !this.onPan) { this.grip = null; return; }
      this.svg.setPointerCapture(e.pointerId);
      if (g.cat) { this.cat.grab(); meow(); this.say('Mishti: excuse me?'); }
      else if (g.thing) {
        const b = g.body = this.body(g.thing);
        b.state = 'held'; g.ox = b.x - g.p.x; g.oy = b.y - g.p.y;
        if (b.mat !== 'diary') this.top.append(b.el);
        b.el.classList.add('held');
      }
    }
    if (g.pan) { this.onPan(g.px - e.clientX); g.px = e.clientX; return; }
    const p = this.point(e);
    g.trail.push({ x: p.x, y: p.y, t: performance.now() }); if (g.trail.length > 6) g.trail.shift();
    if (g.cat) return this.cat.moveTo(p.x, p.y + 60);
    const b = g.body, x = p.x + g.ox;
    b.a = clamp(b.a * .8 + (x - b.x) * .5, -35, 35); b.x = x; b.y = p.y + g.oy;
    this.place(b);
  }
  up(e) {
    const g = this.grip;
    if (!g || g.id !== e.pointerId) return;
    this.grip = null;
    if (!g.moved) return;
    this.swallow = true; setTimeout(() => { this.swallow = false; }, 60);
    if (g.pan) return;
    if (g.cat) return this.cat.drop();
    const b = g.body, [a, z] = [g.trail[0], g.trail.at(-1)], dt = a && z ? (z.t - a.t) / 1000 : 0;
    b.el.classList.remove('held');
    if (b.mat === 'diary') { b.state = 'home'; b.vx = b.vy = 0; return this.say('Your diary is too important to throw. It floats home.'); }
    const still = !z || performance.now() - z.t > 90 || dt <= 0;
    b.vx = still ? 0 : clamp((z.x - a.x) / dt, -2600, 2600); b.vy = still ? 0 : clamp((z.y - a.y) / dt, -2600, 2600);
    b.va = b.vx * .25; b.state = 'fly';
  }

  /* ---------- one moment ---------- */
  step(dt) {
    this.t += dt;
    this.wind += ((this.fan ? 1 : 0) - this.wind) * dt * .9;
    if (this.wind > .004) { this.phase += this.wind * dt * 21; this.blades.setAttribute('transform', `scale(${Math.cos(this.phase).toFixed(3)} 1)`); }
    document.documentElement.classList.toggle('windy', this.wind > .3);
    if (this.fan && this.wind > .45) {
      for (const el of this.svg.querySelectorAll('.thing[data-mat="sheet"]')) {
        const b = this.body(el);
        if (b.state === 'rest' && Math.random() < dt * 1.5) { b.state = 'fly'; b.vy = -260; b.vx = rand(-200, 60); this.top.append(el); }
      }
    }
    if (!calm() || this.cat.held || this.cat.falling) this.cat.step(dt);
    const [L, R] = this.bounds();
    for (const b of this.bodies.values()) if (b.state === 'fly') this.fly(b, dt, L, R); else if (b.state === 'home') this.goHome(b, dt);
  }
  goHome(b, dt) {
    const k = Math.exp(-dt * 7); b.x *= k; b.y *= k; b.a *= k;
    if (Math.hypot(b.x, b.y) < .6) { b.x = b.y = b.a = 0; b.state = 'rest'; }
    this.place(b);
  }
  fly(b, dt, L, R) {
    const before = b.cy + b.y + b.h / 2;
    const light = FLUTTERS.has(b.mat) || b.light;
    if (light) {
      const w = this.wind > .2 ? this.wind : 0, t = this.t + b.seed * 3;
      const tx = w ? w * 420 * Math.sin(t * .8 + b.seed) : Math.sin(t * 2.4) * 110, ty = w ? w * (300 * Math.cos(t * 1.1 + b.seed * 2) + (b.cy + b.y > 620 ? -260 : b.cy + b.y < 160 ? 200 : 0)) : 150;
      const f = 1 - Math.exp(-dt * 2.2); b.vx += (tx - b.vx) * f; b.vy += (ty - b.vy) * f;
      b.a += Math.sin(t * 2) * 90 * dt * (w ? 2 : 1); b.flap = b.light ? 1 : .55 + .45 * Math.cos(t * 5);
    } else { b.vy += G * dt; b.a += b.va * dt; }
    b.x += b.vx * dt; b.y += b.vy * dt;

    const px = b.cx + b.x;
    if (px < L || px > R) {
      const hit = Math.abs(b.vx); b.x = clamp(px, L, R) - b.cx; b.vx *= -.5;
      if (!light && hit > SMASH && this.smash(b)) return;
      if (!light && hit > 200) thud();
    }
    if (b.cy + b.y < -60 && b.vy < 0) b.vy *= -.4;

    const bottom = b.cy + b.y + b.h / 2;
    if (b.vy > 0 && !(light && this.wind > .3)) {
      const ledges = Math.abs(b.vx) < 320 && !b.shard ? [...LEDGES, ...BOARDS] : b.shard ? [] : LEDGES;
      const land = ledges.find((s) => before <= s.y + 2 && bottom >= s.y && px > s.from && px < s.to)?.y ?? (bottom >= b.floor ? b.floor : null);
      if (land !== null) return this.land(b, land, light);
    }
    this.place(b);
  }
  land(b, y, light) {
    const speed = b.vy;
    b.y = y - b.h / 2 - b.cy;
    if (!light && speed > SMASH && this.smash(b)) return;
    const bounce = b.mat === 'ball' ? .68 : b.shard ? .3 : .18;
    if (!light && speed > 160) { b.vy = -speed * bounce; b.vx *= .7; b.va = b.vx * (b.mat === 'ball' ? 1.6 : .3); if (!b.shard) thud(); return this.place(b); }
    if (b.mat === 'ball' && Math.abs(b.vx) > 25) { b.vy = 0; b.vx *= .985; b.va = b.vx * 1.7; return this.place(b); }
    b.vx = b.vy = b.va = 0; b.flap = 1; b.state = 'rest';
    if (!b.shard && b.mat !== 'ball') b.a = light ? clamp(b.a % 360, -12, 12) : 0;
    this.place(b);
    if (b.shard) this.bodies.delete(b.el);
  }

  /* ---------- breaking ---------- */
  smash(b) {
    if (b.shard || UNBREAKABLE.has(b.mat)) return false;
    crash(b.mat);
    const colours = [...new Set([...b.el.querySelectorAll('[fill]')].map((n) => n.getAttribute('fill')).filter((f) => f !== 'none' && !f.startsWith('url')))];
    const soft = b.mat === 'pillow', pages = b.mat === 'book' || b.mat === 'paper', many = soft ? 20 : pages ? 12 : 14;
    const X = b.cx + b.x, Y = b.cy + b.y;
    for (let i = 0; i < many; i++) {
      const el = document.createElementNS(NS, soft ? 'ellipse' : 'path'), x = X + rand(-.4, .4) * b.w, y = Y + rand(-.4, .4) * b.h;
      const size = clamp(Math.max(b.w, b.h) * rand(.1, .24), 7, 30);
      if (soft) { el.setAttribute('cx', x); el.setAttribute('cy', y); el.setAttribute('rx', 10); el.setAttribute('ry', 4); el.setAttribute('fill', '#fff'); }
      else if (pages && i > 2) { el.setAttribute('d', `M${x - 11} ${y - 14}l21 3l-3 27l-20 -4z`); el.setAttribute('fill', b.mat === 'book' ? 'var(--paper)' : colours[i % colours.length]); }
      else { el.setAttribute('d', `M${x - size * rand(.5, 1)} ${y + size * rand(.2, .7)}L${x + size * rand(-.3, .3)} ${y - size * rand(.5, 1)}L${x + size * rand(.5, 1)} ${y + size * rand(0, .7)}Z`); el.setAttribute('fill', colours[i % colours.length] ?? 'var(--cloth)'); }
      el.setAttribute('stroke-width', '2.5');
      this.shards.append(el);
      const light = soft || (pages && i > 2);
      this.bodies.set(el, { el, mat: 'shard', shard: true, light, cx: x, cy: y, w: 14, h: 10, x: 0, y: 0, vx: rand(-420, 420) + b.vx * .2, vy: rand(-620, -80), a: 0, va: rand(-700, 700), flap: 1, seed: rand(0, 9), floor: rand(790, 880), state: 'fly' });
    }
    while (this.shards.childElementCount > 160) { this.bodies.delete(this.shards.firstChild); this.shards.firstChild.remove(); }
    this.bodies.delete(b.el); b.el.remove();
    if (b.el.querySelector('[data-toy="lamp"]')) this.onLampBroken?.();
    this.say('Oops. Reload the page and it is fixed.');
    if (!this.cat.held && this.cat.napping) { this.cat.napping = false; this.cat.wait = .4; }
    return true;
  }

  petCat() { this.cat.love(); purr(); }
  setFan(on) { this.fan = on; click(); }
}
