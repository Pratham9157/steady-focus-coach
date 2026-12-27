// The sounds of the lake. Rain, waves, wind, crickets, bowls and the soft noise are made here. Thunder, stream, birds and
// fire are recordings that go round without a seam. Piano and guitar are recorded single notes, and the music they play is
// made up as it goes along: a slow round of sixteen chords which both follow, so they also fit together.
import { hallSound } from './cheer.js';

export const SOUNDS = [ // name, label, picture, loudness at the top of its slider
  ['rain', 'Rain', 'rain', .16], ['storm', 'Thunder', 'bolt', 1.4], ['brook', 'Stream', 'brook', .6], ['wave', 'Waves', 'wave', .8],
  ['wind', 'Wind', 'wind', 1], ['birds', 'Birds', 'bird', .95], ['bugs', 'Crickets', 'bug', .035], ['fire', 'Fire', 'flame', 1.9],
  ['piano', 'Piano', 'keys', 2.7], ['guitar', 'Guitar', 'guitar', 2.3], ['bowls', 'Bowls', 'bowl', .4], ['mist', 'Soft noise', 'mist', .8]];

const BAR = 4.2, STEP = BAR / 8, AHEAD = 5; // seconds. Notes are set down this far ahead, so nothing stutters while the window is hidden
const CHORDS = [ // bass note and four notes above it, as keys of a piano (60 is the middle C)
  [38, 57, 61, 64, 66], [47, 57, 59, 62, 66], [43, 59, 62, 66, 69], [45, 59, 62, 64, 66], [42, 57, 62, 66, 69], [43, 59, 62, 66, 71], [40, 55, 59, 62, 67], [45, 57, 62, 64, 69],
  [47, 54, 59, 62, 66], [42, 57, 61, 64, 69], [43, 59, 62, 66, 71], [38, 57, 62, 66, 69], [40, 59, 62, 66, 67], [42, 57, 61, 64, 66], [43, 59, 62, 64, 67], [45, 55, 59, 62, 64]];
const SCALE = [69, 71, 74, 76, 78, 81, 83, 86], TURNS = [[0, 3, 4], [2, 4, 6], [0, 4, 7], [1, 3, 6], [0, 2, 3, 6]]; // the piano's melody, and when its notes fall
const PICKS = [[0, 1, 2, 3, 4, 3, 2, 1], [0, 2, 1, 3, 0, 4, 3, 2], [0, 1, 3, 2, 4, 2, 3, 1]], LAST = [0, 1, 2, 3, 4, -1, -1, -1]; // which string the guitar picks. Every fourth bar rings out
const KEYS = { piano: { C2: 36, Fs2: 42, C3: 48, Fs3: 54, C4: 60, Fs4: 66, C5: 72, Fs5: 78 }, guitar: { E2: 40, As2: 46, E3: 52, As3: 58, E4: 64, As4: 70 } };
const BOWLS = [146.83, 220, 185, 293.66, 164.81, 246.94];
const any = a => a[Math.floor(Math.random() * a.length)], near = (v, by) => v * (1 + (Math.random() * 2 - 1) * by);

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
  const chan = {}, vol = {}, tunes = {}; let zero = 0;

  // Piano and guitar: the nearest recorded note, played a little faster or slower. The echo hangs on the slider too.
  async function strings(who, to, dull, wet) {
    const keys = KEYS[who], bufs = await Promise.all(Object.keys(keys).map(k => file(`${who}-${k}`))), at = Object.values(keys);
    const body = filt('lowpass', dull, .3); body.connect(to); body.connect(gain(wet, to.echo));
    return (key, t, v, long) => {
      const i = at.reduce((a, k, j) => Math.abs(k - key) < Math.abs(at[a] - key) ? j : a, 0), s = ac.createBufferSource(), g = gain(0, body), rate = 2 ** ((key - at[i]) / 12); t = Math.max(ac.currentTime, t);
      const end = Math.min(long, bufs[i].duration / rate - .3); s.buffer = bufs[i]; s.playbackRate.value = rate; s.connect(g);
      g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + end, .22); s.start(t); s.stop(t + end + 1.4);
    };
  }
  const MAKE = {
    rain(to) { noise().connect(filt('bandpass', 2100, .5)).connect(to); },
    mist(to) { noise(true).connect(filt('lowpass', 420)).connect(to); },
    wave(to) { const sw = gain(.5, to); osc(.11).connect(gain(.42)).connect(sw.gain); noise(true).connect(filt('lowpass', 900)).connect(sw); },
    bugs(to) { for (const [f, r] of [[4300, 17], [4720, 13]]) { const a = gain(.5), e = gain(.5); osc(r, 'square').connect(gain(.5)).connect(a.gain); osc(.37 + r / 90).connect(gain(.5)).connect(e.gain); osc(f).connect(a).connect(e).connect(to); } },
    wind(to) { // two layers of air. Their gusts are slower than a breath and never fall together the same way
      for (const [f, q, v, slow, slower] of [[260, .7, 1, .061, .023], [620, 1.6, .42, .083, .037]]) {
        const air = filt('bandpass', f, q), gust = gain(.62, to); noise(true).connect(air).connect(gain(v)).connect(gust);
        for (const [r, d] of [[slow, .24], [slower, .14]]) { const o = osc(r); o.connect(gain(d)).connect(gust.gain); o.connect(gain(f * d)).connect(air.frequency); }
      }
    },
    async storm(to) { loop(await file('thunder'), to); },
    async brook(to) { loop(await file('stream'), to); },
    async fire(to) { const soft = ac.createDynamicsCompressor(); soft.threshold.value = -22; soft.ratio.value = 5; soft.attack.value = .002; soft.connect(gain(.55, to)); loop(await file('fire'), soft); },
    async birds(to) { const b = await file('birds'), far = ac.createStereoPanner(); far.pan.value = -.45; far.connect(gain(.5, to)); loop(b, to); loop(b, far, .93, b.duration * .46); }, // the second flock keeps the round from being heard
    async piano(to) {
      const key = await strings('piano', to, 3400, .5); let turn = TURNS[0], spot = 3;
      tunes.piano = (s, t, first) => {
        const bar = Math.floor(s / 8), i = s % 8, [bass, ...up] = CHORDS[bar % 16];
        if (!i || first) { key(bass, t, near(.5, .1), BAR * 1.1); up.slice(0, 3).forEach((n, k) => key(n, t + .05 + k * near(.05, .3), near(.3, .15), BAR * .9)); }
        else if (i === 4 && Math.random() < .55) key(bass + 7, t + .01, near(.26, .2), BAR * .6);
        else if (Math.random() < .28) key(any(up), t + Math.random() * .03, near(.2, .2), BAR * .5);
        if (!i && bar % 2 === 0) turn = any(TURNS);
        if (bar % 4 === 3 || !turn.includes(i)) return;
        spot = Math.min(SCALE.length - 1, Math.max(0, spot + any([-2, -1, -1, 1, 1, 2])));
        if (i % 4 === 0) spot = SCALE.map((n, k) => [Math.abs(k - spot) + (up.some(u => (n - u) % 12 === 0) ? 0 : 9), k]).sort((a, b) => a[0] - b[0])[0][1]; // the strong beats fit the chord
        key(SCALE[spot], t + .02 + Math.random() * .03, near(.46, .15), BAR * .7);
      };
    },
    async guitar(to) {
      const pick = await strings('guitar', to, 4800, .3); let hand = PICKS[0];
      tunes.guitar = (s, t, first) => {
        const bar = Math.floor(s / 8), i = s % 8, [bass, ...up] = CHORDS[bar % 16]; if (!i) hand = bar % 4 === 3 ? LAST : any(PICKS);
        const n = first ? 0 : hand[i]; if (n < 0) return;
        const low = bass < 40 ? bass + 12 : bass; pick(n ? up[n - 1] : i && !first ? low + 7 : low, t + Math.random() * .018, near(n ? n === 4 ? .5 : .38 : .55, .12), BAR * (hand === LAST ? 1.2 : .62));
      };
    },
    bowls(to) {
      let next = 0, i = 0; const body = gain(1, to); body.connect(gain(.6, to.echo));
      tunes.bowls = (s, t, first) => {
        if (!first && s < next) return; next = s + 18 + Math.floor(Math.random() * 9); const f = BOWLS[i++ % BOWLS.length], v = near(1, .15);
        for (const [m, a, long] of [[1, .5, 4.2], [2.71, .16, 2.4], [5.2, .045, 1.1]]) for (const by of [-.35, .35]) { // two tones that lie close together make the slow shimmer
          const o = ac.createOscillator(), g = gain(0, body); o.frequency.value = f * m + by * m ** .5; o.connect(g);
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * v, t + .05); g.gain.setTargetAtTime(0, t + .05, long); o.start(t); o.stop(t + long * 6);
        }
      };
    },
  };
  // Call this once a second: it writes down the next notes
  function beat() {
    const now = ac.currentTime;
    for (const k in tunes) {
      if (!vol[k]) continue; if (!zero) zero = now + .12;
      const p = tunes[k], from = Math.ceil((now + .05 - zero) / STEP); let s = p.next || 0, first = !p.next || s < from; if (first) s = Math.max(0, from);
      for (; zero + s * STEP < now + AHEAD; s++) { p(s, zero + s * STEP, first); first = false; } p.next = s;
    }
  }
  async function set(k, v) {
    vol[k] = v; if (!chan[k] && !v) return;
    const top = SOUNDS.find(s => s[0] === k)[3];
    if (!chan[k]) { const to = gain(0, mix), c = chan[k] = { to, on: null }; if (['piano', 'guitar', 'bowls'].includes(k)) to.echo = c.echo = gain(0, hall()); c.on = Promise.resolve(MAKE[k](to)); c.on.catch(() => delete chan[k]); }
    const c = chan[k]; for (const g of [c.to, c.echo]) if (g) g.gain.setTargetAtTime(v * top, ac.currentTime, .12);
    await c.on; beat();
  }
  return { set, beat };
}
