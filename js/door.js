import { h, move } from './util.js';
import { api } from './api.js';
import { thud, chime } from './sound.js';

const door = document.getElementById('door');
let leaf, frame;

const ART = `
<svg viewBox="0 0 400 700" aria-hidden="true"><g stroke="var(--ink)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
  <rect x="2" y="2" width="396" height="696" rx="6" fill="var(--teal)"/>
  <rect x="36" y="34" width="328" height="410" rx="10" fill="none" opacity=".45"/><rect x="36" y="474" width="328" height="190" rx="10" fill="none" opacity=".45"/>
  <g class="knob"><circle cx="366" cy="462" r="17" fill="var(--yellow)"/></g>
  <g transform="rotate(-8 92 578)"><path d="M102 532l-36 50h22l-10 38l40 -54h-24z" fill="var(--red)"/></g>
  <g transform="rotate(7 306 566)"><circle cx="306" cy="566" r="32" fill="var(--yellow)"/><path d="M291 562q5 5 10 0M311 562q5 5 10 0M302 574q4 4 8 0" fill="none"/></g>
  <path d="M182 556l18 -30l18 30zM182 556h36v38h-36zM190 594l-10 20M210 594l10 20" fill="var(--cloth)"/><circle cx="200" cy="572" r="7" fill="#7cc0dd"/>
</g></svg>`;

const SIGN = `
<svg viewBox="0 0 300 120" aria-hidden="true"><g stroke="var(--ink)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
  <path d="M70 46L150 8L230 46" fill="none"/><circle cx="150" cy="8" r="5" fill="var(--yellow)"/>
  <rect x="20" y="44" width="260" height="68" rx="16" fill="var(--wood)"/></g>
  <text x="150" y="93" text-anchor="middle" font-size="42" font-weight="800" fill="var(--paper)">Dear Diary</text></svg>`;

const HALL = `
<svg viewBox="0 0 900 200" aria-hidden="true"><g stroke="var(--ink)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
  <path d="M302 164h296l26 28H276z" fill="var(--red)"/><path d="M322 178h256" stroke="var(--lamp)" stroke-dasharray="12 12"/>
  <g class="toy"><path d="M130 116q-44 -40 -26 -84q34 20 34 62q-4 -66 26 -88q26 44 -10 92q14 -40 46 -36q-4 40 -46 54z" fill="var(--green)"/><path d="M100 112h84l-10 72h-64z" fill="var(--yellow)"/>
  <path d="M121 142q5 5 10 0M153 142q5 5 10 0M138 150q4 4 8 0" fill="none" stroke-width="3"/></g>
  <path d="M690 184q-4 -34 8 -44l26 6q8 20 44 22q10 2 10 16z" fill="var(--cloth)"/><path d="M756 190q-4 -34 8 -44l26 6q8 20 44 22q10 2 10 16z" fill="var(--cloth)"/><path d="M690 184h88M756 190h88" stroke="var(--red)" stroke-width="7"/>
</g></svg>`;

const svg = (markup, cls) => { const d = h('div', { class: cls }); d.innerHTML = markup; return d; };

export function showDoor(state, onIn) {
  const setup = state === 'setup';
  const error = h('p', { class: 'error', role: 'alert' });
  const user = h('input', { name: 'username', autocomplete: 'username', required: true, maxlength: '40', autocapitalize: 'none', spellcheck: 'false' });
  const pass = h('input', { name: 'password', type: 'password', autocomplete: setup ? 'new-password' : 'current-password', required: true, minlength: setup ? '10' : undefined, maxlength: '200' });
  const again = setup && h('input', { type: 'password', autocomplete: 'new-password', required: true, maxlength: '200' });
  const button = h('button', { class: 'btn main' }, setup ? 'Create login' : 'Unlock');
  const form = state === 'closed'
    ? h('div', { class: 'note' }, h('p', {}, 'This door has no lock yet. Create the login on the computer that runs the diary.'))
    : h('form', { class: 'note', onsubmit: async (e) => {
      e.preventDefault();
      error.textContent = '';
      if (setup && pass.value !== again.value) { error.textContent = 'The two passwords are different.'; return; }
      button.disabled = true;
      try {
        const { name } = await api('POST', setup ? 'setup' : 'login', { username: user.value, password: pass.value });
        await onIn(name);
      } catch (err) {
        error.textContent = err.message;
        button.disabled = false;
        pass.select(); thud();
        leaf.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], 320);
      }
    } },
    setup && h('p', {}, 'Choose the only username and password that will open this door.'),
    h('label', {}, 'Username', user), h('label', {}, setup ? 'Password, 10 characters or more' : 'Password', pass),
    setup && h('label', {}, 'Password again', again), error, button);

  leaf = h('div', { class: 'door-leaf' }, svg(ART, 'door-art'), svg(SIGN, 'door-sign'), form);
  frame = h('div', { class: 'door-frame' }, leaf);
  door.replaceChildren(h('div', { class: 'hall-floor' }), frame, svg(HALL, 'hall-things'));
  door.hidden = false;
  if (!matchMedia('(pointer: coarse)').matches) user.focus();
}

export async function openDoor() {
  chime();
  document.activeElement?.blur();
  door.classList.add('opening');
  const swing = move(leaf, [{ transform: 'perspective(1600px) rotateY(0)' }, { transform: 'perspective(1600px) rotateY(-102deg)' }], 1000);
  await new Promise((r) => setTimeout(r, 380));
  await Promise.all([swing, move(door, [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .6 }, { transform: 'scale(3.6)', opacity: 0 }], 1150)]);
  door.hidden = true;
  door.replaceChildren();
}
