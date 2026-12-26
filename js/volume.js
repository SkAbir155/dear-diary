// A book with a cover and turning pages. The diary and the reader are both built on this.
import { h, move, narrow, calm } from './util.js';
import { thud } from './sound.js';
import { Hand } from './hand.js';

const TURN = 'cubic-bezier(.45,.05,.35,1)';

export class Volume {
  constructor({ key, colour, plate }) {
    this.key = key; this.shown = false; this.dirty = false;
    this.left = h('section', { class: 'page left' });
    this.right = h('section', { class: 'page right' });
    this.cover = h('div', { class: 'cover' },
      h('div', { class: `plate${plate[0].length > 6 ? ' long' : ''}` }, h('strong', {}, plate[0]), h('span', {}, plate[1])),
      h('div', { class: 'sleepy' }, h('i'), h('i'), h('b')), h('div', { class: 'elastic' }));
    this.boards = h('div', { class: 'boards' });
    this.spread = h('div', { class: 'spread' }, this.left, this.right);
    this.body = h('div', { class: 'book closed' }, this.boards, this.spread, this.cover);
    this.trail = h('div', { class: 'trail' });
    this.el = h('div', { class: 'reader', vars: { '--cover': colour } }, this.trail, this.body);
  }
  async mayLeave() { return true; }
  /** Called before the closing animation. */
  closing() {}

  async arrive(height) {
    // match the size of the book the camera just reached, then grow into place
    const s = Math.min(1, height / this.body.offsetHeight), x = narrow() ? 0 : -25;
    await move(this.body, [{ transform: `translateX(${x}%) scale(${s * .9}, ${s})`, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: `translateX(${x}%) scale(1)`, opacity: 1 }], 420);
  }

  async depart(height) {
    if (this.shown) {
      this.trail.replaceChildren();
      this.closing();
      if (narrow()) {
        this.cover.hidden = false;
        await move(this.cover, [{ transform: 'perspective(1600px) rotateY(-100deg)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], 480);
      } else {
        this.boards.classList.remove('both');
        const leaf = this.leaf(this.cover, this.left, true);
        this.cover.hidden = false;
        await Promise.all([this.swing(leaf, false, 650), move(this.body, [{ transform: 'none' }, { transform: 'translateX(-25%)' }], 650)]);
      }
      thud();
    }
    const s = Math.min(1, height / this.body.offsetHeight), x = narrow() ? 0 : -25;
    await move(this.body, [{ transform: `translateX(${x}%)`, opacity: 1 }, { opacity: 1, offset: .6 }, { transform: `translateX(${x}%) scale(${s})`, opacity: 0 }], 320);
  }

  leaf(front, back, hard = false) {
    front.classList.add('front'); back.classList.add('back');
    const leaf = h('div', { class: `leaf${hard ? ' hard' : ''}` }, front, back);
    this.body.append(leaf);
    return leaf;
  }
  swing(leaf, forward, ms) {
    const flat = 'perspective(2400px) rotateY(0deg)', over = 'perspective(2400px) rotateY(-180deg)';
    return move(leaf, [{ transform: forward ? flat : over }, { transform: forward ? over : flat }], ms, TURN);
  }

  /** Put new pages in the book. direction: 1 forward, -1 back, 0 just swap. */
  async turnTo(newLeft, newRight, direction) {
    const L = h('section', { class: 'page left' }, newLeft), R = h('section', { class: 'page right' }, newRight);
    const oldL = this.left, oldR = this.right;
    this.left = L; this.right = R;
    if (this.shown && (direction === 0 || calm())) return this.spread.replaceChildren(L, R);
    if (!this.shown) return this.openCover(oldL, L, R);

    if (narrow()) {
      await move(this.spread, [{ transform: 'none', opacity: 1 }, { transform: `perspective(1400px) rotateY(${-24 * direction}deg)`, opacity: 0 }], 170, 'ease-in');
      this.spread.replaceChildren(L, R);
      this.spread.scrollTop = 0;
      return move(this.spread, [{ transform: `perspective(1400px) rotateY(${18 * direction}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 230, 'ease-out');
    }
    let leaf;
    if (direction > 0) { this.spread.replaceChildren(oldL, R); leaf = this.leaf(oldR, L); }
    else { this.spread.replaceChildren(L, oldR); leaf = this.leaf(R, oldL); }
    await this.swing(leaf, direction > 0, 620);
    this.settle(leaf, L, R);
  }

  async openCover(oldL, L, R) {
    const r = this.cover.getBoundingClientRect(), y = r.top + r.height * .56;
    const hand = calm() ? null : new Hand(this.el);
    await hand?.reach(r.right - 44, y);
    if (narrow()) {
      this.spread.replaceChildren(L, R);
      const end = r.left + r.width * -.1;
      await Promise.all([hand?.follow((u) => [r.right - 44 + (end - r.right) * u, Math.sin(Math.PI * u) * 40], 700, 'ease-in-out'),
        move(this.cover, [{ transform: 'perspective(1600px) rotateY(0)', opacity: 1 }, { opacity: 1, offset: .7 }, { transform: 'perspective(1600px) rotateY(-100deg)', opacity: 0 }], 700, 'ease-in-out')]);
      this.cover.hidden = true;
      hand?.away(end);
      return;
    }
    // the cover itself is the first leaf, and the hand stays on its free edge the whole way
    this.spread.replaceChildren(oldL, R);
    const leaf = this.leaf(this.cover, L, true), W = r.width, whole = this.body.offsetWidth, ms = 1050;
    const edge = (u) => { const a = Math.PI * u, near = 2400 / (2400 - W * Math.sin(a)); return [r.left + whole * .25 * u + (W - 44) * Math.cos(a) * near, Math.sin(a) * 46]; };
    await Promise.all([this.swing(leaf, true, ms), hand?.follow(edge, ms, TURN), move(this.body, [{ transform: 'translateX(-25%)' }, { transform: 'none' }], ms, TURN)]);
    this.settle(leaf, L, R);
    this.body.append(this.cover);
    this.cover.hidden = true;
    this.cover.classList.remove('front');
    this.boards.classList.add('both');
    hand?.away(edge(1)[0]);
  }
  settle(leaf, L, R) {
    L.classList.remove('back', 'front'); R.classList.remove('back', 'front');
    this.spread.replaceChildren(L, R);
    leaf.remove();
  }
}
