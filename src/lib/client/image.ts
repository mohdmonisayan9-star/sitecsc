export type Point = { x: number; y: number };

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

export function context(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return ctx;
}

export async function fileToCanvas(file: Blob, maxSide = 3500) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = createCanvas(img.naturalWidth * scale, img.naturalHeight * scale);
    context(canvas).drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } catch {
    throw new Error("This file could not be opened as an image. Use JPG, PNG or WebP.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function rotate90(source: HTMLCanvasElement) {
  const canvas = createCanvas(source.height, source.width);
  const ctx = context(canvas);
  ctx.translate(canvas.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(source, 0, 0);
  return canvas;
}

/** Brightness and contrast are percentages where 100 means unchanged. */
export function adjust(source: HTMLCanvasElement, brightness: number, contrast: number, grayscale = false) {
  if (brightness === 100 && contrast === 100 && !grayscale) return source;
  const canvas = createCanvas(source.width, source.height);
  const ctx = context(canvas);
  ctx.drawImage(source, 0, 0);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  const b = brightness / 100;
  const c = contrast / 100;
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) lut[v] = (v * b - 128) * c + 128;
  for (let i = 0; i < d.length; i += 4) {
    if (grayscale) {
      const g = lut[Math.round(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114)];
      d[i] = d[i + 1] = d[i + 2] = g;
    } else {
      d[i] = lut[d[i]];
      d[i + 1] = lut[d[i + 1]];
      d[i + 2] = lut[d[i + 2]];
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function solve(matrix: number[][]) {
  const n = matrix.length;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(matrix[row][col]) > Math.abs(matrix[pivot][col])) pivot = row;
    [matrix[col], matrix[pivot]] = [matrix[pivot], matrix[col]];
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = matrix[row][col] / matrix[col][col];
      for (let k = col; k <= n; k++) matrix[row][k] -= factor * matrix[col][k];
    }
  }
  return matrix.map((row, i) => row[n] / row[i]);
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Perspective-correct the quadrilateral [top-left, top-right, bottom-right, bottom-left]. */
export function warp(source: HTMLCanvasElement, quad: Point[]) {
  const [tl, tr, br, bl] = quad;
  let width = (distance(tl, tr) + distance(bl, br)) / 2;
  let height = (distance(tl, bl) + distance(tr, br)) / 2;
  const scale = Math.min(1, 3000 / Math.max(width, height));
  width = Math.max(20, Math.round(width * scale));
  height = Math.max(20, Math.round(height * scale));

  const dest = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ];
  const rows: number[][] = [];
  dest.forEach(([x, y], i) => {
    const { x: u, y: v } = quad[i];
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    rows.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  });
  const h = solve(rows);

  const sw = source.width;
  const sh = source.height;
  const src = context(source).getImageData(0, 0, sw, sh).data;
  const output = createCanvas(width, height);
  const outCtx = context(output);
  const out = outCtx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const w = h[6] * x + h[7] * y + 1;
      const u = Math.min(sw - 1.001, Math.max(0, (h[0] * x + h[1] * y + h[2]) / w));
      const v = Math.min(sh - 1.001, Math.max(0, (h[3] * x + h[4] * y + h[5]) / w));
      const u0 = u | 0;
      const v0 = v | 0;
      const fx = u - u0;
      const fy = v - v0;
      const i = (v0 * sw + u0) * 4;
      const j = i + sw * 4;
      const o = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        out.data[o + c] =
          (src[i + c] * (1 - fx) + src[i + 4 + c] * fx) * (1 - fy) + (src[j + c] * (1 - fx) + src[j + 4 + c] * fx) * fy;
      }
      out.data[o + 3] = 255;
    }
  }
  outCtx.putImageData(out, 0, 0);
  return output;
}

export function insetQuad(width: number, height: number, ratio = 0.06): Point[] {
  const x = width * ratio;
  const y = height * ratio;
  return [
    { x, y },
    { x: width - x, y },
    { x: width - x, y: height - y },
    { x, y: height - y },
  ];
}

/**
 * Finds a document that contrasts with its surroundings: compare each pixel with the
 * border colour, keep the largest region and take its four extreme corners.
 */
export function detectCorners(source: HTMLCanvasElement): Point[] | null {
  const scale = Math.min(1, 360 / Math.max(source.width, source.height));
  const small = createCanvas(source.width * scale, source.height * scale);
  const ctx = context(small);
  ctx.filter = "blur(1px)";
  ctx.drawImage(source, 0, 0, small.width, small.height);
  const { width: w, height: h } = small;
  const d = ctx.getImageData(0, 0, w, h).data;

  const border: number[][] = [[], [], []];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x > 3 && x < w - 4 && y > 3 && y < h - 4) continue;
      for (let c = 0; c < 3; c++) border[c].push(d[(y * w + x) * 4 + c]);
    }
  }
  const bg = border.map((list) => list.sort((a, b) => a - b)[list.length >> 1]);

  const diff = new Uint8Array(w * h);
  const histogram = new Array<number>(256).fill(0);
  for (let i = 0; i < w * h; i++) {
    const value = Math.min(255, Math.round(Math.hypot(d[i * 4] - bg[0], d[i * 4 + 1] - bg[1], d[i * 4 + 2] - bg[2])));
    diff[i] = value;
    histogram[value]++;
  }

  // Otsu threshold
  const total = w * h;
  const sum = histogram.reduce((acc, n, i) => acc + n * i, 0);
  let sumB = 0;
  let countB = 0;
  let best = 0;
  let threshold = 30;
  for (let t = 0; t < 256; t++) {
    countB += histogram[t];
    if (!countB || countB === total) continue;
    sumB += t * histogram[t];
    const meanB = sumB / countB;
    const meanF = (sum - sumB) / (total - countB);
    const score = countB * (total - countB) * (meanB - meanF) ** 2;
    if (score > best) {
      best = score;
      threshold = t;
    }
  }
  threshold = Math.max(18, threshold);

  const seen = new Uint8Array(total);
  let largest: number[] = [];
  for (let start = 0; start < total; start++) {
    if (seen[start] || diff[start] <= threshold) continue;
    seen[start] = 1;
    const region = [start];
    for (let k = 0; k < region.length; k++) {
      const i = region[k];
      const x = i % w;
      const neighbours = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const n of neighbours) {
        if (n >= 0 && n < total && !seen[n] && diff[n] > threshold) {
          seen[n] = 1;
          region.push(n);
        }
      }
    }
    if (region.length > largest.length) largest = region;
  }
  if (largest.length < total * 0.12 || largest.length > total * 0.97) return null;

  // The extreme pixels along both diagonals are the four corners.
  const points = largest.map((i) => ({ x: i % w, y: (i / w) | 0 }));
  const pick = (score: (p: Point) => number) => points.reduce((best, p) => (score(p) > score(best) ? p : best));
  const corners = [pick((p) => -p.x - p.y), pick((p) => p.x - p.y), pick((p) => p.x + p.y), pick((p) => p.y - p.x)];
  return corners.map((p) => ({ x: p.x / scale, y: p.y / scale }));
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/jpeg", quality = 0.92) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not create the image."))), type, quality),
  );
}

/** JPEG cannot store transparency, so paint white behind the image first. */
export function flatten(source: HTMLCanvasElement, color = "#ffffff") {
  const canvas = createCanvas(source.width, source.height);
  const ctx = context(canvas);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0);
  return canvas;
}

export function download(data: Blob | Uint8Array, name: string, type = "application/octet-stream") {
  const blob = data instanceof Blob ? data : new Blob([data as BlobPart], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const baseName = (name: string) => name.replace(/\.[^.]+$/, "");
