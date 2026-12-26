/** Build an element. Text always goes in as text, never as HTML, so nothing written in the diary can run as code. */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'vars') for (const [n, x] of Object.entries(v)) el.style.setProperty(n, x);
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const narrow = () => matchMedia('(max-width: 860px)').matches;

/** Animate and keep the final state. */
export async function move(el, frames, duration, easing = 'cubic-bezier(.5,.05,.2,1)') {
  const a = el.animate(frames, { duration: calm() ? 1 : duration, easing, fill: 'both' });
  try { await a.finished; a.commitStyles(); a.cancel(); } catch { /* replaced by a newer animation */ }
}

let toastTimer;
export function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3800);
}

/** Ask a question in a small paper note. Resolves true for the confirm button. */
export function ask(question, yes, no) {
  return new Promise((resolve) => {
    const d = h('dialog', { class: 'ask' },
      h('p', {}, question),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => d.close('no') }, no),
        h('button', { class: 'btn danger', onclick: () => d.close('yes') }, yes)));
    d.addEventListener('close', () => { d.remove(); resolve(d.returnValue === 'yes'); });
    document.body.append(d);
    d.showModal();
  });
}

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const QUARTERS = ['First quarter', 'Second quarter', 'Third quarter', 'Fourth quarter'];
export const pad = (n) => String(n).padStart(2, '0');
export const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
export const daysIn = (y, m) => new Date(y, m, 0).getDate();
export const parts = (s) => s.split('-').map(Number);
export const today = () => { const n = new Date(); return iso(n.getFullYear(), n.getMonth() + 1, n.getDate()); };
export function dayName(s, opts = { weekday: 'long' }) {
  const [y, m, d] = parts(s);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', opts);
}
export function rangeName(e) {
  const [, m1, d1] = parts(e.date), [, m2, d2] = parts(e.endDate);
  if (e.date === e.endDate) return `${d1} ${MONTHS[m1 - 1]}`;
  return m1 === m2 ? `${d1} to ${d2} ${MONTHS[m1 - 1]}` : `${d1} ${MONTHS[m1 - 1]} to ${d2} ${MONTHS[m2 - 1]}`;
}
