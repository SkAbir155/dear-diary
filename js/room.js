// The room is one hand-coded SVG: no image downloads. Colours come from css/themes.css.
import { DUMMIES } from './library.js';
import { FRAMES } from './options.js';
import { catMarkup } from './cat.js';
import { fileUrl } from './api.js';

const WIDE = [0, 0, 1600, 900];
const TALL = [462, -80, 740, 1090]; // phones: start at the shelf, swipe sideways to look around

const S = 'stroke="var(--ink)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A tiny sleeping face. It wakes up when you hover or tap whatever it belongs to. */
export const face = (x, y, k = 1) => `
  <g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke-width="3.4">
    <g class="asleep"><path d="M-17 0q5 5 10 0M7 0q5 5 10 0"/></g>
    <g class="awake" fill="var(--ink)" stroke="none"><circle cx="-12" r="3.8"/><circle cx="12" r="3.8"/></g>
    <path d="M-4 7q4 4 8 0"/>
    <g fill="var(--blush)" stroke="none" opacity=".75"><ellipse cx="-21" cy="8" rx="5" ry="3"/><ellipse cx="21" cy="8" rx="5" ry="3"/></g>
  </g>`;
/** Part of the room: can be tapped, not carried. */
const fixed = (id, line, body, extra = '') => `<g class="toy" data-toy="${id}" data-line="${line}" ${extra}>${body}</g>`;
/** Loose: can be tapped, picked up and thrown. mat decides how it breaks and what that sounds like. */
const loose = (mat, id, line, body, extra = '') => `<g class="thing" data-mat="${mat}">${fixed(id, line, body, extra)}</g>`;

/* ---------- books ---------- */
function shelfBooks(pdfs) {
  const mine = pdfs.map((b) => ({ key: `p${b.id}`, title: b.title, author: '', mine: true }));
  return [...mine, ...DUMMIES].slice(0, 29);
}
const short = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const bookProps = (b) => `role="button" tabindex="0" data-open="#/book/${b.key}" aria-label="Read ${esc(b.title)}"`;

function book(b, x, base, i, w = 36) {
  const h = 116 + ((i * 37) % 5) * 6, y = base - h;
  const c = b.mine ? ['#3f8f92', '#d9813a', '#6b6fb3', '#5fa777'][i % 4] : `var(--book-${(i * 5 + (i >> 2)) % 6 + 1})`;
  return loose('book', 'book', esc(b.author ? `${b.title}, ${b.author}` : b.title), `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${c}"/>
    <path d="M${x} ${y + 9}h${w}M${x} ${y + h - 9}h${w}" stroke-width="2" opacity=".55"/>
    ${b.mine ? `<path d="${star(x + w / 2, y + h - 19, 8)}" fill="var(--yellow)" stroke-width="2"/>` : ''}
    <g fill="var(--book-text)" stroke="none" text-anchor="middle" transform="translate(${x + w / 2} ${y + h / 2 - (b.mine ? 8 : 0)}) rotate(90)">
      <text y="${b.author ? -1 : 4}" font-size="${b.title.length > 15 ? 10.5 : 12.5}" font-weight="700">${esc(short(b.title, 18))}</text>${b.author ? `<text y="11" font-size="8.5" opacity=".9">${esc(b.author)}</text>` : ''}
    </g>`, bookProps(b));
}
const row = (books, x, base, seed) => books.map((b, i) => book(b, x + i * 38, base, i + seed)).join('');
const stack = (books) => books.map((b, i) => loose('book', 'book', esc(b.author ? `${b.title}, ${b.author}` : b.title), `
    <rect x="${532 + (i % 2) * 8}" y="${648 - i * 28}" width="${[166, 158, 166, 158][i]}" height="28" rx="5" fill="${b.mine ? '#3f8f92' : `var(--book-${[5, 3, 2, 6][i]})`}"/>
    <text x="616" y="${667 - i * 28}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--book-text)" stroke="none">${esc(short(b.title, 21))}</text>`, bookProps(b))).join('');

const star = (cx, cy, r) => 'M' + Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * .52 : r;
  return `${(cx + Math.cos(a) * d).toFixed(1)} ${(cy + Math.sin(a) * d).toFixed(1)}`;
}).join('L') + 'Z';

/* ---------- the diaries ---------- */
const DIARY_COLOURS = ['var(--yellow)', 'var(--red)', 'var(--teal)', 'var(--green)'];
export const diaryColour = (year) => DIARY_COLOURS[(((year - 2025) % 4) + 4) % 4];

export function drawDiaries(years) {
  const gap = 10, zone = 236, h = 140, base = 510;
  const w = Math.min(58, (zone - 40) / years.length - gap);
  let x = 800 - ((w + gap) * years.length + 36) / 2;
  const spines = years.map((year) => {
    const left = x, mid = x + w / 2;
    x += w + gap;
    const ribbon = Math.min(12, w / 4);
    return `<g class="thing" data-mat="diary"><g class="diary" data-open="#/${year}" data-year="${year}" data-line="Open ${year}" role="button" tabindex="0" aria-label="Open the ${year} diary">
      <ellipse class="glow" cx="${mid}" cy="${base - h / 2}" rx="${w * 1.25}" ry="112" fill="url(#gold)" stroke="none"/>
      <g class="spine">
        <path d="M${mid - ribbon / 2} ${base - 6}v24l${ribbon / 2} -7l${ribbon / 2} 7v-24z" fill="var(--cloth)" stroke-width="3"/>
        <rect x="${left}" y="${base - h}" width="${w}" height="${h}" rx="9" fill="${diaryColour(year)}"/>
        <path d="M${left} ${base - h + 18}h${w}M${left} ${base - 16}h${w}" stroke="var(--lamp)" stroke-width="5"/>
        <text transform="translate(${mid} ${base - h / 2 - 12}) rotate(90)" text-anchor="middle" dominant-baseline="central" font-size="${Math.min(34, w * .62)}" font-weight="800" fill="var(--ink)" stroke="none">${year}</text>
        ${face(mid, base - 34, Math.min(.85, w / 62))}
      </g></g></g>`;
  }).join('');
  return `${spines}<g class="add-year" role="button" tabindex="0" aria-label="Add another diary">
      <rect x="${x}" y="${base - 112}" width="36" height="112" rx="8" fill="var(--night)" fill-opacity=".35" stroke="var(--lamp)" stroke-width="3" stroke-dasharray="7 8"/>
      <path d="M${x + 18} ${base - 66}v20M${x + 8} ${base - 56}h20" stroke="var(--lamp)"/></g>`;
}

/* ---------- decorations: drawn standing on 0,0 so they fit any spot ---------- */
const base = '<rect x="-26" y="-20" width="52" height="20" rx="4" fill="var(--wood-deep)"/>';
const DECOR = {
  trophy: ['glass', 'First place. Nobody remembers in what.', () => `<path d="M-28 -90h-20q-2 34 28 36M28 -90h20q2 34 -28 36" fill="none"/>
    <path d="M-32 -102h64q2 56 -32 62q-34 -6 -32 -62z" fill="var(--yellow)"/><path d="M-6 -40h12v22h-12z" fill="var(--yellow)"/>${base}${face(0, -80, .8)}`],
  star: ['glass', 'A gold star for finishing the book.', () => `<path d="M0 -46v30" stroke-width="8"/>${base}<path d="${star(0, -72, 34)}" fill="var(--cloth)"/>${face(0, -72, .62)}`],
  cactus: ['pot', 'Kakashi the cactus. Do not hug.', () => `<g class="sway"><path d="M-19 -36V-76q0 -20 19 -20t19 20v40z" fill="var(--green)"/><path d="M19 -56h8q9 0 9 -9v-7M-19 -50h-7q-8 0 -8 -8v-5" fill="none" stroke-width="13"/><path d="M19 -56h8q9 0 9 -9v-7M-19 -50h-7q-8 0 -8 -8v-5" fill="none" stroke="var(--green)" stroke-width="6"/>${face(0, -68, .55)}</g>
    <path d="M-27 -38h54l-7 38h-40z" fill="var(--red)"/>`],
  globe: ['glass', 'Spin it, point, go there someday.', () => `<path d="M2 -14v12M-24 -2h52" stroke-width="7"/><path d="M32 -90a42 42 0 0 1 -50 72" fill="none"/>
    <circle cx="0" cy="-56" r="34" fill="#7cc0dd"/><g class="land" fill="var(--green)" stroke-width="3"><path d="M-22 -72q14 -12 24 -2q4 12 -10 14q-14 2 -14 -12zM8 -54q14 -6 18 4q-4 18 -14 16q-10 -8 -4 -20zM-16 -42q10 -2 12 8q-8 4 -12 -8z"/></g>`],
  robot: ['metal', 'Beep. Guarding the diaries since 2025.', () => `<path d="M0 -110v-14"/><circle cx="0" cy="-128" r="6" fill="var(--red)" stroke-width="3"/>
    <rect x="-41" y="-110" width="82" height="58" rx="14" fill="var(--teal)"/><rect x="-31" y="-100" width="62" height="38" rx="9" fill="#cfeef0" stroke-width="3"/>${face(0, -84, .8)}
    <rect x="-29" y="-52" width="58" height="38" rx="8" fill="var(--teal)"/><path d="M-29 -40h-14v16M29 -40h14v16" fill="none"/><path d="M-15 -14v12M15 -14v12" stroke-width="10"/><circle cx="0" cy="-33" r="7" fill="var(--yellow)" stroke-width="3"/>`],
  dino: ['metal', 'Rawr means good morning.', () => `<path d="M-46 -2q-4 -30 24 -34q-6 -58 24 -58q32 0 30 22q0 14 -22 14q2 10 8 20q12 22 4 36h-14v-8h-14v8h-16q-14 0 -24 0z" fill="var(--green)"/>
    <path d="M-20 -48l-12 -4l8 -10l-8 -8l12 -4M-30 -30l-12 -8l2 14" fill="var(--yellow)" stroke-width="3"/>${face(8, -78, .6)}`],
  rocket: ['metal', 'Ready when you are.', () => `<g class="rocket"><path d="M-16 -28l-16 24v-34zM16 -28l16 24v-34z" fill="var(--red)"/><path d="M0 -108q28 32 18 88h-36q-10 -56 18 -88z" fill="var(--cloth)"/><circle cx="0" cy="-66" r="11" fill="#7cc0dd"/></g>${face(0, -38, .55)}`],
  lantern: ['glass', 'Runs on fireflies.', () => `<path d="M-14 -92q14 -20 28 0" fill="none"/><ellipse class="bulb" cx="0" cy="-46" rx="62" ry="62" fill="url(#gold)" stroke="none"/><path d="M-24 -78h48l6 -14h-60zM-30 -14h60v14h-60z" fill="var(--teal)"/><rect x="-24" y="-78" width="48" height="64" fill="var(--lamp)"/>${face(0, -46, .7)}`],
  fish: ['glass', 'Blub. His name is also Blub.', () => `<path d="M-24 -78h48q30 34 12 78h-72q-18 -44 12 -78z" fill="#d6f1f7"/><path d="M-41 -48q20 -8 41 0t41 0q4 24 -5 48h-72q-9 -24 -5 -48z" fill="#7cc0dd" stroke-width="3"/>
    <g class="swim"><path d="M14 -26l16 -11v22z" fill="var(--red)" stroke-width="3"/><ellipse cx="0" cy="-26" rx="19" ry="13" fill="var(--red)" stroke-width="3"/><circle cx="-9" cy="-29" r="2.4" fill="var(--ink)" stroke="none"/></g>`],
};
const decor = (item, x, y) => {
  if (!DECOR[item]) return '';
  const [mat, line, draw] = DECOR[item];
  return loose(mat, item, line, `<g transform="translate(${x} ${y})">${draw()}</g>`);
};

/* ---------- photos you can change ---------- */
const PRESETS = {
  game: () => `<rect width="180" height="108" fill="#26345e"/><path d="M0 84h180v24h-180z" fill="var(--green)"/><path d="M60 48h44v12h-44z" fill="var(--wood)"/><circle cx="136" cy="40" r="8" fill="var(--yellow)"/><circle cx="160" cy="40" r="8" fill="var(--yellow)"/>
    <g class="hero"><rect x="22" y="56" width="26" height="28" rx="6" fill="var(--red)" stroke="var(--ink)" stroke-width="3"/><g stroke="var(--ink)">${face(35, 68, .42)}</g></g>`,
  hills: () => '<rect width="180" height="108" fill="#8fd0ee"/><circle cx="140" cy="28" r="14" fill="#ffe07a"/><path d="M0 74q50 -40 96 0t84 -12v46h-180z" fill="#7fbf7f"/><path d="M0 92q60 -30 110 -4t70 -8v28h-180z" fill="var(--green)"/>',
  space: () => '<rect width="180" height="108" fill="var(--night)"/><circle cx="60" cy="56" r="24" fill="var(--red)"/><path d="M20 66q40 16 82 -22" fill="none" stroke="var(--lamp)" stroke-width="5"/><g fill="#fff"><circle cx="20" cy="20" r="2"/><circle cx="112" cy="18" r="2.5"/><circle cx="150" cy="70" r="2"/><circle cx="130" cy="92" r="2.5"/><circle cx="162" cy="30" r="2"/></g>',
  sunset: () => '<rect width="180" height="108" fill="#f6a877"/><rect width="180" height="40" fill="#b9638a" opacity=".6"/><circle cx="90" cy="66" r="24" fill="#ffd08a"/><path d="M0 68h180v40h-180z" fill="#3f6f92"/><path d="M70 78h40M78 88h24M84 98h12" stroke="#ffd08a" stroke-width="4"/>',
};
const picture = (room, slot, x, y, w, h, art) => (room.photos[slot]
  ? `<image href="${fileUrl(`photos/${slot}?v=${room.photos[slot]}`)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke-width="2.5"/>` : art);
const frameColour = (room) => FRAMES[room.settings.frame];

function polaroid(room, slot, x, y, r, art) {
  return loose('paper', slot, 'Tap to change this photo.', `<g class="sway"><g transform="translate(${x} ${y}) rotate(${r})"><rect x="-32" y="0" width="64" height="74" rx="4" fill="${room.settings.frame === 'wood' ? '#ffffff' : frameColour(room)}"/><g stroke-width="2.5">${picture(room, slot, -24, 8, 48, 44, art)}</g><path d="M-5 -9h10v16h-10z" fill="var(--yellow)" stroke-width="2.5"/></g></g>`);
}
const walls = (room) => `
  ${loose('paper', 'poster', 'Tap to put your own poster here.', `<g class="sway">
    <rect x="1180" y="110" width="168" height="226" rx="5" fill="var(--night)"/>${picture(room, 'poster', 1188, 118, 152, 210, `
    <g fill="var(--lamp)" stroke="none"><circle cx="1206" cy="140" r="3"/><circle cx="1320" cy="160" r="3"/><circle cx="1214" cy="236" r="2.5"/><circle cx="1326" cy="256" r="3"/><circle cx="1296" cy="130" r="2"/></g>
    <circle cx="1316" cy="206" r="17" fill="var(--yellow)" stroke-width="3"/><path d="M1290 212q26 10 52 -14" fill="none" stroke-width="3"/>
    <path d="M1246 246l-20 26v-34zM1282 246l20 26v-34z" fill="var(--red)"/><path d="M1264 142q30 36 20 108h-40q-10 -72 20 -108z" fill="var(--cloth)"/><circle cx="1264" cy="196" r="13" fill="#7cc0dd"/><path d="M1252 254q12 40 12 40t12 -40z" fill="var(--yellow)"/>`)}</g>`)}
  ${loose('paper', 'pennant', 'Howzat! Backyard cricket champions.', `<g class="sway"><path d="M1386 122l170 48l-170 52z" fill="var(--red)"/><path d="M1386 112v122" stroke-width="7"/>
    <text x="1400" y="179" font-size="25" font-weight="800" fill="var(--paper)" stroke="none">CRICKET</text></g>`)}
  <path d="M1376 262q90 26 188 0" fill="none" stroke-width="3"/>
  ${polaroid(room, 'photo1', 1410, 272, -5, '<rect x="-24" y="8" width="48" height="44" fill="#8fd0ee"/><path d="M-24 52l16 -24l12 14l8 -8l12 18z" fill="var(--green)"/>')}
  ${polaroid(room, 'photo2', 1476, 278, 3, '<rect x="-24" y="8" width="48" height="44" fill="#f6a877"/><circle cx="0" cy="34" r="10" fill="var(--sun)"/><path d="M-24 40h48v12h-48z" fill="var(--teal)"/>')}
  ${polaroid(room, 'photo3', 1540, 270, 7, '<rect x="-24" y="8" width="48" height="44" fill="var(--marker)"/><path d="M-12 40q-2 -22 -4 -22l8 5h16l8 -5q-2 0 -4 22z" fill="#f0a35a"/>')}`;

/* ---------- window, switches, fan ---------- */
const windowScene = `
  ${fixed('window', 'Time moves fast out there.', `
    <rect x="130" y="110" width="270" height="300" rx="14" fill="var(--wood-dark)"/><rect x="146" y="126" width="238" height="268" rx="6" fill="url(#sky)"/>
    <g class="stars" fill="#fff" stroke="none"><circle cx="196" cy="160" r="2.5"/><circle cx="215" cy="205" r="2"/><circle cx="300" cy="150" r="2"/><circle cx="342" cy="236" r="2.5"/><circle cx="198" cy="262" r="2"/><circle cx="252" cy="152" r="2.5"/></g>
    <circle cx="304" cy="192" r="28" fill="var(--sun)"/>${face(304, 190, .72)}
    <path d="M146 394v-52h34v-26h38v40h22v-66h42v50h28v-30h36v38h38v46z" fill="var(--night)" stroke="none" opacity=".75"/>
    <path d="M190 328h8v9h-8zM204 344h8v9h-8zM250 302h8v9h-8zM264 322h8v9h-8zM322 334h8v9h-8zM336 350h8v9h-8z" fill="var(--lamp)" stroke="none"/>
    <path d="M265 126v268M146 260h238"/>`, 'tabindex="0" role="button" aria-label="Window, change the time of day"')}
  <g class="toy" data-toy="curtain" data-line="Swish." tabindex="0" role="button" aria-label="Curtains">
    <g class="curtain left"><g class="drawn"><path d="M108 108h158v314q-12 8 -26 0t-26 0t-26 0t-26 0t-26 0t-28 0z" fill="var(--red)"/><path d="M134 112v304M160 112v304M186 112v304M212 112v304M240 112v304" stroke-width="3" opacity=".35"/></g><g class="tied"><path d="M116 108h62q6 150 -46 316h-32q18 -160 16 -316z" fill="var(--red)"/><path d="M140 116q4 130 -18 296" stroke-width="3" opacity=".4" fill="none"/></g></g>
    <g class="curtain right"><g class="drawn"><path d="M422 108h-158v314q12 8 26 0t26 0t26 0t26 0t26 0t28 0z" fill="var(--red)"/><path d="M396 112v304M370 112v304M344 112v304M318 112v304M290 112v304" stroke-width="3" opacity=".35"/></g><g class="tied"><path d="M414 108h-62q-6 150 46 316h32q-18 -160 -16 -316z" fill="var(--red)"/><path d="M392 116q-4 130 18 296" stroke-width="3" opacity=".4" fill="none"/></g></g>
  </g>
  <path d="M108 104h314" stroke-width="12"/><rect x="112" y="408" width="306" height="18" rx="6" fill="var(--wood)"/>`;

const rocker = (id, x, line, icon) => `<g class="toy switch" data-toy="${id}" data-line="${line}" role="button" tabindex="0" aria-label="${line}"><rect x="${x}" y="372" width="28" height="58" rx="6" fill="var(--paper)"/><rect class="rocker" x="${x + 5}" y="378" width="18" height="24" rx="4" fill="var(--yellow)" stroke-width="3"/><g stroke-width="2.5" fill="none">${icon}</g></g>`;
const switches = `<rect x="1138" y="362" width="72" height="78" rx="10" fill="var(--cloth)"/>
  ${rocker('light', 1144, 'Room light', '<circle cx="1158" cy="413" r="5"/><path d="M1155 422h6"/>')}
  ${rocker('fan', 1176, 'Fan', '<path d="M1190 414q-9 -8 -2 -9q5 1 2 9q9 -5 8 2q-2 5 -8 -2q-1 10 -7 6q-3 -5 7 -6"/>')}`;
const ceilingFan = `<path d="M800 -900V14" stroke-width="8"/>
  <ellipse class="room-glow" cx="800" cy="60" rx="620" ry="430" fill="url(#gold)" stroke="none"/>
  <g transform="translate(800 18)"><g id="blades"><path d="M-14 -5h-150q-14 0 -14 7t14 7h150zM14 -5h150q14 0 14 7t-14 7h-150z" fill="var(--wood)"/></g><rect x="-22" y="-12" width="44" height="22" rx="9" fill="var(--teal)"/><path class="bowl" d="M-20 10h40q-2 17 -20 17t-20 -17z"/></g>`;

/* ---------- furniture ---------- */
const bed = `
  <rect x="-300" y="700" width="736" height="92" rx="12" fill="var(--wood)"/><path d="M400 790v44M-20 790v44" stroke-width="16"/>
  <rect x="-300" y="640" width="726" height="78" rx="26" fill="var(--cloth)"/>
  ${fixed('blanket', 'Five more minutes.', '<path d="M150 632h262q26 0 26 26v78q0 14 -14 14H136q-14 0 -12 -14z" fill="var(--teal)"/><path d="M150 632h54l-14 118h-54q-14 0 -12 -14z" fill="var(--yellow)"/><path d="M258 640l-10 102M322 640l-6 102M384 640l-2 102" stroke-width="3" opacity=".35"/>')}
  ${loose('pillow', 'pillow', 'The big pillow is a professional sleeper.', `<path d="M-14 556q60 -14 118 0q18 48 2 92q-62 12 -124 0q-14 -46 4 -92z" fill="#fff"/>${face(46, 600, 1.2)}`)}
  ${loose('pillow', 'pillow', 'The star pillow. Slightly squashed, very loved.', `<path d="${star(136, 612, 52)}" fill="var(--yellow)" stroke-width="5"/>${face(136, 612, .9)}`)}`;

const shelf = (room, books) => `
  <rect x="500" y="190" width="600" height="500" fill="var(--wood-deep)"/>
  <rect x="506" y="345" width="588" height="15" fill="var(--wood)"/><rect x="506" y="510" width="588" height="15" fill="var(--wood)"/>
  ${pillar(486)}${pillar(1078)}
  <rect x="468" y="164" width="664" height="28" rx="8" fill="var(--wood)"/><rect x="472" y="676" width="656" height="30" rx="8" fill="var(--wood)"/>
  ${row(books.slice(0, 6), 532, 345, 0)}
  ${loose('glass', 'frame', 'Tap to change the photo in this frame.', `<rect x="764" y="250" width="78" height="94" rx="6" fill="${frameColour(room)}"/>${picture(room, 'frame', 773, 259, 60, 76, `<rect x="775" y="261" width="56" height="72" rx="3" fill="var(--paper)"/>
    <path d="M794 306l-6 22l15 -7l15 7l-6 -22" fill="var(--red)" stroke-width="3"/><circle cx="803" cy="289" r="20" fill="var(--yellow)"/>${face(803, 287, .55)}`)}`)}
  ${row(books.slice(6, 11), 850, 345, 7)}
  ${row(books.slice(11, 15), 528, 510, 3)}${row(books.slice(15, 19), 922, 510, 9)}
  ${stack(books.slice(19, 23))}
  ${loose('glass', 'mug', 'Cha, two sugars. Still warm somehow.', `<path class="steam" d="M602 536q-7 -8 0 -14M618 536q-7 -8 0 -14" fill="none" stroke="var(--cloth)" stroke-width="3" opacity=".7"/>
    <path d="M632 546q18 -2 16 9t-18 9" fill="none"/><path d="M588 540h46v20q0 4 -4 4h-38q-4 0 -4 -4z" fill="var(--red)"/>`)}
  ${row(books.slice(23, 29), 712, 676, 14)}
  ${decor(room.settings.decor.low, 1005, 676)}
  ${decor(room.settings.decor.top1, 568, 164)}${decor(room.settings.decor.top2, 656, 164)}${decor(room.settings.decor.top3, 747, 164)}${decor(room.settings.decor.top4, 848, 164)}`;

const sheet = (i) => loose('sheet', 'sheet', 'Homework. Do not let the fan see it.', `<path d="M${1338 + i * 9} ${569 - i * 3}l8 -30h40l-6 30z" fill="#fff" stroke-width="3"/><path d="M${1350 + i * 9} ${549 - i * 3}h24M${1348 + i * 9} ${557 - i * 3}h24" stroke="#8fb3c9" stroke-width="2.5"/>`);
const desk = (room) => `
  <path d="M1196 590v236M1548 590v236" stroke-width="18"/>
  ${fixed('drawer', 'Mostly old chargers.', '<rect x="1406" y="600" width="132" height="62" rx="6" fill="var(--wood)"/><path d="M1462 630h20"/>')}
  ${fixed('drawer', 'The snack drawer. Empty again.', '<rect x="1406" y="662" width="132" height="62" rx="6" fill="var(--wood)"/><path d="M1462 692h20"/>')}
  <rect x="1160" y="572" width="440" height="30" rx="8" fill="var(--wood)"/>
  ${loose('screen', 'wallpaper', 'Tap to change the wallpaper.', `<path d="M1300 548h40v24h-40z" fill="var(--wood-deep)"/><rect x="1216" y="416" width="208" height="136" rx="14" fill="var(--book-5)"/>
    <g transform="translate(1230 430)" stroke="none">${room.settings.wallpaper === 'photo' && room.photos.wallpaper ? picture(room, 'wallpaper', 0, 0, 180, 108, '') : (PRESETS[room.settings.wallpaper] ?? PRESETS.game)()}</g><rect x="1230" y="430" width="180" height="108" rx="4" fill="none"/>`)}
  ${loose('metal', 'keyboard', 'Clack clack clack.', '<path d="M1226 560h64q10 0 10 12h-84q0 -12 10 -12z" fill="var(--cloth)"/>')}
  ${[0, 1, 2, 3, 4].map(sheet).join('')}
  ${loose('glass', 'lamp', 'Click.', `<ellipse class="lamp-glow" cx="1470" cy="540" rx="190" ry="130" fill="url(#gold)" stroke="none"/><g class="solid">
    <rect x="1476" y="556" width="72" height="16" rx="8" fill="var(--yellow)"/><path d="M1512 558l22 -58l-44 -42" fill="none" stroke-width="8"/><path d="M1500 432l-54 34q8 40 46 42l30 -50z" fill="var(--yellow)"/></g>`, 'role="button" tabindex="0" aria-label="Desk lamp"')}`;

const floorStuff = `
  ${fixed('rug', 'There is definitely something under it.', '<ellipse cx="800" cy="806" rx="330" ry="62" fill="var(--red)"/><ellipse cx="800" cy="806" rx="272" ry="46" fill="none" stroke="var(--lamp)" stroke-dasharray="16 14"/><ellipse cx="800" cy="806" rx="190" ry="29" fill="var(--teal)"/>')}
  ${loose('ball', 'ball', 'Goooal!', '<circle cx="664" cy="790" r="34" fill="#fff"/><path d="M664 774l15 11l-6 17h-18l-6 -17z" fill="var(--ink)" stroke-width="2"/><path d="M664 774v-17M679 785l17 -5M673 802l10 15M655 802l-10 15M649 785l-17 -5" stroke-width="3"/>')}
  ${loose('pillow', 'pillow', 'The floor cushion has seen every season finale.', `<path d="M868 768q66 -20 128 0q20 28 0 54q-64 18 -128 0q-20 -28 0 -54z" fill="var(--yellow)"/>${face(932, 794, 1.1)}`)}
  ${loose('bag', 'bag', 'Packed for the next trip already.', `<path d="M1246 732q0 -30 28 -30t28 30" fill="none" stroke-width="7"/><path d="M1216 768q0 -44 58 -44t58 44v64q0 12 -12 12h-92q-12 0 -12 -12z" fill="var(--teal)"/>
    <rect x="1238" y="790" width="72" height="42" rx="8" fill="var(--green)"/>${face(1274, 764, .9)}`)}`;

// Only visible on tall phone screens, where there is a lot of wall above the shelf.
const ceiling = `<g fill="none" stroke-width="3"><path d="M560 -900V-190M690 -900V-120M960 -900V-140M1060 -900V-146"/></g>
  <circle cx="560" cy="-164" r="28" fill="var(--red)"/>${face(560, -166, .7)}<circle cx="690" cy="-90" r="32" fill="#7cc0dd"/><path d="M645 -76q45 20 92 -28" fill="none"/>
  <circle cx="960" cy="-106" r="36" fill="var(--green)"/>${face(960, -108, .85)}<path d="M1018 -126l84 -22l-34 56l-14 -22z" fill="var(--cloth)"/><path d="M1102 -148l-48 34"/>`;

const pillar = (x) => `
  <rect x="${x}" y="196" width="36" height="478" fill="var(--wood)"/>
  <path d="M${x + 12} 226v418M${x + 24} 226v418" stroke="var(--wood-dark)" stroke-width="4"/>
  <rect x="${x - 8}" y="190" width="52" height="24" rx="6" fill="var(--wood)"/>
  <rect x="${x - 8}" y="656" width="52" height="24" rx="6" fill="var(--wood)"/>
  <rect x="${x - 4}" y="426" width="44" height="16" rx="6" fill="var(--yellow)"/>`;

const bulbs = () => {
  let out = '';
  for (let i = 0; i < 17; i++) {
    const t = i / 16, x = 40 + t * 1520, y = 26 + Math.abs(Math.sin(t * Math.PI * 4)) * 34;
    out += `<circle class="bulb" cx="${x}" cy="${y + 11}" r="26" fill="url(#gold)" stroke="none"/>
      <circle cx="${x}" cy="${y + 11}" r="8" fill="${['var(--lamp)', 'var(--red)', 'var(--green)', 'var(--cloth)'][i % 4]}" stroke-width="3"/>`;
  }
  return `<path d="M-300 26H40Q230 94 420 26T800 26T1180 26T1560 26H1900" fill="none" stroke-width="3"/>${out}`;
};

/** room: { years, books, settings, photos } */
export function drawRoom(root, room) {
  root.innerHTML = `
  <svg class="scene" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="My room">
    <defs>
      <radialGradient id="gold"><stop offset="0" stop-color="var(--lamp)" stop-opacity=".95"/><stop offset=".45" stop-color="var(--lamp)" stop-opacity=".38"/><stop offset="1" stop-color="var(--lamp)" stop-opacity="0"/></radialGradient>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky-a)"/><stop offset="1" stop-color="var(--sky-b)"/></linearGradient>
      <pattern id="stripe" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="var(--wall)"/><rect width="40" height="80" fill="var(--wall-stripe)"/></pattern>
      <pattern id="planks" width="260" height="96" patternUnits="userSpaceOnUse" y="706"><rect width="260" height="96" fill="var(--floor)"/><path d="M0 2h260M0 50h260M70 2v48M200 50v48" stroke="var(--floor-line)" stroke-width="4"/></pattern>
    </defs>
    <g ${S}>
      <rect x="-3000" y="-2000" width="7600" height="2700" fill="url(#stripe)" stroke="none"/>
      <rect x="-3000" y="560" width="7600" height="150" fill="var(--wall-low)"/><rect x="-3000" y="684" width="7600" height="24" fill="var(--wood)"/>
      <rect x="-3000" y="708" width="7600" height="3000" fill="url(#planks)" stroke="none"/>
      ${windowScene}${walls(room)}${switches}${ceiling}${ceilingFan}${floorStuff}${desk(room)}${bed}${shelf(room, shelfBooks(room.books))}
      <g id="shards"></g>
      <g class="cat" data-line="Mishti says: mrrp.">${catMarkup(face)}</g>
      <g id="held"></g>
      <rect class="dark" x="-3000" y="-2000" width="7600" height="6000" fill="var(--night)" stroke="none"/>
      <g class="lights">${bulbs()}</g>
      <g id="diaries">${drawDiaries(room.years)}</g>
    </g>
  </svg>`;
  return root.firstElementChild;
}

/** Fit the room to the screen. pan is in room units. Returns how far it can be panned each way (0: everything is visible). */
export function fitRoom(svg, pan = 0) {
  const aspect = innerWidth / innerHeight, tall = aspect < 0.9;
  const [x, y, w, h] = tall ? TALL : WIDE;
  // wider than the drawing: show all of it, the wall simply continues at the sides
  svg.setAttribute('preserveAspectRatio', `xMidYMid ${tall || aspect > 16 / 9 ? 'meet' : 'slice'}`);
  const middle = x + w / 2, seen = tall ? w : Math.min(1600, 900 * aspect);
  const range = [seen / 2 - middle, 1600 - seen / 2 - middle], shift = Math.max(range[0], Math.min(range[1], pan));
  svg.setAttribute('viewBox', `${x + shift} ${y} ${w} ${h}`);
  return { pan: shift, seen: 1600 - seen > 60 ? seen : 0 };
}
