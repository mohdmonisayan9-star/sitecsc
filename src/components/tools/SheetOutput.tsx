"use client";

import { useEffect, useMemo, useState } from "react";
import { canvasToBlob, download } from "@/lib/client/image";
import { layout, orientPaper, PAPERS, printCanvases, renderPage, savePdf, type Paper, type PaperOrientation, type Unit } from "@/lib/client/sheet";
import { Field, Notice, NumberField, useTask } from "./ui";

/** Live paper preview with paper, margin and gap settings plus PDF / JPG / print export. */
export function SheetOutput({ units, name = "ayesha-csc-sheet", defaultPaper = "a4", defaultMargin = 4, defaultGap = 2, orientation, onOrientationChange }: {
  units: Unit[];
  name?: string;
  defaultPaper?: string;
  defaultMargin?: number;
  defaultGap?: number;
  orientation?: PaperOrientation;
  onOrientationChange?: (orientation: PaperOrientation) => void;
}) {
  const [paperKey, setPaperKey] = useState(defaultPaper);
  const [custom, setCustom] = useState<Paper>({ w: 210, h: 297 });
  const [localOrientation, setLocalOrientation] = useState<PaperOrientation>("portrait");
  const selectedOrientation = orientation ?? localOrientation;
  const changeOrientation = (value: PaperOrientation) => {
    setLocalOrientation(value);
    onOrientationChange?.(value);
    setCurrent(0);
  };
  const [margin, setMargin] = useState(defaultMargin);
  const [gap, setGap] = useState(defaultGap);
  const [border, setBorder] = useState(true);
  const [current, setCurrent] = useState(0);
  const [previews, setPreviews] = useState<string[]>([]);
  const { busy, error, run } = useTask();
  const paper = useMemo(() => orientPaper(paperKey === "custom" ? custom : PAPERS[paperKey], selectedOrientation), [paperKey, custom, selectedOrientation]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const pages = layout(units, paper, margin, gap);
      setPreviews(pages.map((p) => renderPage(p, paper, 80, border).toDataURL("image/jpeg", 0.85)));
    }, 80);
    return () => clearTimeout(timer);
  }, [units, paper, margin, gap, border]);

  const full = () => layout(units, paper, margin, gap).map((p) => renderPage(p, paper, 300, border));
  const index = Math.min(current, Math.max(0, previews.length - 1));
  const empty = units.length === 0;

  return (
    <div className="card space-y-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">Print preview</h2>
        <span className="text-xs text-ink/55">
          {paper.w} × {paper.h} mm · {previews.length} page{previews.length === 1 ? "" : "s"}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Paper">
          <select className="input" value={paperKey} onChange={(e) => setPaperKey(e.target.value)}>
            {Object.entries(PAPERS).map(([key, p]) => (
              <option key={key} value={key}>
                {p.label}
              </option>
            ))}
            <option value="custom">Custom size</option>
          </select>
        </Field>
        <Field label="Paper orientation">
          <select className="input" value={selectedOrientation} onChange={(e) => changeOrientation(e.target.value as PaperOrientation)}>
            <option value="portrait">Portrait (vertical)</option>
            <option value="landscape">Landscape (horizontal)</option>
          </select>
        </Field>
        <NumberField label="Margin (mm)" value={margin} onChange={setMargin} max={30} />
        <NumberField label="Gap (mm)" value={gap} onChange={setGap} max={30} />
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" className="accent-brand" checked={border} onChange={(e) => setBorder(e.target.checked)} />
          Cut border
        </label>
        {paperKey === "custom" && (
          <>
            <NumberField label="Width (mm)" value={paper.w} min={30} max={500} onChange={(w) => { setCustom({ ...paper, w }); changeOrientation(w > paper.h ? "landscape" : "portrait"); }} />
            <NumberField label="Height (mm)" value={paper.h} min={30} max={500} onChange={(h) => { setCustom({ ...paper, h }); changeOrientation(paper.w > h ? "landscape" : "portrait"); }} />
          </>
        )}
      </div>

      <div className="flex min-h-64 items-center justify-center rounded-xl bg-ink/5 p-4">
        {empty || !previews[index] ? (
          <p className="text-center text-sm text-ink/50">Your print sheet will appear here.</p>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previews[index]} alt={`Page ${index + 1} preview`} className="max-h-[60vh] max-w-full shadow-lg" />
        )}
      </div>
      {previews.length > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <button className="btn btn-ghost btn-sm" disabled={index === 0} onClick={() => setCurrent(index - 1)}>
            ← Prev
          </button>
          Page {index + 1} of {previews.length}
          <button className="btn btn-ghost btn-sm" disabled={index === previews.length - 1} onClick={() => setCurrent(index + 1)}>
            Next →
          </button>
        </div>
      )}
      <Notice busy={busy} error={error} />
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" disabled={empty || !!busy} onClick={() => run("Creating PDF…", () => savePdf(full(), paper, `${name}.pdf`))}>
          Download PDF
        </button>
        <button
          className="btn btn-ghost"
          disabled={empty || !!busy}
          onClick={() => run("Creating JPG…", async () => download(await canvasToBlob(full()[index], "image/jpeg", 0.95), `${name}-${index + 1}.jpg`))}
        >
          Download JPG
        </button>
        <button className="btn btn-accent" disabled={empty || !!busy} onClick={() => run("Preparing print…", () => printCanvases(full(), paper))}>
          🖨️ Print
        </button>
      </div>
      <p className="text-xs text-ink/55">For correct size, print at 100% / Actual size with headers and footers off.</p>
    </div>
  );
}
