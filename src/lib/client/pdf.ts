import { context, createCanvas } from "./image";

export async function loadPdf(file: Blob) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  try {
    return await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  } catch {
    throw new Error("This PDF could not be opened. It may be damaged or password protected.");
  }
}

export async function renderPdf(file: Blob, dpi = 150, maxPages = 100) {
  const doc = await loadPdf(file);
  const pages: HTMLCanvasElement[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, maxPages); n++) {
    const page = await doc.getPage(n);
    const viewport = page.getViewport({ scale: dpi / 72 });
    const canvas = createCanvas(viewport.width, viewport.height);
    context(canvas);
    await page.render({ canvas, viewport }).promise;
    pages.push(canvas);
  }
  await doc.loadingTask.destroy();
  return pages;
}

export const isPdf = (file: File) => file.type === "application/pdf" || /\.pdf$/i.test(file.name);
