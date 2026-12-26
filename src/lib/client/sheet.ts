import { canvasToBlob, context, createCanvas, download } from "./image";

export type Paper = { w: number; h: number };
export type PaperOrientation = "portrait" | "landscape";

export function orientPaper(paper: Paper, orientation: PaperOrientation): Paper {
  const short = Math.min(paper.w, paper.h);
  const long = Math.max(paper.w, paper.h);
  return orientation === "portrait" ? { w: short, h: long } : { w: long, h: short };
}

export const PAPERS: Record<string, Paper & { label: string }> = {
  a4: { label: "A4 (210 × 297 mm)", w: 210, h: 297 },
  "4x6": { label: "4×6 inch", w: 101.6, h: 152.4 },
  a5: { label: "A5 (148 × 210 mm)", w: 148, h: 210 },
  letter: { label: "Letter", w: 215.9, h: 279.4 },
};

/** One piece inside a unit; positions are millimetres relative to the unit. */
export type Part = { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number };
export type Unit = { w: number; h: number; parts: Part[] };
export type Page = Part[];

export function single(canvas: HTMLCanvasElement, w: number, h: number): Unit {
  return { w, h, parts: [{ canvas, x: 0, y: 0, w, h }] };
}

/** Packs units row by row and starts new pages as needed. */
export function layout(units: Unit[], paper: Paper, margin: number, gap: number): Page[] {
  const maxW = Math.max(10, paper.w - margin * 2);
  const maxH = Math.max(10, paper.h - margin * 2);
  const rows: { items: { unit: Unit; x: number; scale: number }[]; width: number; height: number }[] = [];

  for (const unit of units) {
    const scale = Math.min(1, maxW / unit.w, maxH / unit.h);
    const w = unit.w * scale;
    const h = unit.h * scale;
    let row = rows[rows.length - 1];
    if (!row || row.width + gap + w > maxW + 0.01) {
      row = { items: [], width: -gap, height: 0 };
      rows.push(row);
    }
    row.items.push({ unit, x: row.width + gap, scale });
    row.width += gap + w;
    row.height = Math.max(row.height, h);
  }

  const pages: Page[] = [];
  let page: Page = [];
  let y = 0;
  for (const row of rows) {
    if (page.length && y + row.height > maxH + 0.01) {
      pages.push(page);
      page = [];
      y = 0;
    }
    const offsetX = (paper.w - row.width) / 2;
    for (const { unit, x, scale } of row.items) {
      for (const p of unit.parts) {
        page.push({ canvas: p.canvas, x: offsetX + x + p.x * scale, y: margin + y + p.y * scale, w: p.w * scale, h: p.h * scale });
      }
    }
    y += row.height + gap;
  }
  if (page.length) pages.push(page);
  return pages;
}

export function renderPage(page: Page, paper: Paper, dpi = 300, border = false) {
  const k = dpi / 25.4;
  const canvas = createCanvas(paper.w * k, paper.h * k);
  const ctx = context(canvas);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const p of page) {
    ctx.drawImage(p.canvas, p.x * k, p.y * k, p.w * k, p.h * k);
    if (border) {
      ctx.strokeStyle = "#9ca3af";
      ctx.lineWidth = Math.max(1, dpi / 150);
      ctx.strokeRect(p.x * k, p.y * k, p.w * k, p.h * k);
    }
  }
  return canvas;
}

export async function buildPdf(canvases: HTMLCanvasElement[], paper: Paper) {
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const pt = 72 / 25.4;
  for (const canvas of canvases) {
    const blob = await canvasToBlob(canvas, "image/jpeg", 0.95);
    const image = await pdf.embedJpg(await blob.arrayBuffer());
    const page = pdf.addPage([paper.w * pt, paper.h * pt]);
    page.drawImage(image, { x: 0, y: 0, width: paper.w * pt, height: paper.h * pt });
  }
  return pdf.save();
}

export async function savePdf(canvases: HTMLCanvasElement[], paper: Paper, name: string) {
  download(await buildPdf(canvases, paper), name, "application/pdf");
}

/** Prints page images through a hidden frame so the physical size is preserved. */
export function printImages(sources: string[], paper: Paper, grayscale = false) {
  return new Promise<void>((resolve) => {
    const frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.appendChild(frame);
    const doc = frame.contentDocument!;
    doc.open();
    doc.write(
      `<!doctype html><html><head><style>@page{size:${paper.w}mm ${paper.h}mm;margin:0}html,body{margin:0;padding:0}` +
        `img{display:block;width:${paper.w}mm;height:${paper.h - 0.5}mm;object-fit:contain;break-after:page;${grayscale ? "filter:grayscale(1)" : ""}}` +
        `img:last-child{break-after:auto}</style></head><body></body></html>`,
    );
    doc.close();
    const loads = sources.map((src) => {
      const img = doc.createElement("img");
      img.src = src;
      doc.body.appendChild(img);
      return img.decode().catch(() => undefined);
    });
    Promise.all(loads).then(() => {
      frame.contentWindow!.focus();
      frame.contentWindow!.print();
      resolve();
      setTimeout(() => frame.remove(), 60_000);
    });
  });
}

export function printCanvases(canvases: HTMLCanvasElement[], paper: Paper) {
  return printImages(
    canvases.map((c) => c.toDataURL("image/jpeg", 0.95)),
    paper,
  );
}
