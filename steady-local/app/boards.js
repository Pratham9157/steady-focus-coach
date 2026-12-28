// Six break games that are played on a board of squares. Each one draws into `stage`, tells you things with say(), reports
// a finished game with done(), makes sounds with play() (taps.js), and returns a stop() function. The arrow keys go from square to square.
export const el = (tag, cls, props = {}) => Object.assign(document.createElement(tag), { className: cls || '' }, props);
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const any = a => a[Math.floor(Math.random() * a.length)], range = n => Array.from({ length: n }, (_, i) => i);
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const clock = () => { let t0 = 0; return { start() { t0 = t0 || performance.now(); }, sec: () => Math.round((performance.now() - t0) / 100) / 10 }; };
const beside = (i, w, h = w) => Object.values(ARROWS).map(([x, y]) => [i % w + x, Math.floor(i / w) + y]).filter(([x, y]) => x >= 0 && y >= 0 && x < w && y < h).map(([x, y]) => y * w + x);

// A board of w times h buttons in the middle of the stage
function board(stage, cls, w, h, press) {
  const grid = el('div', 'grid ' + cls), cells = range(w * h).map(i => { const b = el('button', '', { type: 'button' }); b.dataset.i = i; return b; });
  grid.style.setProperty('--w', w); grid.style.setProperty('--h', h); grid.append(...cells); stage.replaceChildren(grid);
  grid.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) press(+b.dataset.i, b); });
  grid.addEventListener('keydown', e => {
    const a = ARROWS[e.key], i = cells.indexOf(e.target); if (!a || i < 0) return;
    const x = i % w + a[0], y = Math.floor(i / w) + a[1]; e.preventDefault(); if (x >= 0 && y >= 0 && x < w && y < h) cells[y * w + x].focus();
  });
  return { grid, cells };
}

/* ---------- number hunt: tap 1 to 25 in order ---------- */
export function hunt(stage, { say, play, done }) {
  const nums = shuffle(range(25).map(i => i + 1)), time = clock(); let next = 1;
  const { cells } = board(stage, 'hunt', 5, 5, (i, b) => {
    time.start(); if (nums[i] !== next) { if (nums[i] > next) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); play('no'); } return; }
    b.className = 'got'; play('step', Math.floor((next - 1) / 5) + (next - 1) % 5); // five notes up, and the next five begin one higher
    if (++next > 25) return done({ sec: time.sec() }); say(`Next: ${next}`);
  });
  cells.forEach((b, i) => { b.textContent = nums[i]; }); say('Tap the numbers from 1 to 25 in order, as fast as you can.');
  return () => {};
}

/* ---------- light echo: repeat a row that gets longer ---------- */
const lamp = () => { const s = el('span'); s.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-lamp"/></svg>'; return s; };
const LAMPS = ['Gold', 'Rose', 'Teal', 'Violet'];
export function lights(stage, { say, play, done }) {
  let bag = shuffle(range(4)); const draw = () => { if (!bag.length) do bag = shuffle([...range(4), ...range(4)]); while (bag[7] === row.at(-1) || bag.some((n, i) => n === bag[i + 1])); return bag.pop(); }; // the first four lights are four colours, and after that every eight hold each colour twice
  const row = []; row.push(draw(), draw()); let at = -1, timers = [], over = false; // at: which light of the row you are at. -1 while the row is shown
  const later = (f, ms) => timers.push(setTimeout(f, ms)), light = (i, ms) => { cells[i].classList.add('lit'); later(() => cells[i].classList.remove('lit'), ms); }, flash = (i, ms) => { light(i, ms); play('lamp', i); }; // every light has its own note
  const show = () => { at = -1; grid.classList.add('watch'); say(`Watch. ${row.length} lights.`); row.forEach((n, k) => later(() => flash(n, 420), 700 + k * 640)); later(() => { at = 0; grid.classList.remove('watch'); say('Your turn.'); }, 700 + row.length * 640); };
  const press = i => {
    if (at < 0 || over) return; timers.forEach(clearTimeout); timers = []; cells.forEach(c => c.classList.remove('lit'));
    if (i !== row[at]) { over = true; cells[i].classList.add('no'); play('no'); light(row[at], 1100); const right = row[at]; later(() => play('lamp', right), 350); say(`It was ${LAMPS[row[at]].toLowerCase()}.`); return later(() => done({ row: row.length - 1 }), 1200); }
    flash(i, 260); if (++at < row.length) return;
    at = -1; say(`${row.length} in a row.`); row.push(draw()); later(show, 800);
  };
  const { grid, cells } = board(stage, 'lights', 2, 2, press);
  cells.forEach((b, i) => { b.setAttribute('aria-label', LAMPS[i]); b.append(lamp()); });
  const key = e => { if (+e.key >= 1 && +e.key <= 4) press(e.key - 1); }; stage.addEventListener('keydown', key); show();
  return () => { timers.forEach(clearTimeout); stage.removeEventListener('keydown', key); };
}

/* ---------- sliding tiles: put 1 to 8 in order ---------- */
export function slide(stage, { say, play, done }) {
  const spots = [...range(8), 8], time = clock(); let moves = 0, over = false; // spots[place] = tile, 8 is the gap
  let gap = 8, last = -1; const swap = p => { spots[gap] = spots[p]; spots[p] = 8; last = gap; gap = p; };
  do for (let i = 0; i < 80; i++) swap(any(beside(gap, 3).filter(p => p !== last))); while (spots.filter((t, i) => t === i).length > 3);
  const grid = el('div', 'grid slide'), tiles = range(8).map(t => { const b = el('button', '', { type: 'button', textContent: t + 1 }); b.dataset.t = t; return b; });
  const draw = () => tiles.forEach((b, t) => { const p = spots.indexOf(t); b.style.translate = `${p % 3 * 100}% ${Math.floor(p / 3) * 100}%`; b.classList.toggle('ok', p === t); b.setAttribute('aria-label', `${t + 1}, row ${Math.floor(p / 3) + 1}, column ${p % 3 + 1}`); });
  const move = p => {
    if (over || !beside(gap, 3).includes(p)) return; time.start(); swap(p); moves++; draw(); play('tile');
    if (spots.every((t, i) => t === i)) { over = true; done({ sec: time.sec(), moves }); } else say(`${moves} ${moves === 1 ? 'move' : 'moves'}.`);
  };
  const key = e => { const a = ARROWS[e.key]; if (!a) return; e.preventDefault(); const x = gap % 3 - a[0], y = Math.floor(gap / 3) - a[1]; if (x >= 0 && y >= 0 && x < 3 && y < 3) move(y * 3 + x); };
  grid.append(...tiles); stage.replaceChildren(grid); draw(); grid.addEventListener('click', e => { const b = e.target.closest('button'); if (b) move(spots.indexOf(+b.dataset.t)); }); stage.addEventListener('keydown', key); stage.focus();
  say('Slide the tiles until 1 to 8 are in order. Click a tile beside the gap, or use the arrow keys.');
  return () => stage.removeEventListener('keydown', key);
}

/* ---------- lanterns out: each tap also switches the ones beside it ---------- */
export function out(stage, { say, play, done }) {
  const on = Array(16).fill(false), flip = i => [i, ...beside(i, 4)].forEach(k => { on[k] = !on[k]; }), time = clock(); let moves = 0, over = false;
  do { on.fill(false); shuffle(range(16)).slice(0, 5).forEach(flip); } while (on.filter(Boolean).length < 5); // made by taps, so taps can undo it
  const { cells } = board(stage, 'douse', 4, 4, i => {
    if (over) return; time.start(); flip(i); moves++; draw(); const left = on.filter(Boolean).length; play('step', Math.round((16 - left) / 2)); // higher, the fewer still glow
    if (!left) { over = true; done({ moves, sec: time.sec() }); } else say(`${left} still ${left === 1 ? 'glows' : 'glow'}, ${moves} ${moves === 1 ? 'tap' : 'taps'}.`);
  });
  const draw = () => cells.forEach((b, i) => { b.classList.toggle('lit', on[i]); b.setAttribute('aria-label', `Lantern ${i + 1}, ${on[i] ? 'lit' : 'out'}`); });
  cells.forEach(b => b.append(lamp())); draw(); say('Put out every lantern. A tap also switches the ones above, below and beside it.');
  return () => {};
}

/* ---------- 2048: push equal numbers together ---------- */
export function merge(stage, { say, play, done, keep }) {
  const grid = el('div', 'grid merge'), at = Array(16).fill(null); let score = 0, over = false, seen = false, from = null; // at[place] = { n, b }
  const put = (t, p) => { t.b.style.translate = `${p % 4 * 100}% ${Math.floor(p / 4) * 100}%`; }, name = t => { t.b.firstChild.textContent = t.n; t.b.style.setProperty('--n', Math.min(11, Math.log2(t.n))); t.b.classList.toggle('long', t.n > 999); };
  const add = () => { const p = any(range(16).filter(i => !at[i])), t = { n: Math.random() < .9 ? 2 : 4, b: el('div', 'new') }; t.b.append(el('b')); at[p] = t; put(t, p); name(t); grid.append(t.b); };
  const lineOf = (k, [x, y]) => range(4).map(i => { const s = x > 0 || y > 0 ? 3 - i : i; return x ? k * 4 + s : s * 4 + k; }); // the places of one row or column, first the side it is pushed to
  const push = dir => {
    if (over) return; let moved = false, won = 0, best = 0;
    for (const k of range(4)) {
      const places = lineOf(k, dir), had = places.map(p => at[p]).filter(Boolean), now = [];
      for (const t of had) { const l = now.at(-1); if (l && l.n === t.n && !l.eaten) { l.eaten = t; } else now.push(t); }
      places.forEach((p, i) => {
        const t = now[i] || null; if (at[p] !== t) moved = true; at[p] = t; if (!t) return; put(t, p); const e = t.eaten; if (!e) return;
        delete t.eaten; put(e, p); e.b.classList.add('gone'); setTimeout(() => e.b.remove(), 140); t.n *= 2; won += t.n; best = Math.max(best, t.n); name(t); t.b.classList.remove('new', 'pop'); void t.b.offsetWidth; t.b.classList.add('pop'); moved = true;
      });
    }
    if (!moved) return; score += won; add(); play('tile'); if (best) play('step', Math.min(11, Math.log2(best) - 2)); const top = Math.max(...at.map(t => t ? t.n : 0));
    const stuck = at.every((t, i) => t && beside(i, 4).every(j => at[j] && at[j].n !== t.n));
    if (stuck) { over = true; return done({ score }); }
    say(top >= 2048 && !seen ? '2048! You can keep going.' : `${score} points.`); if (top >= 2048 && !seen) { seen = true; play('best'); }
  };
  const key = e => { const a = ARROWS[e.key]; if (a) { e.preventDefault(); push(a); } };
  const down = e => { from = [e.clientX, e.clientY]; stage.setPointerCapture(e.pointerId); };
  const up = e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; from = null; if (Math.max(Math.abs(x), Math.abs(y)) > 24) push(Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]); };
  grid.append(...range(16).map(() => el('i'))); stage.replaceChildren(grid); add(); add(); stage.focus();
  stage.addEventListener('keydown', key); stage.addEventListener('pointerdown', down); stage.addEventListener('pointerup', up);
  say('Use the arrow keys, or swipe. Equal numbers join. Can you reach 2048?');
  return () => { stage.removeEventListener('keydown', key); stage.removeEventListener('pointerdown', down); stage.removeEventListener('pointerup', up); if (score) keep({ score }); };
}

/* ---------- mini sudoku: 1 to 6 in every row, column and box ---------- */
const PEERS = range(36).map(i => range(36).filter(j => j !== i && (i % 6 === j % 6 || Math.floor(i / 6) === Math.floor(j / 6) || (Math.floor(i / 12) === Math.floor(j / 12) && Math.floor(i % 6 / 3) === Math.floor(j % 6 / 3)))));
const free = (g, i) => range(6).map(n => n + 1).filter(n => !PEERS[i].some(j => g[j] === n));
export function solutions(g, most = 2) { // how many ways there are to fill it, counted up to `most`
  let i = -1, few = null; for (const k of range(36)) if (!g[k]) { const f = free(g, k); if (!few || f.length < few.length) { few = f; i = k; } }
  if (i < 0) return 1; let n = 0; for (const v of few) { g[i] = v; n += solutions(g, most - n); if (n >= most) break; } g[i] = 0; return n;
}
export function makeSudoku() {
  const rows = shuffle(range(3)).flatMap(b => shuffle([0, 1]).map(r => b * 2 + r)), cols = shuffle(range(2)).flatMap(b => shuffle(range(3)).map(c => b * 3 + c)), names = shuffle(range(6).map(n => n + 1));
  const full = rows.flatMap(r => cols.map(c => names[(3 * (r % 2) + Math.floor(r / 2) + c) % 6])), g = [...full]; let left = 36;
  for (const i of shuffle(range(36))) { if (left <= 18) break; const v = g[i]; g[i] = 0; if (solutions([...g]) === 1) left--; else g[i] = v; }
  return { full, start: g };
}
export function sudoku(stage, { say, play, done }) {
  const { start } = makeSudoku(), g = [...start], time = clock(); let me = start.indexOf(0), over = false;
  const write = n => { if (over || start[me]) return; if (n || g[me]) play(n ? 'pencil' : 'card'); time.start(); g[me] = n; draw(); if (wrong(n, me)) play('no'); if (g.every(Boolean) && !g.some(wrong)) { over = true; done({ sec: time.sec() }); } };
  const { grid, cells } = board(stage, 'sudoku', 6, 6, i => { me = i; draw(); }), wrong = (n, i) => n && PEERS[i].some(j => g[j] === n);
  const draw = () => cells.forEach((b, i) => { b.textContent = g[i] || ''; b.className = [start[i] ? 'set' : '', wrong(g[i], i) ? 'no' : '', i === me ? 'me' : PEERS[me].includes(i) ? 'line' : ''].join(' '); b.setAttribute('aria-label', `Row ${Math.floor(i / 6) + 1}, column ${i % 6 + 1}, ${g[i] || 'empty'}`); });
  const pad = el('div', 'keys'); pad.append(...range(7).map(i => el('button', '', { type: 'button', textContent: i < 6 ? i + 1 : '×', ariaLabel: i < 6 ? `Write ${i + 1}` : 'Clear this square' })));
  pad.addEventListener('click', e => { const b = e.target.closest('button'); if (b) write([...pad.children].indexOf(b) < 6 ? +b.textContent : 0); });
  grid.addEventListener('focusin', e => { me = +e.target.dataset.i; draw(); });
  const key = e => { if (e.key >= '1' && e.key <= '6') write(+e.key); else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') write(0); };
  stage.append(pad); stage.addEventListener('keydown', key); draw(); cells[me].focus(); say('Fill in 1 to 6. Each number comes once in every row, every column and every box.');
  return () => stage.removeEventListener('keydown', key);
}
