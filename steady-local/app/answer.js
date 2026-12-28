// The coach's answer while it is still being written: its words and tasks on the screen, and its voice.

/* Tasks stand in the text as "ADD TASK: ...", mostly on lines of their own, but a small AI model also puts them into a list or
   into the middle of a sentence. live: more is to come, so half a marker at the end stays hidden until it is clear what it is */
const MARK = /["'“‘]?(?:^|(?<=\n)|[ \t]+|(?<=[^\w\s]))(?:[-*•][ \t]*|\d{1,2}[.)][ \t]*)?["'“‘]?ADD[ _]TASKS?[ \t]*:[ \t]*/;
export function split(text, live) {
  let t = String(text).replace(/\*\*|__/g, '').replace(/^#{1,4} +/gm, '');
  if (live) t = t.replace(/\*$/, '').replace(/(^|\s)(?:[-*•][ \t]*|\d{1,2}[.)]?[ \t]*)?["'“‘]?(?:A|AD|ADD|ADD[ _]T?|ADD[ _]TA|ADD[ _]TAS|ADD[ _]TASKS?)?[ \t]*$/, '$1');
  const [first, ...rest] = t.split(MARK), tasks = []; let say = first;
  for (const r of rest) {
    const i = r.indexOf('\n'), task = (i < 0 ? r : r.slice(0, i)).replace(/^["'“‘\s]+|["'”’\s.;,]+$/g, '').slice(0, 140);
    if (task && !tasks.some(x => x.toLowerCase() === task.toLowerCase())) tasks.push(task); if (i >= 0) say += r.slice(i);
  }
  return { say: say.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(), tasks: tasks.slice(0, 8) };
}

/* Writes into a bubble. New words come up softly, and nothing that already stands there moves */
export function pen(box) {
  const words = document.createElement('span'), list = document.createElement('ul'); let on = null; list.className = 'todo'; box.replaceChildren(words);
  return (text, live) => {
    const { say, tasks } = split(text, live);
    if (live && !say && !tasks.length) { if (on === null) words.textContent = 'Thinking…'; return; }
    if (live && on !== null && say.startsWith(on)) { if (say.length > on.length) { const s = document.createElement('span'); s.className = 'fresh'; s.textContent = say.slice(on.length); words.append(s); } }
    else if (say !== on) { words.textContent = say; words.className = live ? 'fresh' : ''; }
    on = say; if (!tasks.length) return;
    if (!list.isConnected) { list.append(document.createElement('li')); box.append(list); } list.firstChild.textContent = live ? 'Adding to today' : 'Added to today';
    tasks.forEach((t, i) => { const li = list.children[i + 1] || list.appendChild(document.createElement('li')); if (li.textContent !== t) li.textContent = t; }); while (list.children.length > tasks.length + 1) list.lastChild.remove();
  };
}

/* Reads one answer aloud. feed(text) while it grows, feed(text, true) when it is complete. A sentence is spoken as soon as it
   is finished, and the next one is made ready meanwhile (speech.mjs, on this PC). The first piece may be only half a sentence, so that you hear something soon */
const SHORT = /\b(?:e\.g|i\.e|etc|vs|approx|Dr|Mr|Mrs|Ms|St|No|[ap]\.m)\.$|(?:^|\s)\d{1,2}\.$/i;
let out = null;
export function reader(voice, speaking = () => {}) {
  out ||= new AudioContext({ sampleRate: 24000 }); out.resume();
  const stop = new AbortController(), level = out.createGain(), playing = new Set(); level.connect(out.destination);
  let text = '', intro = '', whole = false, at = 0, n = 0, next = 0, busy = false, begun = false;
  function piece() {
    // the more is ready to be heard, the longer the next piece may take
    const rest = text.slice(at), most = Math.max(64, Math.min(230, (next - out.currentTime) * 25)), sentence = /[.!?…]+["'”’)]*(?=\s)|\n+/g; let m, end = 0;
    while (!end && (m = sentence.exec(rest))) { const p = rest.slice(0, m.index + m[0].length); if (p.trim().length > 11 && !SHORT.test(p.trim())) end = p.length; }
    if (!end && whole) end = rest.length;
    if ((end || rest.length) > (n ? most : 30)) { // too long to wait for: up to a comma, or else up to a word at which one can take a breath
      const p = rest.slice(0, most), comma = Math.max(...[', ', '; ', ': ', ' – '].map(x => p.lastIndexOf(x))), breath = Math.max(...[' and ', ' but ', ' so ', ' because ', ' which ', ' when ', ' while ', ' if ', ' then ', ' or '].map(x => p.lastIndexOf(x)));
      if (comma > 18) end = comma + 2; else if (breath > 14) end = breath + 1; else if (!end && rest.length > 300) end = p.lastIndexOf(' ') + 1;
    }
    const p = rest.slice(0, end); at += end; return p;
  }
  async function go() {
    if (busy) return; busy = true;
    try {
      while (!stop.signal.aborted && next - out.currentTime < 12) { // never far ahead of what you hear
        const p = piece(); if (!p) break; if (!/[\p{L}\d]/u.test(p)) continue; n++;
        const r = await fetch('/api/say', { method: 'POST', body: JSON.stringify({ text: p.trim(), voice }), signal: stop.signal }); if (!r.ok) throw new Error((await r.json()).error);
        const pcm = new Int16Array(await r.arrayBuffer()); if (!pcm.length || stop.signal.aborted) continue;
        const b = out.createBuffer(1, pcm.length, 24000), d = b.getChannelData(0), s = out.createBufferSource(); for (let i = 0; i < pcm.length; i++) d[i] = pcm[i] / 32768;
        s.buffer = b; s.connect(level); const t = Math.max(out.currentTime + .03, next); s.start(t); next = t + b.duration + (/\n$/.test(p) ? .42 : /[,;:–-]\s*$/.test(p) ? .1 : .24);
        playing.add(s); s.onended = () => { playing.delete(s); go(); }; if (!begun) { begun = true; speaking(true); }
      }
    } catch (e) { if (e.name !== 'AbortError') { console.error(e); whole = true; at = text.length; } }
    busy = false; if (begun && whole && at >= text.length && !playing.size) { begun = false; speaking(false); }
  }
  return {
    feed(t, all) { // first what comes before the tasks, then each task as soon as it is complete, then the rest
      const { say, tasks } = split(t, !all); if (!tasks.length) intro = say; whole = !!all;
      text = tasks.length ? intro + '\nAdded to today: ' + (all ? tasks : tasks.slice(0, -1)).map(x => x + '.\n').join('') + (all ? say.slice(intro.length) : '') : say; go();
    },
    stop() { stop.abort(); level.gain.setTargetAtTime(0, out.currentTime, .03); setTimeout(() => level.disconnect(), 200); for (const s of playing) { s.onended = null; s.stop(out.currentTime + .15); } if (begun) { begun = false; speaking(false); } },
  };
}
