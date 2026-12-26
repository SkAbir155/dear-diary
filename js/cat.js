// Mishti. The same cat walks in the room and along the top of an open diary.
export const catMarkup = (face) => `
  <g class="pose-nap" transform="translate(-985 -164)">
    <path class="tail" d="M1048 146q44 -4 42 40t-20 52" fill="none" stroke="var(--ink)" stroke-width="22"/><path class="tail" d="M1048 146q44 -4 42 40t-20 52" fill="none" stroke="#f0a35a" stroke-width="14"/>
    <g class="breath"><path d="M936 164q-10 -62 54 -62q74 0 74 46q0 16 -14 16z" fill="#f0a35a"/><path d="M1004 104q4 10 0 20M1024 108q4 9 0 18" stroke="#c9763a"/></g>
    <path d="M912 164q-14 -20 -6 -52l18 12h24l18 -12q8 32 -6 52z" fill="#f0a35a"/>${face(936, 142, .85)}
  </g>
  <g class="pose-up">
    <g class="uptail"><path d="M-44 -44q-36 -6 -28 -46" fill="none" stroke="var(--ink)" stroke-width="19"/><path d="M-44 -44q-36 -6 -28 -46" fill="none" stroke="#f0a35a" stroke-width="11"/></g>
    ${[[-34, 1], [28, 2], [-18, 2], [42, 1]].map(([x, n]) => `<g class="leg l${n}"><path d="M${x} -32V-8" stroke="var(--ink)" stroke-width="19"/><path d="M${x} -32V-8" stroke="#f0a35a" stroke-width="11"/></g>`).join('')}
    <path d="M-52 -46q0 -24 26 -24h52q26 0 26 25q0 23 -24 23h-56q-24 0 -24 -24z" fill="#f0a35a"/><path d="M-20 -69q4 9 0 18M-2 -69q4 9 0 18" stroke="#c9763a" fill="none"/>
    <path d="M30 -50q-12 -20 -4 -50l17 12h24l17 -12q9 30 -5 50q-24 12 -49 0z" fill="#f0a35a"/>${face(56, -70, .9)}
  </g>
  <g class="hearts" fill="var(--red)" stroke-width="3"><path d="M30 -112q-12 -14 0 -18q6 0 7 6q2 -6 8 -6q11 5 -3 18l-6 5z"/></g>`;

const rand = (a, b) => a + Math.random() * (b - a);

export class Cat {
  /** levels: [{ y, from, to }], last one is the floor. */
  constructor(el, { levels, x, level = 0, scale = 1, nap = 0, onMove }) {
    Object.assign(this, { el, levels, x, y: levels[level].y, level, scale, onMove, dir: 1, plan: [], wait: nap || 1, napping: !!nap, held: false, vy: 0, falling: false });
    this.draw();
  }
  decide() {
    const r = this.napping ? 1 : Math.random(); // after a nap, always stretch the legs
    this.napping = false;
    if (r < .22) { this.napping = true; this.wait = rand(8, 16); return; }
    if (r < .4) { this.wait = rand(1.5, 4); return; }
    const to = Math.random() < .5 ? this.level : Math.floor(rand(0, this.levels.length));
    const L = this.levels[to], here = this.levels[this.level], x = rand(L.from, L.to);
    if (to !== this.level) {
      const takeOff = Math.max(here.from, Math.min(here.to, x)), landing = Math.max(L.from, Math.min(L.to, takeOff));
      this.plan.push({ walk: takeOff }, { jump: landing, level: to, u: 0, x0: null });
    }
    this.plan.push({ walk: x });
    this.wait = rand(1, 5);
  }
  step(dt) {
    if (this.held) return;
    if (this.falling) {
      this.vy += 2000 * this.scale * dt; const next = this.y + this.vy * dt;
      const i = this.levels.findIndex((l) => l.y >= this.y - 1 && l.y <= next && this.x >= l.from - 30 && this.x <= l.to + 30);
      const floor = this.levels.length - 1;
      if (i >= 0 || next >= this.levels[floor].y) { this.level = i >= 0 ? i : floor; this.y = this.levels[this.level].y; this.falling = false; this.wait = 1.2; }
      else this.y = next;
      return this.draw();
    }
    const p = this.plan[0];
    if (!p) { this.wait -= dt; if (this.wait <= 0) this.decide(); }
    else if ('walk' in p) {
      const d = p.walk - this.x, step = 105 * this.scale * dt;
      if (Math.abs(d) <= step) { this.x = p.walk; this.plan.shift(); } else { this.dir = Math.sign(d); this.x += this.dir * step; }
    } else {
      p.x0 ??= this.x; p.y0 ??= this.y;
      p.u = Math.min(1, p.u + dt / .7);
      const y1 = this.levels[p.level].y;
      this.x = p.x0 + (p.jump - p.x0) * p.u;
      this.y = p.y0 + (y1 - p.y0) * p.u - Math.sin(Math.PI * p.u) * 120 * this.scale;
      if (p.u === 1) { this.level = p.level; this.y = y1; this.plan.shift(); }
    }
    this.draw();
  }
  draw() {
    this.el.setAttribute('transform', `translate(${this.x.toFixed(1)} ${this.y.toFixed(1)}) scale(${(this.dir * this.scale).toFixed(3)} ${this.scale})`);
    this.el.classList.toggle('up', !this.napping);
    this.el.classList.toggle('flat', this.level > 0);
    this.el.classList.toggle('walking', !this.held && !!this.plan.length);
    this.el.classList.toggle('dangling', this.held || this.falling);
    this.onMove?.(this);
  }
  grab() { this.held = true; this.napping = false; this.plan = []; this.draw(); }
  moveTo(x, y) { this.x = x; this.y = y; this.draw(); }
  drop() { this.held = false; this.falling = true; this.vy = 0; this.draw(); }
  love() { this.el.classList.remove('poked'); void this.el.getBoundingClientRect(); this.el.classList.add('poked'); }
}
