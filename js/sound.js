// Tiny sounds made in code, so there is nothing to download.
let ctx;
let on = localStorage.getItem('sound') !== 'off';
export const soundOn = () => on;
export function toggleSound() { on = !on; localStorage.setItem('sound', on ? 'on' : 'off'); if (on) tap(); return on; }

const ready = () => { if (!on) return null; ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };

function tone(freq, to, length, volume, type = 'sine', delay = 0) {
  const c = ready(); if (!c) return;
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.0001, t + length);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + length);
}
export const tap = () => tone(420, 620, .09, .07);
export const thud = () => tone(150, 60, .2, .25);
export const chime = () => [523, 659, 784].forEach((f, i) => tone(f, f, .5, .05, 'triangle', i * .09));
export const purr = () => { for (let i = 0; i < 9; i++) tone(58, 44, .07, .16, 'triangle', i * .085); };

/** A short burst of filtered noise: the base of every crash and rip. */
function noise(length, volume, from, to = from, type = 'bandpass', q = .8, delay = 0) {
  const c = ready(); if (!c) return;
  const n = Math.ceil(c.sampleRate * length), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + delay;
  s.buffer = buf; f.type = type; f.Q.value = q; g.gain.value = volume;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + length);
  s.connect(f).connect(g).connect(c.destination); s.start(t);
}
const shardsRing = (base) => { for (let i = 0; i < 7; i++) { const f = base * (1 + Math.random() * 1.6); tone(f, f * .97, .12 + Math.random() * .3, .045, 'sine', Math.random() * .16); } };
const CRASH = {
  glass() { noise(.35, .5, 5200, 2600, 'highpass'); shardsRing(2100); },
  screen() { noise(.5, .55, 4200, 900, 'highpass'); shardsRing(1500); tone(180, 40, .5, .2, 'sawtooth'); },
  pot() { noise(.3, .5, 1500, 500); shardsRing(700); thud(); },
  metal() { [320, 507, 811, 1190].forEach((f) => tone(f, f * .98, .55, .06, 'triangle')); noise(.18, .4, 2400, 900); },
  book() { thud(); noise(.4, .3, 2600, 1200); }, paper() { noise(.45, .35, 3800, 1400, 'bandpass', 1.4); },
  bag() { noise(.35, .45, 900, 400); thud(); }, pillow() { noise(.4, .3, 700, 260, 'lowpass'); }, ball: thud,
};
export const crash = (mat) => (CRASH[mat] ?? CRASH.glass)();
export const click = () => { tone(1500, 900, .025, .12, 'square'); tone(700, 500, .03, .08, 'square', .03); };
export const meow = () => { tone(620, 880, .16, .09, 'triangle'); tone(880, 480, .32, .09, 'triangle', .15); };
export const chirp = () => [0, .09, .2].forEach((d) => tone(2300, 3300, .06, .05, 'sine', d));
