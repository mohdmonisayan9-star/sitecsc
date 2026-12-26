"use client";

import { useMemo, useState } from "react";
import { adjust, detectCorners, fileToCanvas, insetQuad, rotate90, warp, type Point } from "@/lib/client/image";
import { isPdf, renderPdf } from "@/lib/client/pdf";
import type { PaperOrientation, Unit } from "@/lib/client/sheet";
import { CornerEditor } from "./CornerEditor";
import { SheetOutput } from "./SheetOutput";
import { Chips, Dropzone, Notice, NumberField, Slider, uid, useTask } from "./ui";

type Mode = "id" | "a4" | "custom";

type Doc = {
  id: string;
  name: string;
  source: HTMLCanvasElement;
  corners: Point[];
  result: HTMLCanvasElement | null;
  brightness: number;
  contrast: number;
  gray: boolean;
  width: number;
  height: number;
};

export function DocumentCrop({ initialMode = "a4" }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [selected, setSelected] = useState("");
  const [editing, setEditing] = useState(false);
  const [pairs, setPairs] = useState(initialMode === "id");
  const [sideBySide, setSideBySide] = useState(false);
  const [copies, setCopies] = useState(1);
  const [orientation, setOrientation] = useState<PaperOrientation>("portrait");
  const [matchOrientation, setMatchOrientation] = useState(true);
  const { busy, error, run } = useTask();

  const doc = docs.find((d) => d.id === selected);
  const patch = (id: string, change: Partial<Doc>) => setDocs((list) => list.map((d) => (d.id === id ? { ...d, ...change } : d)));

  function addFiles(files: File[]) {
    run("Reading and cropping…", async () => {
      const added: Doc[] = [];
      for (const file of files) {
        const sources = isPdf(file) ? await renderPdf(file, 200, 10) : [await fileToCanvas(file)];
        for (const source of sources) {
          const found = detectCorners(source);
          added.push({
            id: uid(),
            name: file.name,
            source,
            corners: found ?? insetQuad(source.width, source.height),
            result: found ? warp(source, found) : null,
            brightness: 100,
            contrast: 100,
            gray: false,
            width: 70,
            height: 100,
          });
        }
      }
      setDocs((list) => [...list, ...added]);
      const first = added[0];
      if (first) {
        setSelected(first.id);
        setEditing(!first.result);
      }
    });
  }

  const units = useMemo<Unit[]>(() => {
    const ready = docs
      .filter((d) => d.result)
      .map((d) => {
        let result = d.result!;
        if (mode === "a4" && matchOrientation && result.width !== result.height &&
          (result.width > result.height) !== (orientation === "landscape")) {
          result = rotate90(result);
        }
        const canvas = adjust(result, d.brightness, d.contrast, d.gray);
        const ratio = canvas.width / canvas.height;
        let w: number;
        let h: number;
        if (mode === "id") {
          [w, h] = ratio >= 1 ? [85.6, 54] : [54, 85.6];
        } else if (mode === "a4") {
          const [maxWidth, maxHeight] = orientation === "portrait" ? [200, 287] : [287, 200];
          const scale = Math.min(maxWidth / canvas.width, maxHeight / canvas.height);
          [w, h] = [canvas.width * scale, canvas.height * scale];
        } else {
          [w, h] = [d.width, d.height];
        }
        return { canvas, w, h };
      });

    const groups: (typeof ready)[] = [];
    const size = pairs && mode !== "a4" ? 2 : 1;
    for (let i = 0; i < ready.length; i += size) groups.push(ready.slice(i, i + size));

    const list = groups.map<Unit>((group) => {
      const gap = 3;
      let offset = 0;
      const parts = group.map((item) => {
        const part = { canvas: item.canvas, w: item.w, h: item.h, x: sideBySide ? offset : 0, y: sideBySide ? 0 : offset };
        offset += (sideBySide ? item.w : item.h) + gap;
        return part;
      });
      return {
        parts,
        w: Math.max(...parts.map((p) => p.x + p.w)),
        h: Math.max(...parts.map((p) => p.y + p.h)),
      };
    });
    return Array.from({ length: copies }, () => list).flat();
  }, [docs, mode, pairs, sideBySide, copies, orientation, matchOrientation]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="card space-y-4">
          <Chips<Mode>
            value={mode}
            onChange={(m) => {
              setMode(m);
              setPairs(m === "id");
            }}
            options={[
              { value: "id", label: "ID Card" },
              { value: "a4", label: "A4 Document" },
              { value: "custom", label: "Custom Size" },
            ]}
          />
          {mode !== "a4" && (
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" className="accent-brand" checked={pairs} onChange={(e) => setPairs(e.target.checked)} />
                Front + back pairs
              </label>
              {pairs && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" className="accent-brand" checked={sideBySide} onChange={(e) => setSideBySide(e.target.checked)} />
                  Side by side
                </label>
              )}
            </div>
          )}
          {mode === "a4" && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-brand" checked={matchOrientation} onChange={(e) => setMatchOrientation(e.target.checked)} />
              Rotate document to match paper orientation
            </label>
          )}
          <Dropzone
            accept="image/*,application/pdf"
            multiple
            compact={docs.length > 0}
            onFiles={addFiles}
            title={pairs ? "Upload front, then back" : "Upload document photo or PDF"}
            hint="JPG, PNG, WebP or PDF — files stay on this computer"
          />
          <Notice busy={busy} error={error} />
          {docs.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {docs.map((d, i) => (
                <button
                  key={d.id}
                  onClick={() => {
                    setSelected(d.id);
                    setEditing(!d.result);
                  }}
                  className={`btn btn-sm ${d.id === selected ? "btn-primary" : "btn-ghost"}`}
                >
                  {pairs && mode !== "a4" ? `${i % 2 ? "Back" : "Front"} ${Math.floor(i / 2) + 1}` : `Page ${i + 1}`}
                  {!d.result && " ⚠️"}
                </button>
              ))}
            </div>
          )}
          <NumberField label="Copies of each" value={copies} onChange={setCopies} min={1} max={50} />
        </div>

        {doc && (
          <div className="card space-y-3">
            {editing || !doc.result ? (
              <>
                <p className="text-sm text-ink/65">Drag the four dots to the corners of the paper.</p>
                <CornerEditor source={doc.source} corners={doc.corners} onChange={(corners) => patch(doc.id, { corners })} />
                <div className="flex flex-wrap gap-2">
                  <button
                    className="btn btn-primary"
                    onClick={() =>
                      run("Straightening…", async () => {
                        patch(doc.id, { result: warp(doc.source, doc.corners) });
                        setEditing(false);
                      })
                    }
                  >
                    ✓ Apply crop
                  </button>
                  <button
                    className="btn btn-ghost"
                    onClick={() => patch(doc.id, { corners: detectCorners(doc.source) ?? insetQuad(doc.source.width, doc.source.height) })}
                  >
                    Auto detect
                  </button>
                  <button
                    className="btn btn-ghost"
                    onClick={() => patch(doc.id, { corners: insetQuad(doc.source.width, doc.source.height, 0) })}
                  >
                    Full image
                  </button>
                  <button
                    className="btn btn-ghost"
                    onClick={() => {
                      const source = rotate90(doc.source);
                      patch(doc.id, { source, result: null, corners: detectCorners(source) ?? insetQuad(source.width, source.height) });
                    }}
                  >
                    ↻ Rotate
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-ink/65">Cropped. Adjust readability, or re-crop if an edge is off.</p>
                <Slider label="Brightness %" min={60} max={160} value={doc.brightness} onChange={(brightness) => patch(doc.id, { brightness })} />
                <Slider label="Contrast %" min={60} max={180} value={doc.contrast} onChange={(contrast) => patch(doc.id, { contrast })} />
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="accent-brand" checked={doc.gray} onChange={(e) => patch(doc.id, { gray: e.target.checked })} />
                  Black &amp; white
                </label>
                {mode === "custom" && (
                  <div className="grid grid-cols-2 gap-3">
                    <NumberField label="Print width (mm)" value={doc.width} min={10} max={297} onChange={(width) => patch(doc.id, { width })} />
                    <NumberField label="Print height (mm)" value={doc.height} min={10} max={297} onChange={(height) => patch(doc.id, { height })} />
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-ghost" onClick={() => setEditing(true)}>
                    ✂️ Re-crop
                  </button>
                  <button className="btn btn-ghost" onClick={() => patch(doc.id, { result: mode === "a4" && matchOrientation ? rotate90(rotate90(doc.result!)) : rotate90(doc.result!) })}>
                    ↻ {mode === "a4" && matchOrientation ? "Rotate 180°" : "Rotate result"}
                  </button>
                </div>
              </>
            )}
            <button
              className="text-sm font-semibold text-red-600"
              onClick={() => {
                setDocs((list) => list.filter((d) => d.id !== doc.id));
                setSelected("");
              }}
            >
              Remove this page
            </button>
          </div>
        )}
      </div>
      <div>
        <SheetOutput units={units} name="ayesha-csc-document" defaultGap={3}
          orientation={mode === "a4" ? orientation : undefined}
          onOrientationChange={mode === "a4" ? setOrientation : undefined} />
      </div>
    </div>
  );
}
