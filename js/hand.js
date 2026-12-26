// The reader's own hand, in the reader's own skin tone (--skin). It grips at 0,0.
import { h, move } from './util.js';

const finger = (d, w) => `<path d="${d}" stroke="var(--ink)" stroke-width="${w + 8}"/><path d="${d}" stroke="var(--skin)" stroke-width="${w}"/>`;
export const handArt = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
  ${finger('M112 74Q104 22 62 -22', 23)}${finger('M94 72Q78 14 34 -26', 25)}${finger('M76 76Q54 24 10 -16', 25)}
  <path d="M190 236L640 1250H330L96 262Z" fill="var(--teal)" stroke="var(--ink)" stroke-width="5"/>
  <path d="M58 100Q60 52 104 58Q148 62 154 118Q160 170 180 226L104 262Q84 214 62 176Q46 146 58 100Z" fill="var(--skin)" stroke="var(--ink)" stroke-width="5"/>
  ${finger('M74 128Q36 116 2 74', 27)}<path d="M96 150Q80 140 62 128" stroke="var(--ink)" stroke-width="4"/>
  <path d="M-4 66q6 -3 12 5" stroke="#fff" stroke-opacity=".6" stroke-width="7"/>
  <path d="M88 250L188 210L206 246L104 290Z" fill="var(--yellow)" stroke="var(--ink)" stroke-width="5"/></g>`;

export class Hand {
  constructor(host) {
    this.el = h('div', { class: 'hand', 'aria-hidden': 'true' });
    this.el.innerHTML = `<svg width="1" height="1" overflow="visible">${handArt}</svg>`;
    host.append(this.el);
    this.k = innerWidth < 860 ? .62 : 1;
  }
  at(x, y, r = 0) { return { transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${this.k})` }; }
  reach(x, y) { this.y = y; return move(this.el, [this.at(x + 320, innerHeight + 260, 14), this.at(x, y)], 460, 'cubic-bezier(.2,.8,.3,1)'); }
  /** Follow the cover's free edge. xOf(progress) gives [x, lift]. */
  follow(xOf, ms, easing) {
    const steps = 16;
    return move(this.el, Array.from({ length: steps + 1 }, (_, i) => { const u = i / steps, [x, lift] = xOf(u); return this.at(x, this.y - lift, -12 * Math.sin(Math.PI * u)); }), ms, easing);
  }
  async away(x) { await move(this.el, [this.at(x, this.y), this.at(x + 160, innerHeight + 280, 10)], 420, 'cubic-bezier(.5,0,.8,.5)'); this.el.remove(); }
}
