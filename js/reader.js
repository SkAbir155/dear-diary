// Reads dummy books and real PDFs, two pages at a time (one on phones).
import { h, narrow, toast } from './util.js';
import { fileUrl } from './api.js';
import { Volume } from './volume.js';
import { dummyPages } from './library.js';

const ZOOMS = [1, 1.5, 2.2];

export class Reader extends Volume {
  /** book: { key, title, author } plus either n (dummy) or id and page (PDF). */
  constructor({ book, colour, go, onPage }) {
    super({ key: `book/${book.key}`, colour, plate: [book.title, book.author || 'My book'] });
    Object.assign(this, { book, go, onPage, i: Math.max(0, (book.page ?? 1) - 1), zoom: 0 });
    this.el.classList.add('reading-book');
  }
  get step() { return narrow() ? 1 : 2; }

  async show() {
    if (this.shown) return;
    if (this.book.id) {
      const pdf = await import('../vendor/pdf.js');
      pdf.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.js', import.meta.url).href;
      try { this.pdf = await pdf.getDocument({ url: fileUrl(`books/${this.book.id}/file`), isEvalSupported: false }).promise; }
      catch (err) { throw new Error(err?.name === 'PasswordException' ? 'This PDF is locked with a password, so it cannot be opened here.' : 'This PDF could not be opened. The file may be damaged.'); }
      this.count = this.pdf.numPages;
    } else { this.pages = dummyPages(this.book); this.count = this.pages.length; }
    this.i = Math.min(this.i, this.count - 1); this.i -= this.i % this.step;
    await this.turnTo(this.page(this.i), this.step === 2 ? this.page(this.i + 1) : [], 1);
    this.shown = true;
    this.body.classList.remove('closed');
    this.drawTrail();
  }

  page(i) {
    if (i >= this.count) return [];
    if (!this.pdf) {
      const p = this.pages[i];
      return [h('div', { class: 'print' }, p.heading && h('h2', {}, p.heading), p.by && h('p', { class: 'by' }, p.by), p.text.map((t) => h('p', {}, t))), h('span', { class: 'folio' }, String(i + 1))];
    }
    const box = h('div', { class: 'pdf-page' });
    this.paint(i, box).catch(() => box.replaceChildren(h('p', { class: 'broken' }, 'This page could not be drawn.')));
    return [box];
  }
  async paint(i, box) {
    const W = this.spread.clientWidth / this.step, H = this.spread.clientHeight, page = await this.pdf.getPage(i + 1);
    const one = page.getViewport({ scale: 1 }), fit = Math.min(W / one.width, H / one.height) * ZOOMS[this.zoom], dpr = Math.min(2, devicePixelRatio || 1);
    const view = page.getViewport({ scale: fit * dpr }), canvas = h('canvas', { width: Math.floor(view.width), height: Math.floor(view.height), role: 'img', 'aria-label': `Page ${i + 1}` });
    canvas.style.width = `${Math.floor(view.width / dpr)}px`; canvas.style.height = `${Math.floor(view.height / dpr)}px`;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: view }).promise;
    box.replaceChildren(canvas);
  }

  async goTo(i, direction) {
    if (this.busy || i < 0 || i >= this.count) return;
    this.busy = true;
    this.i = i - (i % this.step);
    await this.turnTo(this.page(this.i), this.step === 2 ? this.page(this.i + 1) : [], direction ?? 0);
    this.drawTrail(); this.busy = false;
    this.onPage?.(this.i + 1);
  }
  next() { return this.goTo(this.i + this.step, 1); }
  prev() { return this.goTo(this.i - this.step, -1); }
  key_(e) { if (e.target.closest?.('input')) return; if (e.key === 'ArrowRight' || e.key === 'PageDown') this.next(); if (e.key === 'ArrowLeft' || e.key === 'PageUp') this.prev(); }

  drawTrail() {
    const last = Math.min(this.count, this.i + this.step);
    const jump = h('input', { type: 'number', min: '1', max: String(this.count), value: String(this.i + 1), 'aria-label': 'Go to page', onchange: () => {
      const n = Number(jump.value);
      if (!Number.isInteger(n) || n < 1 || n > this.count) { toast(`This book has ${this.count} pages`); jump.value = String(this.i + 1); return; }
      this.goTo(n - 1, Math.sign(n - 1 - this.i));
    } });
    this.trail.replaceChildren(...[
      h('button', { class: 'btn', onclick: () => this.back() }, 'Back to shelf'),
      h('button', { class: 'btn', disabled: this.i === 0, onclick: () => this.prev() }, 'Previous'),
      h('button', { class: 'btn', disabled: last >= this.count, onclick: () => this.next() }, 'Next'),
      h('label', { class: 'jump' }, 'Page', jump, `of ${this.count}`),
      this.pdf && h('button', { class: 'btn', onclick: () => { this.zoom = (this.zoom + 1) % ZOOMS.length; this.goTo(this.i); } }, this.zoom === 2 ? 'Fit page' : 'Zoom in'),
    ].filter(Boolean));
  }
  back() { this.go('#/'); }
  closing() { this.pdf?.loadingTask.destroy(); }
}
