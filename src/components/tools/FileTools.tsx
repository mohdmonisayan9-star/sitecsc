"use client";

import { useState } from "react";
import { baseName, canvasToBlob, createCanvas, context, download, fileToCanvas, flatten } from "@/lib/client/image";
import { loadPdf, renderPdf } from "@/lib/client/pdf";
import { Chips, Dropzone, Field, Notice, NumberField, Slider, uid, useTask } from "./ui";

type Entry = { id: string; file: File };

function useFileList() {
  const [list, setList] = useState<Entry[]>([]);
  const add = (files: File[]) => setList((l) => [...l, ...files.map((file) => ({ id: uid(), file }))]);
  const remove = (id: string) => setList((l) => l.filter((e) => e.id !== id));
  const move = (index: number, step: number) =>
    setList((l) => {
      const next = [...l];
      const target = index + step;
      if (target < 0 || target >= next.length) return l;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  return { list, add, remove, move };
}

function FileRows({ files }: { files: ReturnType<typeof useFileList> }) {
  return (
    <ul className="space-y-2">
      {files.list.map((e, i) => (
        <li key={e.id} className="flex items-center gap-2 rounded-lg border border-ink/10 px-3 py-2 text-sm">
          <span className="font-bold text-brand">{i + 1}</span>
          <span className="min-w-0 flex-1 truncate">{e.file.name}</span>
          <span className="text-xs text-ink/45">{(e.file.size / 1024).toFixed(0)} KB</span>
          <button aria-label="Move up" className="btn btn-ghost btn-sm" onClick={() => files.move(i, -1)}>
            ↑
          </button>
          <button aria-label="Move down" className="btn btn-ghost btn-sm" onClick={() => files.move(i, 1)}>
            ↓
          </button>
          <button aria-label="Remove" className="btn btn-ghost btn-sm" onClick={() => files.remove(e.id)}>
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ImagesToPdf({ accept }: { accept: string }) {
  const files = useFileList();
  const [page, setPage] = useState<"a4" | "fit">("a4");
  const [margin, setMargin] = useState(8);
  const { busy, error, run } = useTask();

  return (
    <div className="card mx-auto max-w-2xl space-y-4">
      <Dropzone accept={accept} multiple onFiles={files.add} title="Add images" hint="Arrange the order with the arrows" />
      <FileRows files={files} />
      <div className="flex flex-wrap items-end gap-4">
        <Chips
          value={page}
          onChange={setPage}
          options={[
            { value: "a4", label: "A4 pages" },
            { value: "fit", label: "Page = image size" },
          ]}
        />
        {page === "a4" && (
          <div className="w-32">
            <NumberField label="Margin (mm)" value={margin} max={30} onChange={setMargin} />
          </div>
        )}
      </div>
      <Notice busy={busy} error={error} />
      <button
        className="btn btn-primary w-full"
        disabled={!files.list.length || !!busy}
        onClick={() =>
          run("Building PDF…", async () => {
            const { PDFDocument } = await import("pdf-lib");
            const pdf = await PDFDocument.create();
            for (const { file } of files.list) {
              const blob = await canvasToBlob(flatten(await fileToCanvas(file)), "image/jpeg", 0.92);
              const image = await pdf.embedJpg(await blob.arrayBuffer());
              if (page === "fit") {
                const w = image.width * 0.48;
                const h = image.height * 0.48;
                pdf.addPage([w, h]).drawImage(image, { x: 0, y: 0, width: w, height: h });
              } else {
                const landscape = image.width > image.height;
                const [pw, ph] = landscape ? [841.89, 595.28] : [595.28, 841.89];
                const m = (margin * 72) / 25.4;
                const scale = Math.min((pw - 2 * m) / image.width, (ph - 2 * m) / image.height);
                const w = image.width * scale;
                const h = image.height * scale;
                pdf.addPage([pw, ph]).drawImage(image, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
              }
            }
            download(await pdf.save(), "ayesha-csc-images.pdf", "application/pdf");
          })
        }
      >
        Create PDF
      </button>
    </div>
  );
}

export function MergePdf() {
  const files = useFileList();
  const { busy, error, run } = useTask();
  return (
    <div className="card mx-auto max-w-2xl space-y-4">
      <Dropzone accept="application/pdf" multiple onFiles={files.add} title="Add PDF files" hint="They are merged in the order shown" />
      <FileRows files={files} />
      <Notice busy={busy} error={error} />
      <button
        className="btn btn-primary w-full"
        disabled={files.list.length < 2 || !!busy}
        onClick={() =>
          run("Merging…", async () => {
            const { PDFDocument } = await import("pdf-lib");
            const output = await PDFDocument.create();
            for (const { file } of files.list) {
              const source = await PDFDocument.load(await file.arrayBuffer()).catch(() => {
                throw new Error(`"${file.name}" could not be read. It may be password protected or damaged.`);
              });
              (await output.copyPages(source, source.getPageIndices())).forEach((p) => output.addPage(p));
            }
            download(await output.save(), "ayesha-csc-merged.pdf", "application/pdf");
          })
        }
      >
        Merge {files.list.length || ""} PDFs
      </button>
    </div>
  );
}

export function DeletePdfPages() {
  const [file, setFile] = useState<File | null>(null);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const { busy, error, run } = useTask();

  return (
    <div className="card space-y-4">
      <Dropzone
        accept="application/pdf"
        compact={!!file}
        title="Upload a PDF"
        hint="Up to 200 pages"
        onFiles={([next]) =>
          run("Reading pages…", async () => {
            const doc = await loadPdf(next);
            const count = doc.numPages;
            await doc.loadingTask.destroy();
            if (count > 200) throw new Error("This PDF has more than 200 pages.");
            const pages = await renderPdf(next, 30, 200);
            setFile(next);
            setThumbs(pages.map((p) => p.toDataURL("image/jpeg", 0.7)));
            setRemoved(new Set());
          })
        }
      />
      <Notice busy={busy} error={error} />
      {thumbs.length > 0 && (
        <>
          <p className="text-sm text-ink/65">Click the pages you want to delete.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {thumbs.map((src, i) => (
              <button
                key={i}
                aria-pressed={removed.has(i)}
                onClick={() =>
                  setRemoved((s) => {
                    const next = new Set(s);
                    if (!next.delete(i)) next.add(i);
                    return next;
                  })
                }
                className={`relative rounded-lg border-2 p-1 ${removed.has(i) ? "border-red-500 bg-red-50" : "border-ink/10"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`Page ${i + 1}`} className={`mx-auto ${removed.has(i) ? "opacity-30" : ""}`} />
                <span className="text-xs font-semibold">{removed.has(i) ? "Delete" : `Page ${i + 1}`}</span>
              </button>
            ))}
          </div>
          <button
            className="btn btn-primary"
            disabled={!removed.size || removed.size === thumbs.length || !!busy}
            onClick={() =>
              run("Saving…", async () => {
                const { PDFDocument } = await import("pdf-lib");
                const source = await PDFDocument.load(await file!.arrayBuffer());
                const output = await PDFDocument.create();
                const keep = source.getPageIndices().filter((i) => !removed.has(i));
                (await output.copyPages(source, keep)).forEach((p) => output.addPage(p));
                download(await output.save(), `${baseName(file!.name)}-edited.pdf`, "application/pdf");
              })
            }
          >
            Delete {removed.size} page(s) &amp; download
          </button>
        </>
      )}
    </div>
  );
}

export function PdfToJpg() {
  const [pages, setPages] = useState<{ url: string; blob: Blob }[]>([]);
  const [name, setName] = useState("page");
  const [dpi, setDpi] = useState("150");
  const { busy, error, run } = useTask();

  return (
    <div className="card space-y-4">
      <div className="max-w-xs">
        <Field label="Quality">
          <select className="input" value={dpi} onChange={(e) => setDpi(e.target.value)}>
            <option value="100">Normal (100 DPI)</option>
            <option value="150">Good (150 DPI)</option>
            <option value="250">High (250 DPI)</option>
          </select>
        </Field>
      </div>
      <Dropzone
        accept="application/pdf"
        compact={pages.length > 0}
        title="Upload a PDF"
        hint="First 100 pages are converted"
        onFiles={([file]) =>
          run("Converting pages…", async () => {
            const canvases = await renderPdf(file, Number(dpi));
            const blobs = await Promise.all(canvases.map((c) => canvasToBlob(c, "image/jpeg", 0.92)));
            setPages(blobs.map((blob) => ({ blob, url: URL.createObjectURL(blob) })));
            setName(baseName(file.name));
          })
        }
      />
      <Notice busy={busy} error={error} />
      {pages.length > 0 && (
        <>
          <button
            className="btn btn-primary"
            onClick={async () => {
              for (const [i, p] of pages.entries()) {
                download(p.blob, `${name}-${i + 1}.jpg`);
                await new Promise((r) => setTimeout(r, 300));
              }
            }}
          >
            Download all ({pages.length})
          </button>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {pages.map((p, i) => (
              <button key={p.url} onClick={() => download(p.blob, `${name}-${i + 1}.jpg`)} className="rounded-lg border border-ink/10 p-2 hover:border-brand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={`Page ${i + 1}`} />
                <span className="text-xs font-semibold text-brand">Download page {i + 1}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function ImageConvert({ kind }: { kind: "jpg-to-png" | "png-to-jpg" | "compress" }) {
  const [results, setResults] = useState<{ id: string; name: string; before: number; blob: Blob }[]>([]);
  const [quality, setQuality] = useState(60);
  const [maxSide, setMaxSide] = useState(1600);
  const { busy, error, run } = useTask();
  const accept = kind === "jpg-to-png" ? "image/jpeg" : kind === "png-to-jpg" ? "image/png" : "image/*";

  return (
    <div className="card mx-auto max-w-2xl space-y-4">
      {kind === "compress" && (
        <div className="grid grid-cols-2 gap-4">
          <Slider label="Quality %" min={10} max={95} value={quality} onChange={setQuality} />
          <NumberField label="Longest side (px)" value={maxSide} min={100} max={6000} onChange={setMaxSide} />
        </div>
      )}
      <Dropzone
        accept={accept}
        multiple
        title="Upload images"
        onFiles={(files) =>
          run("Converting…", async () => {
            const done: { id: string; name: string; before: number; blob: Blob }[] = [];
            for (const file of files) {
              let canvas = await fileToCanvas(file, kind === "compress" ? maxSide : 6000);
              if (kind !== "jpg-to-png") canvas = flatten(canvas);
              else {
                const copy = createCanvas(canvas.width, canvas.height);
                context(copy).drawImage(canvas, 0, 0);
                canvas = copy;
              }
              const png = kind === "jpg-to-png";
              const blob = await canvasToBlob(canvas, png ? "image/png" : "image/jpeg", kind === "compress" ? quality / 100 : 0.93);
              done.push({ id: uid(), before: file.size, blob, name: `${baseName(file.name)}${kind === "compress" ? "-small" : ""}.${png ? "png" : "jpg"}` });
            }
            setResults((r) => [...done, ...r]);
          })
        }
      />
      <Notice busy={busy} error={error} />
      <ul className="space-y-2">
        {results.map((r) => (
          <li key={r.id} className="flex items-center gap-3 rounded-lg border border-ink/10 px-3 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{r.name}</span>
            <span className="text-xs text-ink/55">
              {(r.before / 1024).toFixed(0)} KB → {(r.blob.size / 1024).toFixed(0)} KB
            </span>
            <button className="btn btn-primary btn-sm" onClick={() => download(r.blob, r.name)}>
              Download
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
