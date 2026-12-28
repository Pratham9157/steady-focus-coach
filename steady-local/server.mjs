// Steady local server. Serves the app and stores your data in ./data, on this PC only.
// It listens on 127.0.0.1, so nothing else on your network can reach it. main.mjs runs it inside Steady's window.
import http from 'node:http';
import { readFile, writeFile, rename, mkdir, readdir, rm, stat } from 'node:fs/promises';
import { createReadStream, existsSync } from 'node:fs';
import { join, normalize, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fork, spawn } from 'node:child_process';
import { tube } from './tube.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
let port = +process.env.STEADY_PORT || 5178, HOSTS = new Set();
const OLLAMA = process.env.OLLAMA_HOST_URL || 'http://127.0.0.1:11434';
const DATA = process.env.STEADY_DATA || join(ROOT, 'data'), STATE = join(DATA, 'steady.json'), BACKUPS = join(DATA, 'backups');
const yt = tube(DATA, () => `http://127.0.0.1:${port}/`);

// URL prefix -> folder on disk
const MOUNTS = [
  ['/vendor/mediapipe/', join(ROOT, 'node_modules/@mediapipe/tasks-vision/')],
  ['/vendor/transformers/', join(ROOT, 'node_modules/@huggingface/transformers/dist/')],
  ['/vendor/ort/', join(ROOT, 'node_modules/onnxruntime-web/dist/')],
  ['/models/', join(ROOT, 'models/')],
  ['/', join(ROOT, 'app/')],
];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg', '.woff2': 'font/woff2',
  '.onnx': 'application/octet-stream', '.task': 'application/octet-stream', '.tflite': 'application/octet-stream', '.data': 'application/octet-stream' };

// The page may only talk to this server: no outside scripts, fonts, images or network calls. The one exception is the frame in which a video plays
const SECURITY = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; connect-src 'self' blob: data:; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, { ...SECURITY, 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
const readBody = (req, limit = 20e6) => new Promise((ok, no) => {
  let n = 0; const chunks = [];
  req.on('data', c => { n += c.length; if (n > limit) { no(new Error('too large')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => ok(Buffer.concat(chunks).toString('utf8'))); req.on('error', no);
});
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

let saving = Promise.resolve();
export const settled = () => saving.catch(() => {}); // done when the last change is on the disk
async function saveState(text) {
  await mkdir(BACKUPS, { recursive: true });
  const tmp = STATE + '.tmp';
  await writeFile(tmp, text);
  await rename(tmp, STATE);
  // one backup per day, keep the last 14
  const b = join(BACKUPS, `steady-${today()}.json`);
  await writeFile(b, text);
  const all = (await readdir(BACKUPS)).filter(f => f.startsWith('steady-')).sort();
  for (const f of all.slice(0, Math.max(0, all.length - 14))) await rm(join(BACKUPS, f), { force: true });
}

const KOKORO = 'models/onnx-community/Kokoro-82M-v1.0-ONNX/', there = p => existsSync(join(ROOT, p));
const VOICE = [KOKORO + 'onnx/model.onnx', KOKORO + 'tokenizer.json', KOKORO + 'voices/af_heart.bin', 'node_modules/phonemizer/dist/phonemizer.js', 'node_modules/onnxruntime-node/package.json'];
async function status() {
  const has = p => there('models/' + p);
  const out = {
    vision: has('mediapipe/face_landmarker.task') && has('mediapipe/efficientdet_lite0.tflite'),
    voice: has('Xenova/whisper-base.en/onnx/encoder_model_quantized.onnx') && has('Xenova/whisper-base.en/onnx/decoder_model_merged_quantized.onnx'),
    read: VOICE.every(there), tube: yt.has(),
    ollama: false, installed: existsSync(join(process.env.LOCALAPPDATA || '', 'Programs/Ollama/ollama.exe')), models: [],
  };
  try {
    const r = await fetch(OLLAMA + '/api/tags', { signal: AbortSignal.timeout(3000) });
    if (r.ok) { out.ollama = true; out.models = ((await r.json()).models || []).map(m => m.name); }
  } catch {}
  return out;
}

/* Reading aloud: speech.mjs is a program of its own, which runs only while somebody listens (it needs about 600 MB of memory).
   One sentence goes to it at a time, so that sentences nobody waits for any more are never made */
let talker = null, restT = 0, line = Promise.resolve();
function voice() {
  clearTimeout(restT); restT = setTimeout(() => talker?.disconnect(), 5 * 60e3); restT.unref(); if (talker) return talker;
  const t = talker = fork(join(ROOT, 'speech.mjs'), { serialization: 'advanced', env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, stdio: 'ignore' }); t.setMaxListeners(0);
  t.once('exit', () => { if (talker === t) talker = null; }); t.on('error', () => {}); return t;
}
const speak = (text, id) => new Promise((ok, no) => {
  const t = voice(), end = (then, x) => { t.off('message', heard); t.off('exit', gone); then(x); }, gone = () => end(no, new Error('The voice stopped.'));
  const heard = m => { if ('ready' in m) return; m.pcm ? end(ok, Buffer.from(m.pcm)) : end(no, new Error(m.error)); }; t.on('message', heard); t.once('exit', gone); t.send({ text, id }, e => { if (e) gone(); });
});
async function say(req, res) {
  const { text, voice: id } = JSON.parse(await readBody(req, 1e4)); if (!text) { if (VOICE.every(there)) voice(); return send(res, 200, { ok: true }); }
  if (!/^[a-z]{2}_[a-z]+$/.test(id) || !there(KOKORO + `voices/${id}.bin`)) return send(res, 404, { error: 'This voice is not installed.' });
  await (line = line.catch(() => {}).then(async () => { if (!res.destroyed) send(res, 200, await speak(String(text), id), 'application/octet-stream'); }));
}

async function askOllama(req, res) {
  try {
    const r = await fetch(OLLAMA + '/api/chat', { method: 'POST', body: await readBody(req, 2e6), headers: { 'Content-Type': 'application/json' } });
    res.writeHead(r.status, { ...SECURITY, 'Content-Type': r.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' });
    if (!r.body) return res.end();
    for await (const chunk of r.body) res.write(chunk);
    res.end();
  } catch {
    send(res, 502, { error: 'Ollama is not running. Start it from the Start menu, then try again.' });
  }
}

// The picture of a video (watch.js), fetched when you open the videos. The page itself can't reach YouTube
async function thumb(res, id) {
  try {
    const r = await fetch(`https://i.ytimg.com/vi/${id}/mqdefault.jpg`, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw 0;
    const pic = Buffer.from(await r.arrayBuffer()); res.writeHead(200, { ...SECURITY, 'Content-Type': 'image/jpeg', 'Content-Length': pic.length, 'Cache-Control': 'private, max-age=2592000' }); res.end(pic);
  } catch { send(res, 404, 'not found', 'text/plain'); }
}

async function serveFile(req, res, urlPath) {
  for (const [prefix, dir] of MOUNTS) {
    if (!urlPath.startsWith(prefix)) continue;
    let rel = decodeURIComponent(urlPath.slice(prefix.length)) || 'index.html';
    const file = normalize(join(dir, rel));
    if (!file.startsWith(normalize(dir)) || rel.includes('\0')) return send(res, 403, 'forbidden', 'text/plain');
    try {
      const s = await stat(file);
      if (!s.isFile()) throw 0;
      res.writeHead(200, { ...SECURITY, 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': s.size,
        'Cache-Control': prefix === '/' ? 'no-cache' : 'max-age=86400' });
      if (req.method === 'HEAD') return res.end();
      return createReadStream(file).pipe(res);
    } catch { return send(res, 404, 'not found', 'text/plain'); }
  }
}

const server = http.createServer(async (req, res) => {
  // Refuse requests not addressed to this PC (blocks DNS-rebinding tricks from websites)
  if (!HOSTS.has(req.headers.host || '')) return send(res, 403, 'forbidden', 'text/plain');
  const origin = req.headers.origin;
  if (req.method !== 'GET' && req.method !== 'HEAD' && origin && !HOSTS.has(origin.replace(/^https?:\/\//, ''))) return send(res, 403, 'forbidden', 'text/plain');
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname;
  try {
    if (p === '/api/state') {
      if (req.method === 'GET') return send(res, 200, existsSync(STATE) ? await readFile(STATE, 'utf8') : '{}');
      if (req.method === 'PUT') { const t = await readBody(req); JSON.parse(t); await (saving = saveState(t)); return send(res, 200, { ok: true }); }
      if (req.method === 'DELETE') { yt.forget(); await rm(DATA, { recursive: true, force: true }); return send(res, 200, { ok: true }); }
    }
    if (p === '/api/status') return send(res, 200, await status());
    if (p === '/api/say' && req.method === 'POST') return await say(req, res);
    if (p === '/api/new' && req.method === 'GET') return send(res, 200, await yt.news());
    if (p === '/api/search' && req.method === 'POST') return send(res, 200, await yt.search(String(JSON.parse(await readBody(req, 1e4)).q).slice(0, 200)));
    if (p === '/api/key' && req.method === 'PUT') return send(res, 200, await yt.setKey(String(JSON.parse(await readBody(req, 1e4)).key).trim()));
    if (p === '/ollama/api/chat' && req.method === 'POST') return askOllama(req, res);
    const pic = /^\/thumb\/([\w-]{11})$/.exec(p); if (pic && req.method === 'GET') return thumb(res, pic[1]);
    if (req.method === 'GET' || req.method === 'HEAD') return serveFile(req, res, p);
    send(res, 405, 'method not allowed', 'text/plain');
  } catch (e) { if (!res.headersSent) send(res, 500, { error: String(e.message || e) }); }
});

// Starts the server and gives back its address. If another program uses the port, the next free one is taken
export function start() {
  return new Promise((ok, no) => {
    const first = port, base = () => `http://127.0.0.1:${port}`;
    server.on('error', async e => {
      if (e.code !== 'EADDRINUSE') return no(e);
      const s = await fetch(base() + '/api/status', { signal: AbortSignal.timeout(4000) }).then(r => r.json()).catch(() => null);
      if (s && 'vision' in s) return ok(base()); // that is Steady itself
      if (port - first > 9) return no(new Error(`The ports ${first} to ${port} are all in use.`));
      listen(port + 1);
    });
    const listen = n => { port = n; HOSTS = new Set([`127.0.0.1:${n}`, `localhost:${n}`]); server.listen(n, '127.0.0.1', () => ok(base())); };
    listen(port);
  });
}

// `node server.mjs` opens the window as well (older shortcuts do this). With STEADY_NO_OPEN it is only the server
if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  if (process.env.STEADY_NO_OPEN) start().then(url => console.log(`Steady is running at ${url}/  (only reachable from this PC)`), e => { console.error(e); process.exit(1); });
  else {
    const exe = join(ROOT, 'runtime', 'Steady.exe'), opt = { cwd: ROOT, detached: true, stdio: 'ignore' };
    if (existsSync(exe)) spawn(exe, [], opt).unref(); else spawn('start "Steady" start.bat', { ...opt, shell: true }).unref(); // the first start, in a window that shows how far it is
  }
}
