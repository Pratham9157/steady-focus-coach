// Small games for Steady: a 60-second warm-up before focus, and the games for breaks (six of them are in boards.js).
// Each one draws into `stage`, reports back through callbacks, and returns a stop() function. play(name, n) makes a sound (taps.js).
import { el, shuffle, hunt, lights, slide, out, merge, sudoku } from './boards.js';
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- warm-up: follow the dot, then tap only the gold circles ---------- */
const WARM_SEC = 60, DOT_SEC = 30, BEAT = 1.4, SHOW = 1;

export function warmUp(stage, { say, play, progress, done }) {
  // With reduced motion there is no moving dot, so the whole minute is the tapping part
  const dotSec = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DOT_SEC;
  const dot = el('i', 'dot');
  stage.replaceChildren(dot);
  const t0 = performance.now();
  let raf = 0, tapping = false, circle = null, nextAt = dotSec + 1, golds = 0, hits = 0, slips = 0;
  const place = (x, y) => { dot.style.left = x * 100 + '%'; dot.style.top = y * 100 + '%'; };

  const tap = () => {
    if (!circle || circle.tapped) return;
    circle.tapped = true;
    if (circle.gold) play('step', 3 + hits++ % 5); else { slips++; play('no'); }
    dot.classList.add(circle.gold ? 'yes' : 'no');
  };
  const onKey = e => { if (e.code === 'Space' && tapping) { e.preventDefault(); if (!e.repeat) tap(); } };
  dot.addEventListener('pointerdown', tap);
  stage.addEventListener('keydown', onKey);
  if (dotSec) say('Follow the dot with your eyes. Keep your head still and breathe slowly.');

  const frame = () => {
    const s = (performance.now() - t0) / 1000;
    progress(Math.min(1, s / WARM_SEC));
    if (s >= WARM_SEC) { stop(); done({ hits, golds, slips }); return; }
    if (s < dotSec) place(.5 + .42 * Math.sin(s * .9), .5 + .36 * Math.sin(s * 1.27));
    else {
      if (!tapping) { tapping = true; dot.className = 'dot tap off'; say('Now tap only the gold circles, or press Space. Let the others go by.'); }
      if (circle && s >= circle.until) { circle = null; dot.classList.add('off'); }
      if (!circle && s >= nextAt && s < WARM_SEC - SHOW) {
        const gold = Math.random() < .5;
        circle = { gold, until: s + SHOW, tapped: false };
        nextAt = s + BEAT;
        if (gold) golds++;
        dot.className = 'dot tap ' + (gold ? 'gold' : Math.random() < .5 ? 'blue' : 'violet');
        place(rand(.15, .85), rand(.2, .8));
      }
    }
    raf = requestAnimationFrame(frame);
  };
  const stop = () => { cancelAnimationFrame(raf); stage.removeEventListener('keydown', onKey); };
  frame();
  return stop;
}

/* ---------- memory match: eight pairs ---------- */
const svg = body => `<svg viewBox="0 0 40 40" aria-hidden="true">${body}</svg>`;
const turn = (n, f) => Array.from({ length: n }, (_, i) => f(i * 360 / n)).join('');
const CARDS = {
  sun: svg(turn(8, a => `<path d="M20 4v6" stroke="#e39b2d" stroke-width="3" stroke-linecap="round" transform="rotate(${a} 20 20)"/>`) + '<circle cx="20" cy="20" r="8" fill="#e39b2d"/>'),
  moon: svg('<path d="M25 5a15 15 0 1 0 9 22A13 13 0 0 1 25 5z" fill="#5d6aa8"/>'),
  leaf: svg('<path d="M7 33C5 16 16 7 34 6c1 18-9 29-27 27z" fill="#4f9d62"/><path d="M8 32L26 14" stroke="#fff4e0" stroke-width="2"/>'),
  flower: svg(turn(5, a => `<circle cx="20" cy="11" r="6.5" fill="#dd6f91" transform="rotate(${a} 20 20)"/>`) + '<circle cx="20" cy="20" r="5" fill="#fff4e0"/>'),
  waves: svg([12, 20, 28].map(y => `<path d="M5 ${y}q5-6 10 0t10 0 10 0" fill="none" stroke="#2f86a6" stroke-width="3.5" stroke-linecap="round"/>`).join('')),
  tree: svg('<path d="M17 28h6v8h-6z" fill="#6b4f3a"/><path d="M20 4l13 25H7z" fill="#2c5f4a"/>'),
  cloud: svg('<g fill="#7d929c"><circle cx="14" cy="23" r="7"/><circle cx="22" cy="17" r="9"/><circle cx="29" cy="24" r="6"/><path d="M14 22h15v8H14z"/></g>'),
  star: svg('<path d="M20 4l4.9 10.4 11.4 1.5-8.3 7.9 2.1 11.3L20 29.6 9.9 35.1 12 23.8 3.7 15.9 15.1 14.4z" fill="#c4502f"/>'),
};

function memory(stage, { say, play, done }) {
  const grid = el('div', 'mem'), names = shuffle([...Object.keys(CARDS), ...Object.keys(CARDS)]);
  let open = [], moves = 0, found = 0, t0 = 0, backT = 0;
  const label = (b, text) => b.setAttribute('aria-label', `Card ${+b.dataset.i + 1}, ${text}`);
  const hide = () => { clearTimeout(backT); backT = 0; for (const b of open) { b.className = ''; b.replaceChildren(); label(b, 'face down'); } open = []; };
  names.forEach((_, i) => { const b = el('button', '', { type: 'button' }); b.dataset.i = i; label(b, 'face down'); grid.append(b); });
  stage.replaceChildren(grid);
  say('Find the eight pairs in as few moves as you can.');

  grid.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.className) return;       // already face up
    if (backT) hide();                   // a new card turns the last mismatch back straight away
    t0 = t0 || performance.now(); play('card');
    const name = names[b.dataset.i];
    b.className = 'up'; b.innerHTML = CARDS[name]; label(b, name);
    open.push(b);
    if (open.length < 2) return;
    moves++;
    if (names[open[0].dataset.i] === name) {
      open.forEach(x => { x.className = 'up got'; });
      open = []; found++; play('pair', 4 + Math.ceil(found / 2));
      if (found === 8) return done({ moves, sec: Math.round((performance.now() - t0) / 1000) });
    } else backT = setTimeout(() => { hide(); play('card'); }, 900);
    say(`${found} of 8 pairs, ${moves} ${moves === 1 ? 'move' : 'moves'}.`);
  });
  return () => clearTimeout(backT);
}

/* ---------- reaction test: five rounds, average time ---------- */
const ROUNDS = 5, TOO_FAST = 100; // nobody reacts in under 100 ms, so that was a guess

function reaction(stage, { say, play, done }) {
  const pad = el('button', 'pad', { type: 'button' }), times = [];
  let state = '', timer = 0, t0 = 0;
  const show = (s, text) => { state = s; pad.className = 'pad ' + s; pad.textContent = text; };
  const wait = () => { show('wait', 'Wait for gold…'); timer = setTimeout(() => { show('go', 'Now!'); t0 = performance.now(); }, rand(1300, 3600)); };
  const early = () => { play('no'); pause('Too soon. Wait for gold.'); }; // the gold itself is silent: with a sound you would react faster, and old results couldn't be compared
  const pause = text => { clearTimeout(timer); show('rest', text); timer = setTimeout(wait, 1100); };
  const press = () => {
    if (state === 'wait') return early();
    if (state !== 'go') return;
    const ms = Math.round(performance.now() - t0);
    if (ms < TOO_FAST) return early();
    times.push(ms); play('step', 3 + times.length);
    say(`Round ${times.length} of ${ROUNDS}: ${ms} ms.`);
    if (times.length < ROUNDS) return pause(ms + ' ms');
    const avg = Math.round(times.reduce((a, b) => a + b, 0) / ROUNDS);
    show('rest', avg + ' ms');
    done({ ms: avg });
  };
  pad.addEventListener('pointerdown', press);
  pad.addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); press(); } });
  stage.replaceChildren(pad);
  pad.focus();
  say(`Tap, or press Space, as soon as it turns gold. ${ROUNDS} rounds.`);
  wait();
  return () => clearTimeout(timer);
}

const time = s => s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`, faster = (a, b) => a.sec < b.sec, fewer = (a, b) => a.moves < b.moves || (a.moves === b.moves && a.sec < b.sec);
export const GAMES = { // the name, the picture, how to start it, which of two results is better, and a result in words. ends: it can only end, not be solved
  memory: { title: 'Memory match', pic: 'grid', start: memory, better: fewer, text: r => `${r.moves} moves in ${time(r.sec)}` },
  reaction: { title: 'Reaction test', pic: 'bolt', start: reaction, better: (a, b) => a.ms < b.ms, text: r => `${r.ms} ms on average` },
  hunt: { title: 'Number hunt', pic: 'count', start: hunt, better: faster, text: r => time(r.sec) },
  lights: { title: 'Light echo', pic: 'lights', start: lights, ends: true, better: (a, b) => a.row > b.row, text: r => `${r.row} in a row` },
  slide: { title: 'Sliding tiles', pic: 'slide', start: slide, better: faster, text: r => `${time(r.sec)}, ${r.moves} moves` },
  out: { title: 'Lanterns out', pic: 'lamp', start: out, better: fewer, text: r => `${r.moves} taps in ${time(r.sec)}` },
  merge: { title: '2048', pic: 'merge', start: merge, ends: true, better: (a, b) => a.score > b.score, text: r => `${r.score} points` },
  sudoku: { title: 'Mini sudoku', pic: 'nine', start: sudoku, better: faster, text: r => time(r.sec) },
};
