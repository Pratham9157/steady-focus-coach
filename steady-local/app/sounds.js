// The sounds of the lake. Thunder, stream, fire, waves, wind and birds are recordings, piano and guitar are pieces that
// people really played (see THIRD-PARTY.md). Rain, crickets, bowls and the soft noise are made here.
import { hallSound } from './cheer.js';

export const SOUNDS = [ // name, label, picture, loudness at the top of its slider
  ['rain', 'Rain', 'rain', .16], ['storm', 'Thunder', 'bolt', 1.4], ['brook', 'Stream', 'brook', .6], ['wave', 'Waves', 'wave', .62],
  ['wind', 'Wind', 'wind', .55], ['birds', 'Birds', 'bird', .52], ['bugs', 'Crickets', 'bug', .035], ['fire', 'Fire', 'flame', 1.9],
  ['piano', 'Piano', 'keys', .62], ['guitar', 'Guitar', 'guitar', .62], ['bowls', 'Bowls', 'bowl', .4], ['mist', 'Soft noise', 'mist', .8]];

// The long recordings. Each file begins and ends softly. `over`: how many seconds before the end of one the next one begins
const TAPES = { wave: { files: ['waves'], over: 6 }, wind: { files: ['wind'], over: 6 }, birds: { files: ['birds'], over: 6 },
  piano: { files: ['piano-1', 'piano-2', 'piano-3', 'piano-4'], over: 1 }, guitar: { files: ['guitar-1', 'guitar-2', 'guitar-3', 'guitar-4', 'guitar-5'], over: 1 } };
const BOWLS = [146.83, 220, 185, 293.66, 164.81, 246.94];

export function soundscape(ac, out) {
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filt = (type, f, q = .6) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
  const osc = (f, type = 'sine') => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; };
  const noise = brown => { const b = ac.createBuffer(1, ac.sampleRate * 5, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.4; } else d[i] = w; } const n = ac.createBufferSource(); n.buffer = b; n.loop = true; n.start(); return n; };
  const file = async name => { const r = await fetch(`sounds/${name}.ogg`); if (!r.ok) throw new Error(`${name}: ${r.status}`); return ac.decodeAudioData(await r.arrayBuffer()); };
  const loop = (b, to, rate = 1, at = 0) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, at); };
  let hallIn; const hall = () => { if (!hallIn) { hallIn = ac.createConvolver(); hallIn.buffer = hallSound(ac); hallIn.connect(mix); } return hallIn; };
  // Many sliders at the top together would be too loud for the speaker: this holds back only the tips. The last gain takes back what a compressor adds by itself
  const mix = gain(1), tips = ac.createDynamicsCompressor(); tips.threshold.value = -4; tips.knee.value = 3; tips.ratio.value = 14; tips.attack.value = .003; tips.release.value = .2; mix.connect(tips).connect(gain(.8, out));
  const chan = {}, vol = {};

  // Plays long recordings from two decks by turns, straight from the packed file. Unpacked, a few minutes of sound would fill 100 MB
  function tape({ files, over }, to) {
    const decks = [0, 1].map(() => { const d = new Audio(); ac.createMediaElementSource(d).connect(to); return d; }), now = () => decks[turn]; let turn = 0, at = Math.floor(Math.random() * files.length), busy = false;
    async function next() {
      if (busy) return; busy = true;
      try {
        const r = await fetch(`sounds/${files[at % files.length]}.ogg`); if (!r.ok) throw new Error(`${files[at % files.length]}: ${r.status}`);
        const packed = await r.blob(), first = !now().src, d = decks[turn ^= 1], old = d.src; d.src = URL.createObjectURL(packed); if (old) URL.revokeObjectURL(old); at++; await d.play();
        if (first && files.length < 2) d.currentTime = over + Math.random() * (d.duration - 3 * over); // the first time somewhere in the middle: heard at once, and not the same every day
      } finally { busy = false; }
    }
    return {
      play: () => decks.some(d => d.src && !d.ended) ? Promise.all(decks.map(d => d.src && !d.ended && d.paused && d.play())) : next(),
      stop() { for (const d of decks) d.pause(); },
      beat() { const d = now(), left = d.duration - d.currentTime - over; if (left < 1.1 && (d.ended || !d.paused)) setTimeout(() => { if (now() === d && (d.ended || !d.paused)) next().catch(() => {}); }, Math.max(0, left * 1000)); },
    };
  }
  const MAKE = {
    rain(to) { noise().connect(filt('bandpass', 2100, .5)).connect(to); },
    mist(to) { noise(true).connect(filt('lowpass', 420)).connect(to); },
    bugs(to) { for (const [f, r] of [[4300, 17], [4720, 13]]) { const a = gain(.5), e = gain(.5); osc(r, 'square').connect(gain(.5)).connect(a.gain); osc(.37 + r / 90).connect(gain(.5)).connect(e.gain); osc(f).connect(a).connect(e).connect(to); } },
    async storm(to) { loop(await file('thunder'), to); },
    async brook(to) { loop(await file('stream'), to); },
    async fire(to) { const soft = ac.createDynamicsCompressor(); soft.threshold.value = -22; soft.ratio.value = 5; soft.attack.value = .002; soft.connect(gain(.55, to)); loop(await file('fire'), soft); },
    bowls(to) {
      let due = 0, i = 0; const body = gain(1, to); body.connect(gain(.6, to.echo));
      return { play() { due = 0; }, beat() { // the next stroke is set down ahead of time, so nothing stutters while the window is hidden
        if (ac.currentTime < due) return; const f = BOWLS[i++ % BOWLS.length], v = .85 + Math.random() * .3, t = ac.currentTime + .1; due = t + 9.5 + Math.random() * 4.5;
        for (const [m, a, long] of [[1, .5, 4.2], [2.71, .16, 2.4], [5.2, .045, 1.1]]) for (const by of [-.35, .35]) { // two tones that lie close together make the slow shimmer
          const o = ac.createOscillator(), g = gain(0, body); o.frequency.value = f * m + by * m ** .5; o.connect(g);
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * v, t + .05); g.gain.setTargetAtTime(0, t + .05, long); o.start(t); o.stop(t + long * 6);
        }
      } };
    },
  };
  // Call this once a second: it starts the next recording or stroke when its time has come
  function beat() { for (const k in chan) if (vol[k]) chan[k].on?.then(p => vol[k] && p?.beat?.()).catch(() => {}); }
  async function set(k, v) {
    const was = vol[k]; vol[k] = v; if (!chan[k] && !v) return;
    const top = SOUNDS.find(s => s[0] === k)[3];
    if (!chan[k]) { const to = gain(0, mix), c = chan[k] = { to }; if (k === 'bowls') to.echo = c.echo = gain(0, hall()); c.on = Promise.resolve(TAPES[k] ? tape(TAPES[k], to) : MAKE[k](to)); }
    const c = chan[k]; for (const g of [c.to, c.echo]) if (g) g.gain.setTargetAtTime(v * top, ac.currentTime, .12);
    try {
      const p = await c.on; if (vol[k] && !was) await p?.play?.(); if (vol[k]) p?.beat?.();
      if (!vol[k]) setTimeout(() => { if (!vol[k]) p?.stop?.(); }, 800); // a silent recording rests and goes on from there
    } catch (e) { if (e.name !== 'AbortError') { if (chan[k] === c) delete chan[k]; vol[k] = 0; throw e; } }
  }
  return { set, beat };
}
