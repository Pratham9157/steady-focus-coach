// Steady local server. Serves the app and stores your data in ./data, on this PC only.
// It listens on 127.0.0.1, so nothing else on your network can reach it.
import http from 'node:http';
import { readFile, writeFile, rename, mkdir, readdir, rm, stat } from 'node:fs/promises';
import { createReadStream, existsSync } from 'node:fs';
import { join, normalize, extname, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PORT = +process.env.STEADY_PORT || 5178;
const HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
const OLLAMA = process.env.OLLAMA_HOST_URL || 'http://127.0.0.1:11434';
const DATA = process.env.STEADY_DATA || join(ROOT, 'data'), STATE = join(DATA, 'steady.json'), BACKUPS = join(DATA, 'backups');

// URL prefix -> folder on disk
const MOUNTS = [
  ['/vendor/mediapipe/', join(ROOT, 'node_modules/@mediapipe/tasks-vision/')],
  ['/vendor/transformers/', join(ROOT, 'node_modules/@huggingface/transformers/dist/')],
  ['/vendor/ort/', join(ROOT, 'node_modules/onnxruntime-web/dist/')],
  ['/models/', join(ROOT, 'models/')],
  ['/', join(ROOT, 'app/')],
];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.onnx': 'application/octet-stream', '.task': 'application/octet-stream', '.tflite': 'application/octet-stream', '.data': 'application/octet-stream' };

// The page may only talk to this server: no outside scripts, fonts, images or network calls.
const SECURITY = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; connect-src 'self' blob: data:; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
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

async function status() {
  const has = p => existsSync(join(ROOT, 'models', p));
  const out = {
    vision: has('mediapipe/face_landmarker.task') && has('mediapipe/efficientdet_lite0.tflite'),
    voice: has('Xenova/whisper-base.en/onnx/encoder_model_quantized.onnx') && has('Xenova/whisper-base.en/onnx/decoder_model_merged_quantized.onnx'),
    ollama: false, models: [], dataFile: STATE,
  };
  try {
    const r = await fetch(OLLAMA + '/api/tags', { signal: AbortSignal.timeout(1500) });
    if (r.ok) { out.ollama = true; out.models = ((await r.json()).models || []).map(m => m.name); }
  } catch {}
  return out;
}

async function proxyOllama(req, res, path) {
  if (!['/api/chat', '/api/generate', '/api/tags'].includes(path)) return send(res, 404, { error: 'not allowed' });
  try {
    const body = req.method === 'POST' ? await readBody(req, 2e6) : undefined;
    const r = await fetch(OLLAMA + path, { method: req.method, body, headers: { 'Content-Type': 'application/json' } });
    res.writeHead(r.status, { ...SECURITY, 'Content-Type': r.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' });
    if (!r.body) return res.end();
    for await (const chunk of r.body) res.write(chunk);
    res.end();
  } catch {
    send(res, 502, { error: 'Ollama is not running. Start it from the Start menu, then try again.' });
  }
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
      if (req.method === 'PUT') { const t = await readBody(req); JSON.parse(t); await saveState(t); return send(res, 200, { ok: true }); }
      if (req.method === 'DELETE') { await rm(DATA, { recursive: true, force: true }); return send(res, 200, { ok: true }); }
    }
    if (p === '/api/status') return send(res, 200, await status());
    if (p === '/api/backups') { await mkdir(BACKUPS, { recursive: true }); return send(res, 200, (await readdir(BACKUPS)).sort().reverse()); }
    if (p.startsWith('/ollama/')) return proxyOllama(req, res, p.slice(7));
    if (req.method === 'GET' || req.method === 'HEAD') return serveFile(req, res, p);
    send(res, 405, 'method not allowed', 'text/plain');
  } catch (e) { send(res, 500, { error: String(e.message || e) }); }
});

function openApp() {
  const url = `http://127.0.0.1:${PORT}/`;
  if (process.env.STEADY_NO_OPEN) return;
  const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
  const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync);
  const exe = edge || chrome;
  if (exe) spawn(exe, [`--app=${url}`, '--window-size=1280,860'], { detached: true, stdio: 'ignore' }).unref();
  else spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
}

server.on('error', e => {
  if (e.code === 'EADDRINUSE') { console.log('Steady is already running. Opening it.'); openApp(); setTimeout(() => process.exit(0), 500); }
  else { console.error(e); process.exit(1); }
});
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Steady is running at http://127.0.0.1:${PORT}/  (only reachable from this PC)`);
  console.log(`Your data: ${STATE}`);
  console.log('Keep this window open while you use Steady. Close it to stop.');
  openApp();
});
