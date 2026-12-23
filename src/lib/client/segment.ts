import type { ImageSegmenter } from "@mediapipe/tasks-vision";
import { context, createCanvas } from "./image";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm";
const MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";

let segmenter: Promise<ImageSegmenter> | null = null;

function loadSegmenter() {
  segmenter ??= (async () => {
    const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks(WASM);
    return ImageSegmenter.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL },
      runningMode: "IMAGE",
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    });
  })().catch((error) => {
    segmenter = null;
    throw error;
  });
  return segmenter;
}

/** Cuts out a person. Returns a canvas with a transparent background. */
export async function removePersonBackground(source: HTMLCanvasElement) {
  let model: ImageSegmenter;
  try {
    model = await loadSegmenter();
  } catch {
    throw new Error("The AI model could not be downloaded. Check the internet connection, or use the plain background method.");
  }
  const result = model.segment(source);
  const masks = result.confidenceMasks!;
  const mask = masks[masks.length > 1 ? 1 : 0];
  const values = Float32Array.from(mask.getAsFloat32Array());
  const mw = mask.width;
  const mh = mask.height;
  result.close();

  // The top corners of a portrait are background; flip the mask if the model says otherwise.
  const cornerAverage = (values[0] + values[mw - 1]) / 2;
  const invert = cornerAverage > 0.5;

  const output = createCanvas(source.width, source.height);
  const ctx = context(output);
  ctx.drawImage(source, 0, 0);
  const image = ctx.getImageData(0, 0, output.width, output.height);
  for (let y = 0; y < output.height; y++) {
    const fy = (y / output.height) * (mh - 1);
    const y0 = fy | 0;
    const y1 = Math.min(mh - 1, y0 + 1);
    for (let x = 0; x < output.width; x++) {
      const fx = (x / output.width) * (mw - 1);
      const x0 = fx | 0;
      const x1 = Math.min(mw - 1, x0 + 1);
      const top = values[y0 * mw + x0] * (1 - (fx - x0)) + values[y0 * mw + x1] * (fx - x0);
      const bottom = values[y1 * mw + x0] * (1 - (fx - x0)) + values[y1 * mw + x1] * (fx - x0);
      let a = top * (1 - (fy - y0)) + bottom * (fy - y0);
      if (invert) a = 1 - a;
      const alpha = Math.min(1, Math.max(0, (a - 0.25) / 0.5));
      image.data[(y * output.width + x) * 4 + 3] = alpha * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return output;
}

/** Removes a plain backdrop by flood filling from the edges. Good for signatures, logos and studio walls. */
export function removePlainBackground(source: HTMLCanvasElement, tolerance: number, includeHoles = false) {
  const output = createCanvas(source.width, source.height);
  const ctx = context(output);
  ctx.drawImage(source, 0, 0);
  const { width: w, height: h } = output;
  const image = ctx.getImageData(0, 0, w, h);
  const d = image.data;

  const samples: number[][] = [[], [], []];
  const sample = (i: number) => {
    for (let c = 0; c < 3; c++) samples[c].push(d[i * 4 + c]);
  };
  for (let x = 0; x < w; x++) sample(x);
  for (let y = 0; y < h; y++) {
    sample(y * w);
    sample(y * w + w - 1);
  }
  const bg = samples.map((list) => list.sort((a, b) => a - b)[list.length >> 1]);
  const matches = (i: number) => Math.hypot(d[i * 4] - bg[0], d[i * 4 + 1] - bg[1], d[i * 4 + 2] - bg[2]) <= tolerance;

  if (includeHoles) {
    for (let i = 0; i < w * h; i++) if (matches(i)) d[i * 4 + 3] = 0;
  } else {
    const seen = new Uint8Array(w * h);
    const stack: number[] = [];
    const push = (i: number) => {
      if (!seen[i] && matches(i)) {
        seen[i] = 1;
        stack.push(i);
      }
    };
    for (let x = 0; x < w; x++) {
      push(x);
      push((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      push(y * w);
      push(y * w + w - 1);
    }
    while (stack.length) {
      const i = stack.pop()!;
      d[i * 4 + 3] = 0;
      const x = i % w;
      if (x > 0) push(i - 1);
      if (x < w - 1) push(i + 1);
      if (i >= w) push(i - w);
      if (i < w * (h - 1)) push(i + w);
    }
  }
  ctx.putImageData(image, 0, 0);
  return output;
}
