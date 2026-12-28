// Turns one sentence at a time into speech, on this PC, with the Kokoro voice model. server.mjs starts this file as a program
// of its own, so that the memory it needs (about 600 MB) is given back when nobody listens any more.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { constants, cpus, setPriority } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { phonemize } from './node_modules/phonemizer/dist/phonemizer.js';

const ROOT = dirname(fileURLToPath(import.meta.url)), DIR = join(ROOT, 'models/onnx-community/Kokoro-82M-v1.0-ONNX'), RATE = 24000;
const ort = createRequire(import.meta.url)('onnxruntime-node');
const vocab = JSON.parse(readFileSync(join(DIR, 'tokenizer.json'), 'utf8')).model.vocab;
setPriority(constants.priority.PRIORITY_ABOVE_NORMAL); // the AI writes faster than anybody speaks, so it can wait a little for the voice
const engine = ort.InferenceSession.create(join(DIR, 'onnx/model.onnx'), { intraOpNumThreads: Math.max(2, Math.min(6, cpus().length >> 1)), graphOptimizationLevel: 'all' });

/* ---------- from text to what is said ---------- */
const small = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
const clock = (_, h, m, ap) => { const n = +h % 12 || 12; return (m === '00' ? small[n] + (ap ? '' : " o'clock") : `${small[n]} ${m[0] === '0' ? 'oh ' + small[+m[1]] : +m}`) + (ap ? (/p/i.test(ap) ? ' P M' : ' A M') : ''); };
const words = t => t
  .replace(/[‘’]/g, "'").replace(/["“”«»*_`#]/g, '').replace(/\p{Extended_Pictographic}|\uFE0F/gu, '')
  .replace(/\b([01]?\d|2[0-4]):([0-5]\d)(?:\s*([ap])\.?m\b\.?)?/gi, clock).replace(/\b(\d{1,2})\s*([ap])\.?m\b\.?/gi, (_, h, ap) => clock('', h, '00', ap))
  .replace(/(\d)[\s-]*min(?:ute)?s?\.?(?=\s(?:break|session|walk|nap|rest|review|block|sprint|timer|rule)\b)/g, '$1 minute').replace(/(\d)\s*[-–]\s*(?=\d)/g, '$1 to ').replace(/(\d),(?=\d{3})/g, '$1').replace(/(\d)\s*(?:min|m)\b\.?/g, '$1 minutes').replace(/(\d)\s*(?:h|hrs?)\b\.?/g, '$1 hours').replace(/\b1 (minute|hour)s\b/g, '1 $1')
  .replace(/\be\.g\.,?/gi, 'for example,').replace(/\bi\.e\.,?/gi, 'that is,').replace(/\bvs\.?(?=\s)/gi, 'versus').replace(/&/g, ' and ').replace(/(\w)\/(?=\w)/g, '$1 or ')
  .replace(/\s*[()[\]]\s*/g, ', ').replace(/\s+[-–—]+\s+|—/g, ', ').replace(/,\s*(?=[,.;:!?])/g, '').replace(/\s+/g, ' ').trim();
// the voice learned its sounds in a spelling of its own, a little different from the one the phonemizer writes
const common = [[/ʔn̩/g, 'tn'], [/a[ɪ]/g, 'I'], [/aʊ/g, 'W'], [/dʒ/g, 'ʤ'], [/eɪ/g, 'A'], [/tʃ/g, 'ʧ'], [/ɔɪ/g, 'Y'], [/ʲ/g, ''], [/ɚ/g, 'əɹ'], [/r/g, 'ɹ'], [/[xç]/g, 'k'], [/ɐ/g, 'ə'], [/ɬ/g, 'l'], [/\u0303/g, ''], [/(\S)\u0329/g, 'ᵊ$1'], [/ʔ/g, 't']];
const british = [[/eə/g, 'ɛː'], [/iə/g, 'ɪə'], [/əʊ/g, 'Q']], american = [[/oʊ/g, 'O'], [/ɜːɹ/g, 'ɜɹ'], [/ɜː/g, 'ɜɹ'], [/ɪə/g, 'iə'], [/ː/g, ''], [/ɾ/g, 'T']], last = [[/e/g, 'A'], [/o/g, 'ɔ']];
async function sounds(text, uk) {
  let out = '';
  for (const part of text.split(/([;:,.!?…]+\s*)/)) out += /^[;:,.!?…]/.test(part) || !part ? part : (await phonemize(part, uk ? 'en' : 'en-us')).join(' ');
  for (const [a, b] of [...common, ...(uk ? british : american), ...last]) out = out.replace(a, b);
  return out.trim();
}

/* ---------- from sounds to a voice ---------- */
const voices = new Map(), voice = id => { if (!voices.has(id)) { const b = readFileSync(join(DIR, 'voices', id + '.bin')); voices.set(id, new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); } return voices.get(id); };
async function say(text, id) {
  const ids = [...await sounds(words(text), id[0] === 'b')].map(c => vocab[c]).filter(n => n !== undefined).slice(0, 508); if (!ids.length) return new Int16Array(0);
  const style = voice(id).slice(256 * ids.length, 256 * ids.length + 256), run = await engine; // how it is said also depends on how long the sentence is
  const out = await run.run({ input_ids: new ort.Tensor('int64', BigInt64Array.from([0, ...ids, 0], BigInt), [1, ids.length + 2]), style: new ort.Tensor('float32', style, [1, 256]), speed: new ort.Tensor('float32', [1], [1]) });
  const w = out[run.outputNames[0]].data; if (Number.isNaN(w[w.length >> 1])) throw new Error('The voice made no sound.'); const pcm = new Int16Array(w.length); for (let i = 0; i < w.length; i++) pcm[i] = Math.max(-1, Math.min(1, w[i])) * 32767;
  let a = 0, b = pcm.length; const loud = i => Math.abs(pcm[i]) > 160; while (a < b && !loud(a)) a++; while (b > a && !loud(b - 1)) b--; // away with the silence at both ends. The page puts its own pauses
  return pcm.subarray(Math.max(0, a - RATE * .03), Math.min(pcm.length, b + RATE * .06));
}

let line = Promise.resolve();
process.on('message', ({ text, id }) => { line = line.then(() => say(text, id)).then(pcm => process.send({ pcm: Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength) }), e => process.send({ error: String(e.message || e) })); });
process.on('disconnect', () => process.exit());
engine.then(() => process.send({ ready: true }), e => { process.send({ error: String(e.message || e) }); process.exit(1); });
