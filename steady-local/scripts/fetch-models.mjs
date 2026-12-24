// Downloads the on-device AI models once. After this, Steady never needs the internet.
import { mkdir, stat, rename } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'models');
const HF = 'https://huggingface.co/Xenova/whisper-base.en/resolve/main/';
const files = [
  // Camera: face mesh with head pose and eye blendshapes, and an object detector that knows "cell phone"
  ['mediapipe/face_landmarker.task', 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'],
  ['mediapipe/efficientdet_lite0.tflite', 'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite'],
  // Voice: Whisper base (English), quantized, for speech-to-text in the browser
  ...['config.json', 'generation_config.json', 'preprocessor_config.json', 'tokenizer.json', 'tokenizer_config.json',
      'onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx']
    .map(f => ['Xenova/whisper-base.en/' + f, HF + f]),
];

const mb = n => (n / 1048576).toFixed(1) + ' MB';
for (const [rel, url] of files) {
  const out = join(root, rel);
  try { if ((await stat(out)).size > 0) { console.log('ok      ' + rel); continue; } } catch {}
  await mkdir(dirname(out), { recursive: true });
  process.stdout.write('get     ' + rel + ' ');
  const res = await fetch(url);
  if (!res.ok) { console.error(`\nFailed (${res.status}) ${url}`); process.exit(1); }
  const total = +res.headers.get('content-length') || 0;
  let got = 0, last = 0;
  const body = Readable.fromWeb(res.body);
  body.on('data', c => { got += c.length; if (got - last > 5e6) { last = got; process.stdout.write('.'); } });
  await pipeline(body, createWriteStream(out + '.part'));
  await rename(out + '.part', out);
  console.log(' ' + mb(got) + (total ? '' : ''));
}
console.log('\nAll models are on this PC in ' + root);
