// The sounds of the games: marimba, vibraphone, playing cards, a wood block and a pencil. All of them are short recordings
// (see THIRD-PARTY.md), and every note comes from one five-note scale, so that nothing you do sounds wrong or loud.
import { hallSound } from './cheer.js';

const WOOD = [['wood-1', 349.2], ['wood-2', 524.6], ['wood-3', 782.9], ['wood-4', 987.8]], METAL = [['metal-1', 587.3], ['metal-2', 880], ['metal-3', 1318.5]]; // the file, and its pitch
const MANY = { card: 4, tile: 3, pencil: 4 }, FILES = [...WOOD, ...METAL].map(s => s[0]).concat('low', ...Object.entries(MANY).map(([k, n]) => Array.from({ length: n }, (_, i) => `${k}-${i + 1}`)).flat());
const pitch = step => 293.66 * 2 ** (Math.floor(step / 5) + [0, 2, 4, 7, 9][step % 5] / 12); // step 0 is the D above middle C, step 5 the next D

export function gameSounds(ac) {
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const out = gain(1, ac.destination), hall = ac.createConvolver(), far = gain(.35, hall), bank = {}, last = {}; hall.buffer = hallSound(ac); hall.connect(out);
  const ready = Promise.all(FILES.map(async f => { const r = await fetch(`sounds/play/${f}.ogg`); if (!r.ok) throw new Error(`${f}: ${r.status}`); bank[f] = await ac.decodeAudioData(await r.arrayBuffer()); })).catch(e => console.error(e));
  function hit(file, { rate = 1, v = 1, at = 0, echo = true } = {}) {
    if (!bank[file]) return; const s = ac.createBufferSource(), g = gain(v, out); s.buffer = bank[file]; s.playbackRate.value = rate; s.connect(g); if (echo) g.connect(far); s.start(ac.currentTime + at);
  }
  const note = (set, step, v = 1, at = 0) => { const f = pitch(step), [file, own] = set.reduce((a, b) => Math.abs(Math.log(b[1] / f)) < Math.abs(Math.log(a[1] / f)) ? b : a); hit(file, { rate: f / own, v, at }); };
  const touch = (kind, v = 1) => { let n; do n = 1 + Math.floor(Math.random() * MANY[kind]); while (n === last[kind]); last[kind] = n; hit(`${kind}-${n}`, { rate: .94 + Math.random() * .12, v: v * (.85 + Math.random() * .15), echo: false }); }; // never the same one twice in a row
  const run = (steps, gap, v = 1) => steps.forEach((s, i) => note(METAL, s, v * (.7 + .3 * (i + 1) / steps.length), .16 + i * gap));
  const MOVES = {
    step: n => note(WOOD, n), // a right answer. The larger n, the higher
    no: () => hit('low'),
    lamp: n => note(METAL, [5, 7, 8, 10][n]),
    pair: n => { note(METAL, n); note(METAL, n + 2, 1, .12); },
    card: () => touch('card'), tile: () => touch('tile'), pencil: () => touch('pencil'),
    over: () => run([8, 5], .3, .8), win: () => run([5, 7, 8, 10], .13), best: () => { run([5, 7, 8, 10, 12], .12); [5, 8, 10].forEach(s => note(METAL, s, .6, .86)); }, // the end of a game, a solved one, and a new best
  };
  return { ready, play: (what, n) => MOVES[what](n), quiet: () => out.gain.setTargetAtTime(0, ac.currentTime, .05), loud: () => out.gain.setTargetAtTime(1, ac.currentTime, .02) };
}
