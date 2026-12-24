// Speech-to-text on this PC with Whisper (base, English). Audio never leaves this worker.
import { pipeline, env } from '/vendor/transformers/transformers.min.js';

env.allowRemoteModels = false;          // never download anything
env.allowLocalModels = true;
env.localModelPath = '/models/';
env.useBrowserCache = false;
env.backends.onnx.wasm.wasmPaths = '/vendor/ort/';

let asr = null;
const load = () => asr || (asr = pipeline('automatic-speech-recognition', 'Xenova/whisper-base.en', { dtype: 'q8', device: 'wasm' }));

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') { await load(); self.postMessage({ type: 'ready' }); return; }
    if (data.type === 'transcribe') {
      const run = await load();
      const out = await run(data.audio, { chunk_length_s: 30, stride_length_s: 5 });
      self.postMessage({ type: 'text', id: data.id, text: (out.text || '').trim() });
    }
  } catch (e) {
    self.postMessage({ type: 'error', id: data.id, error: String(e && e.message || e) });
  }
};
