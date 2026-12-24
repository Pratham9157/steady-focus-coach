// On-device vision with MediaPipe. Models and runtime load from this PC only.
import { FilesetResolver, FaceLandmarker, ObjectDetector } from '/vendor/mediapipe/vision_bundle.mjs';

async function make(Cls, fileset, opts) {
  try { return await Cls.createFromOptions(fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: 'GPU' } }); }
  catch { return await Cls.createFromOptions(fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: 'CPU' } }); }
}

export async function createWatcher() {
  const fileset = await FilesetResolver.forVisionTasks('/vendor/mediapipe/wasm');
  const face = await make(FaceLandmarker, fileset, {
    baseOptions: { modelAssetPath: '/models/mediapipe/face_landmarker.task' },
    runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true,
  });
  const objects = await make(ObjectDetector, fileset, {
    baseOptions: { modelAssetPath: '/models/mediapipe/efficientdet_lite0.tflite' },
    runningMode: 'VIDEO', scoreThreshold: 0.35, maxResults: 5, categoryAllowlist: ['cell phone', 'person'],
  });
  let lastTs = 0;
  const ts = () => { const t = performance.now(); lastTs = t > lastTs ? t : lastTs + 1; return lastTs; };

  return {
    // Face: presence, head direction and eyes. Cheap enough to run several times a second.
    face(video) {
      const r = face.detectForVideo(video, ts());
      if (!r.faceLandmarks || !r.faceLandmarks.length) return { face: false };
      const pts = r.faceLandmarks[0];
      let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
      for (const p of pts) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
      let yaw = 0, pitch = 0;
      const m = r.facialTransformationMatrixes && r.facialTransformationMatrixes[0] && r.facialTransformationMatrixes[0].data;
      if (m) { // column-major 4x4; R[row][col] = m[col*4+row]
        const R = (i, j) => m[j * 4 + i];
        pitch = Math.atan2(R(2, 1), R(2, 2)) * 180 / Math.PI;
        yaw = Math.asin(Math.max(-1, Math.min(1, -R(2, 0)))) * 180 / Math.PI;
      }
      const bs = {};
      for (const c of (r.faceBlendshapes && r.faceBlendshapes[0] && r.faceBlendshapes[0].categories) || []) bs[c.categoryName] = c.score;
      const eyesClosed = (bs.eyeBlinkLeft || 0) > 0.55 && (bs.eyeBlinkRight || 0) > 0.55;
      const lookDown = ((bs.eyeLookDownLeft || 0) + (bs.eyeLookDownRight || 0)) / 2;
      return { face: true, yaw, pitch, eyesClosed, lookDown, box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
    },
    // Objects: is a phone or a person in view. Heavier, so run about once a second.
    objects(video) {
      const r = objects.detectForVideo(video, ts());
      const cats = (r.detections || []).map(d => d.categories[0]).filter(Boolean);
      return {
        phone: cats.some(c => c.categoryName === 'cell phone' && c.score > 0.4),
        person: cats.some(c => c.categoryName === 'person' && c.score > 0.45),
      };
    },
    close() { face.close(); objects.close(); },
  };
}
