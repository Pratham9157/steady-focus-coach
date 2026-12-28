// Victory music for Steady. A small orchestra made of oscillators and noise: strings, brass, choir, harp, bells, drums and
// a hall. Each piece is played into memory first and then started as one sound, so it never stutters while you work.
// `hits` are its big moments in seconds. The show on the lake (scene.js) uses them to stay in time with the music.
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = n => { const [, l, s, o] = /^([A-G])(#|b)?(\d)$/.exec(n); return 440 * 2 ** ((NOTE[l] + (s === '#' ? 1 : s === 'b' ? -1 : 0) + (+o + 1) * 12 - 69) / 12); };
const list = s => s.split(' ');

// tune: [beat, note, length in beats]. chords: [beat, length, bass note, 'notes']
const PIECES = {
  bloom: { title: 'Full bloom', beat: .70, hits: [0, 2, 4, 6],
    chords: [[0, 2, 'G2', 'G3 B3 D4 A4'], [2, 2, 'A2', 'A3 C#4 E4 A4'], [4, 2, 'B2', 'B3 D4 F#4 A4'], [6, 5, 'D2', 'A3 D4 F#4 A4 D5']],
    tune: [[0, 'B4', 1.5], [1.5, 'D5', .5], [2, 'C#5', 1], [3, 'E5', 1], [4, 'D5', 1], [5, 'F#5', 1], [6, 'A5', 2.5], [8.5, 'D6', 2.5]],
    lead: 'violin', harp: .25, choir: .5, drums: [6], swell: 6, bells: [[6, 'D6'], [6.5, 'F#6'], [7, 'A6'], [7.5, 'D7'], [8.5, 'A6']] },
  fireworks: { title: 'Fireworks', beat: .52, hits: [1, 3, 5, 7, 9],
    chords: [[0, 1, 'D3', 'A3 D4'], [1, 2, 'Bb2', 'Bb3 D4 F4 Bb4'], [3, 2, 'C3', 'C4 E4 G4 C5'], [5, 7, 'D2', 'A3 D4 F#4 A4 D5']],
    tune: [[0, 'A4', .33], [.33, 'A4', .33], [.67, 'A4', .33], [1, 'Bb4', 1], [2, 'D5', .5], [2.5, 'F5', .5], [3, 'G5', 1], [4, 'E5', .5], [4.5, 'G5', .5], [5, 'A5', 2], [7, 'F#5', 1], [8, 'A5', 1], [9, 'D6', 3]],
    lead: 'brass', third: [[1, 'F4', 1], [3, 'E5', 1], [5, 'F#5', 2], [9, 'A5', 3], [9, 'F#5', 3]], choir: .55, drums: [1, 3, 5, 7, 8.5, 9], swell: 5, bells: [[9, 'D6'], [9.5, 'F#6'], [10, 'A6'], [10.5, 'D7']] },
  meteors: { title: 'Star rain', beat: .62, hits: [0, 1.5, 3, 4.5, 6.5],
    chords: [[0, 1.5, 'A2', 'A3 C#4 E4 B4'], [1.5, 1.5, 'B2', 'B3 D#4 F#4 C#5'], [3, 1.5, 'C#3', 'G#3 C#4 E4 B4'], [4.5, 2, 'A2', 'A3 C#4 E4 G#4'], [6.5, 5, 'E2', 'G#3 B3 E4 F#4 B4']],
    tune: [[0, 'E5', 1.5], [1.5, 'F#5', 1.5], [3, 'G#5', 1], [4, 'B5', .5], [4.5, 'C#6', 1], [5.5, 'B5', 1], [6.5, 'G#5', 1.5], [8, 'E6', 3]],
    lead: 'bell', falling: .125, choir: .9, drums: [6.5], swell: 6.5, bells: [[6.5, 'E6'], [7, 'B6'], [7.5, 'G#6'], [8, 'E7']] },
  lanterns: { title: 'Lantern night', beat: .56, hits: [0, 3, 6, 9, 12],
    chords: [[0, 3, 'C3', 'G3 C4 E4 B4'], [3, 3, 'B2', 'G3 B3 D4 G4'], [6, 3, 'A2', 'A3 C4 E4 G4'], [9, 3, 'D3', 'A3 D4 F#4 C5'], [12, 6, 'G2', 'G3 B3 D4 A4 B4']],
    tune: [[0, 'E5', 2], [2, 'G5', 1], [3, 'D5', 3], [6, 'C5', 1], [7, 'E5', 1], [8, 'A5', 1], [9, 'F#5', 2], [11, 'A5', 1], [12, 'B5', 3], [15, 'G5', 3]],
    lead: 'violin', harp: .5, choir: .85, drums: [12], swell: 12, bells: [[12, 'G6'], [13, 'B6'], [14, 'D7'], [15, 'G6']] },
};
export const SHOW_NAMES = ['bloom', 'fireworks', 'meteors', 'lanterns'];
export const hitsOf = name => PIECES[name].hits.map(b => b * PIECES[name].beat);
const lengthOf = p => Math.max(...p.chords.map(c => c[0] + c[1])) * p.beat + 3.2;

export const parts = ac => ({ // a volume and a filter, for every file that makes sounds
  gain(v, to) { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; },
  filt(type, f, q = .6, to) { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; if (to) x.connect(to); return x; },
});

/* ---------- the instruments: each takes a frequency, a start, a length and a loudness ---------- */
function orchestra(ac, out, hall) {
  const osc = (type, f, t, end, to, cents = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = cents; o.connect(to); o.start(t); o.stop(end); return o; };
  const { gain, filt } = parts(ac);
  const place = (pan, wet) => { const p = ac.createStereoPanner(); p.pan.value = pan; p.connect(out); p.connect(gain(wet, hall)); return p; };
  const vibrato = (os, t, end, depth, rate) => { if (!depth) return; const l = ac.createOscillator(), g = gain(0); l.frequency.value = rate * (.96 + Math.random() * .08); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(depth, t + .5); l.connect(g); os.forEach(o => g.connect(o.detune)); l.start(t); l.stop(end); };
  // rise, hold and fall of a note
  const shape = (t, dur, v, rise, fall, to) => { const g = gain(0, to), hold = Math.max(t + rise, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + rise); g.gain.setValueAtTime(v * .92, hold); g.gain.setTargetAtTime(0, hold, fall / 3.5); return [g, hold + fall * 1.6]; };
  let nb; const noise = () => { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; return s; };
  return {
    strings(f, t, dur, v, pan = 0, fall = 1.1) { const [g, end] = shape(t, dur, v, Math.min(.16, dur * .3), fall, place(pan, .6)), lp = filt('lowpass', 900, .4, g); lp.frequency.setValueAtTime(900, t); lp.frequency.linearRampToValueAtTime(Math.min(5200, 1700 + f * 2.4), t + Math.min(dur, 1.1)); vibrato([-9, 0, 8].map(c => osc('sawtooth', f, t, end, lp, c)), t, end, dur > .5 ? 5 : 0, 5.1); },
    violin(f, t, dur, v, fall = .7) { const [g, end] = shape(t, dur, v, .09, fall, place(.12, .7)), lp = filt('lowpass', 3600, .6, g); vibrato([-5, 6].map(c => osc('sawtooth', f, t, end, lp, c)), t, end, 11, 5.6); osc('sine', f, t, end, gain(.6, g)); },
    brass(f, t, dur, v, fall = .5) { const [g, end] = shape(t, dur * .94, v, .035, fall, place(-.12, .5)), lp = filt('lowpass', 500, .9, g); lp.frequency.setValueAtTime(480, t); lp.frequency.exponentialRampToValueAtTime(Math.min(6500, f * 6.5), t + .075); lp.frequency.exponentialRampToValueAtTime(Math.min(4200, f * 3.8), t + .34); vibrato([-6, 0, 7].map(c => osc('sawtooth', f, t, end, lp, c)), t, end, dur > .8 ? 7 : 0, 5.2); osc('triangle', f / 2, t, end, gain(.45, g)); },
    choir(f, t, dur, v, pan = 0, fall = 1.5) { const [g, end] = shape(t, dur, v, .34, fall, place(pan, .9)), all = gain(1); for (const [fr, q, a] of [[640, 5, 1], [1080, 7, .55], [2650, 8, .22]]) all.connect(filt('bandpass', fr, q, gain(a * 2.4, g))); vibrato([-11, 10].map(c => osc('sawtooth', f, t, end, all, c)), t, end, 14, 4.7); },
    bell(f, t, v, pan = .2) { const g = gain(0, place(pan, .8)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + 2.6); const c = osc('sine', f, t, t + 2.7, g), m = gain(0, c.frequency); m.gain.setValueAtTime(f * 2.1, t); m.gain.exponentialRampToValueAtTime(f * .01, t + .7); osc('sine', f * 3.51, t, t + 2.7, m); },
    harp(f, t, v, pan = -.25) { const g = gain(0, place(pan, .6)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0004, t + 1.5); const lp = filt('lowpass', 5200, .3, g); lp.frequency.setValueAtTime(5200, t); lp.frequency.exponentialRampToValueAtTime(700, t + .7); osc('triangle', f, t, t + 1.6, lp); osc('sawtooth', f, t, t + 1.6, gain(.16, lp), 3); },
    bass(f, t, dur, v) { const [g, end] = shape(t, dur, v, .05, .7, out); osc('sine', f, t, end, g); osc('sawtooth', f, t, end, filt('lowpass', 320, .5, gain(.45, g))); },
    drum(f, t, v) { const g = gain(0, place(0, .35)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + 1.2); const o = osc('sine', f * 1.7, t, t + 1.3, g); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + .09); const n = noise(), h = gain(0, place(0, .3)); h.gain.setValueAtTime(v * .7, t); h.gain.exponentialRampToValueAtTime(.0005, t + .12); n.connect(filt('lowpass', 900, .4, h)); n.start(t); n.stop(t + .15); },
    cymbal(t, before, v) { const g = gain(0, place(.1, .5)), n = noise(); g.gain.setValueAtTime(.0004, t - before); g.gain.exponentialRampToValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + 2.8); n.connect(filt('highpass', 5200, .5, g)); n.start(t - before); n.stop(t + 2.9); },
  };
}

/* ---------- playing a piece into memory ---------- */
export function hallSound(ac) { // the echo of a large room: noise that dies away and gets darker
  const len = Math.round(ac.sampleRate * 2.8), b = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < len; i++) { const t = i / ac.sampleRate, k = .75 * Math.exp(-t * 1.5) + .06; l += ((Math.random() * 2 - 1) - l) * k; d[i] = l * Math.exp(-t * 2.2) * Math.min(1, t / .012); } }
  return b;
}
export async function render(name, rate = 44100) {
  const p = PIECES[name], sec = lengthOf(p), ac = new OfflineAudioContext(2, Math.ceil(sec * rate), rate), B = b => .06 + b * p.beat;
  const glue = ac.createDynamicsCompressor(); glue.threshold.value = -9; glue.ratio.value = 2.4; glue.attack.value = .02; glue.release.value = .28; glue.connect(ac.destination);
  const hall = ac.createConvolver(); hall.buffer = hallSound(ac); const wet = ac.createGain(); wet.gain.value = 1.15; hall.connect(wet).connect(glue);
  const o = orchestra(ac, glue, hall), end = Math.max(...p.chords.map(c => c[0] + c[1]));
  const top = p.chords.at(-1)[0], grow = b => top ? .52 + .48 * Math.min(1, b / top) ** 1.4 : 1; // it builds up to the last chord
  for (const [b, len, root, notes] of p.chords) {
    const ns = list(notes), last = b + len >= end, d = len * p.beat * (last ? .66 : 1), t = B(b), v = grow(b), fall = last ? 4.6 : 1.1;
    ns.forEach((n, i) => { const pan = (i / Math.max(1, ns.length - 1) - .5) * 1.2; o.strings(hz(n), t, d, .050 * v, pan, fall); if (hz(n) < 330) o.strings(hz(n) * 2, t, d, .022 * v, -pan, fall); if (p.choir && i) o.choir(hz(n), t, d, .085 * v * p.choir, -pan * .8, fall); });
    o.bass(hz(root), t, d, .050 * v); o.strings(hz(root) * 2, t, d, .045 * v, 0, fall);
    if (p.harp || p.falling) { // broken chords: upwards for the harp, falling bells for the stars
      const up = ns.flatMap(n => [hz(n), hz(n) * 2]).sort((x, y) => x - y), step = p.harp || p.falling, count = Math.min(Math.round((last ? 2.2 : len) / step), 26);
      for (let i = 0; i < count; i++) { if (p.harp) o.harp(up[i % (up.length * 2 - 2) < up.length ? i % (up.length * 2 - 2) : up.length * 2 - 2 - i % (up.length * 2 - 2)], B(b + i * step), .13 * v * (last ? 1 - i / count * .6 : 1), -.3 + .6 * (i % up.length) / up.length); else o.bell(up[up.length - 1 - i % up.length] * 2, B(b + i * step), .040 * v, .7 * Math.sin(i * 1.7)); }
    }
  }
  for (const [b, n, len] of p.tune) { const f = hz(n), d = len * p.beat, v = grow(b), fall = b + len >= end - 1 ? 3.4 : .6; if (p.lead === 'bell') { o.bell(f, B(b), .17 * v, 0); o.violin(f / 2, B(b), d, .060 * v, fall); } else o[p.lead](f, B(b), d, (p.lead === 'brass' ? .115 : .120) * v, fall); if (p.lead === 'brass') o.violin(f, B(b), d, .045 * v, fall); }
  for (const [b, n, len] of p.third || []) o.brass(hz(n), B(b), len * p.beat, .065 * grow(b), 2.4);
  for (const [b, n] of p.bells || []) o.bell(hz(n), B(b), .085, .3 * Math.sin(b * 3));
  for (const b of p.drums || []) { const c = p.chords.findLast(x => x[0] <= b); o.drum(hz(c[2]) * (hz(c[2]) > 90 ? .5 : 1), B(b), .15 * grow(b)); }
  if (p.swell) o.cymbal(B(p.swell), Math.min(1.6, p.swell * p.beat), .085);
  const buf = await ac.startRendering(); let peak = 0; const n = buf.length, fade = rate * .5;
  for (let c = 0; c < 2; c++) for (const v of buf.getChannelData(c)) peak = Math.max(peak, Math.abs(v));
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= .86 / peak * Math.min(1, (n - i) / fade); }
  return buf;
}

let ready = {}, playing = null;
export const prepare = name => ready[name] || (ready = { [name]: render(name).catch(e => { console.error(e); return null; }) })[name]; // keeps one piece
export function stopMusic() { if (playing) { const { g, s, ac } = playing; g.gain.setTargetAtTime(0, ac.currentTime, .12); s.stop(ac.currentTime + .8); playing = null; } }
// Plays a piece. The promise is kept as soon as it sounds, so that the show can start with it.
export async function playMusic(ac, name, volume, onEnd) {
  const buf = await prepare(name); if (!buf || !(volume > 0)) return false;
  stopMusic(); const s = ac.createBufferSource(), g = ac.createGain(), me = { s, g, ac }; s.buffer = buf; g.gain.value = volume; s.connect(g).connect(ac.destination);
  s.onended = () => { if (playing === me) playing = null; onEnd && onEnd(); }; s.start(); playing = me; return true;
}
