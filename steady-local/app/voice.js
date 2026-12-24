// Record from the mic, then transcribe on this PC. The recording lives only in memory.
let worker = null, seq = 0;
const waiting = new Map();

function getWorker() {
  if (worker) return worker;
  worker = new Worker('/whisper-worker.js', { type: 'module' });
  worker.onmessage = ({ data }) => {
    const w = waiting.get(data.id ?? 'load');
    if (!w) return;
    waiting.delete(data.id ?? 'load');
    data.type === 'error' ? w.no(new Error(data.error)) : w.ok(data.text ?? true);
  };
  return worker;
}
export function warmUp() {
  return new Promise((ok, no) => { waiting.set('load', { ok, no }); getWorker().postMessage({ type: 'load' }); });
}

async function toMono16k(blob) {
  const ctx = new AudioContext({ sampleRate: 16000 });
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const ch = buf.numberOfChannels, n = buf.length, out = new Float32Array(n);
    for (let c = 0; c < ch; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) out[i] += d[i] / ch; }
    return out;
  } finally { ctx.close(); }
}

export async function startRecording(maxMs = 60000) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const rec = new MediaRecorder(stream);
  const parts = [];
  rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const done = new Promise(ok => { rec.onstop = ok; });
  rec.start();
  const timer = setTimeout(() => rec.state === 'recording' && rec.stop(), maxMs);
  return {
    async stop() {
      clearTimeout(timer);
      if (rec.state === 'recording') rec.stop();
      await done;
      stream.getTracks().forEach(t => t.stop());
      const audio = await toMono16k(new Blob(parts, { type: rec.mimeType }));
      parts.length = 0;
      const id = ++seq;
      return new Promise((ok, no) => { waiting.set(id, { ok, no }); getWorker().postMessage({ type: 'transcribe', id, audio }, [audio.buffer]); });
    },
    cancel() { clearTimeout(timer); try { rec.stop(); } catch {} stream.getTracks().forEach(t => t.stop()); },
  };
}
