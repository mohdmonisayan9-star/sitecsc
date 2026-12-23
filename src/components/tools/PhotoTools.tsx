"use client";

import { useMemo, useState } from "react";
import { baseName, canvasToBlob, context, createCanvas, download, fileToCanvas, flatten, rotate90 } from "@/lib/client/image";
import { removePersonBackground, removePlainBackground } from "@/lib/client/segment";
import { single, type Unit } from "@/lib/client/sheet";
import { CropStage } from "./CropStage";
import { SheetOutput } from "./SheetOutput";
import { Chips, Dropzone, Notice, NumberField, Slider, useTask } from "./ui";

const PRESETS = [
  { label: "Photo 200×230", w: 200, h: 230, kb: 50 },
  { label: "Signature 140×60", w: 140, h: 60, kb: 20 },
  { label: "Photo 413×531", w: 413, h: 531, kb: 100 },
  { label: "Square 600×600", w: 600, h: 600, kb: 200 },
];

/** Searches for the best JPEG quality that fits under the size limit. */
async function compressUnder(canvas: HTMLCanvasElement, maxKb: number) {
  let low = 0.05;
  let high = 0.98;
  let best: Blob | null = null;
  for (let i = 0; i < 8; i++) {
    const quality = (low + high) / 2;
    const blob = await canvasToBlob(canvas, "image/jpeg", quality);
    if (blob.size <= maxKb * 1024) {
      best = blob;
      low = quality;
    } else high = quality;
  }
  return best ?? canvasToBlob(canvas, "image/jpeg", 0.05);
}

export function PhotoResize() {
  const [source, setSource] = useState<HTMLCanvasElement | null>(null);
  const [name, setName] = useState("photo");
  const [width, setWidth] = useState(200);
  const [height, setHeight] = useState(230);
  const [kb, setKb] = useState(50);
  const [result, setResult] = useState<{ url: string; blob: Blob } | null>(null);
  const { busy, error, run } = useTask();

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="card space-y-4">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setWidth(p.w);
                setHeight(p.h);
                setKb(p.kb);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <NumberField label="Width (px)" value={width} min={10} max={4000} onChange={setWidth} />
          <NumberField label="Height (px)" value={height} min={10} max={4000} onChange={setHeight} />
          <NumberField label="Max size (KB)" value={kb} min={5} max={5000} onChange={setKb} />
        </div>
        <Dropzone
          accept="image/*"
          compact={!!source}
          onFiles={([file]) =>
            run("Opening…", async () => {
              setSource(await fileToCanvas(file));
              setName(baseName(file.name));
              setResult(null);
            })
          }
          title="Upload photo or signature"
        />
        {source && (
          <CropStage
            source={source}
            outWidth={width}
            outHeight={height}
            applyLabel="Crop & resize"
            onRotate={setSource}
            onApply={(canvas) =>
              run("Resizing…", async () => {
                const blob = await compressUnder(canvas, kb);
                setResult({ blob, url: URL.createObjectURL(blob) });
              })
            }
          />
        )}
        <Notice busy={busy} error={error} />
      </div>
      <div className="card flex flex-col items-center justify-center gap-4">
        {result ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={result.url} alt="Resized result" className="max-h-96 max-w-full border border-ink/15" />
            <p className="text-sm font-semibold">
              {width} × {height} px · {(result.blob.size / 1024).toFixed(1)} KB
            </p>
            {result.blob.size > kb * 1024 && <p className="text-sm text-red-600">Could not get under {kb} KB at these dimensions. Reduce width/height.</p>}
            <button className="btn btn-primary" onClick={() => download(result.blob, `${name}-${width}x${height}.jpg`)}>
              Download JPG
            </button>
          </>
        ) : (
          <p className="text-sm text-ink/50">Your resized image will appear here.</p>
        )}
      </div>
    </div>
  );
}

export function RemoveBackground() {
  const [source, setSource] = useState<HTMLCanvasElement | null>(null);
  const [cutout, setCutout] = useState<HTMLCanvasElement | null>(null);
  const [method, setMethod] = useState<"ai" | "plain">("ai");
  const [tolerance, setTolerance] = useState(60);
  const [holes, setHoles] = useState(false);
  const [color, setColor] = useState("transparent");
  const [name, setName] = useState("image");
  const { busy, error, run } = useTask();

  const output = useMemo(() => (cutout ? (color === "transparent" ? cutout : flatten(cutout, color)) : null), [cutout, color]);
  const shown = useMemo(() => (output ?? source)?.toDataURL("image/png"), [output, source]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="card space-y-4">
        <Dropzone
          accept="image/*"
          compact={!!source}
          onFiles={([file]) =>
            run("Opening…", async () => {
              setSource(await fileToCanvas(file, 2400));
              setCutout(null);
              setName(baseName(file.name));
            })
          }
        />
        <Chips
          value={method}
          onChange={setMethod}
          options={[
            { value: "ai", label: "AI — people" },
            { value: "plain", label: "Plain background — signature, logo, stamp" },
          ]}
        />
        {method === "plain" && (
          <>
            <Slider label="Strength" min={10} max={160} value={tolerance} onChange={setTolerance} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-brand" checked={holes} onChange={(e) => setHoles(e.target.checked)} />
              Also clear enclosed areas (inside letters)
            </label>
          </>
        )}
        <button
          className="btn btn-primary"
          disabled={!source || !!busy}
          onClick={() =>
            run(method === "ai" ? "Removing background (first time downloads the AI model)…" : "Removing background…", async () => {
              setCutout(method === "ai" ? await removePersonBackground(source!) : removePlainBackground(source!, tolerance, holes));
            })
          }
        >
          Remove background
        </button>
        <Notice busy={busy} error={error} />
        {cutout && (
          <div className="flex flex-wrap items-center gap-2">
            <Chips
              value={color}
              onChange={setColor}
              options={[
                { value: "transparent", label: "Transparent" },
                { value: "#ffffff", label: "White" },
                { value: "#bfe0f5", label: "Light blue" },
                { value: "#d92d20", label: "Red" },
              ]}
            />
            <input type="color" aria-label="Custom colour" value={color === "transparent" ? "#ffffff" : color} onChange={(e) => setColor(e.target.value)} />
          </div>
        )}
      </div>
      <div className="card flex flex-col items-center justify-center gap-4">
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="Preview" className="checker max-h-[60vh] max-w-full rounded-lg" />
        ) : (
          <p className="text-sm text-ink/50">Preview appears here.</p>
        )}
        {output && (
          <div className="flex gap-2">
            <button className="btn btn-primary" onClick={() => run("Saving…", async () => download(await canvasToBlob(output, "image/png"), `${name}-cutout.png`))}>
              Download PNG
            </button>
            <button className="btn btn-ghost" onClick={() => run("Saving…", async () => download(await canvasToBlob(flatten(output), "image/jpeg"), `${name}.jpg`))}>
              Download JPG
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export type PrintPreset = "a4" | "4x6" | "4x6-on-a4" | "9-on-a4";

const PRINT_PRESETS = {
  a4: { paper: "a4", w: 200, h: 287, margin: 5, gap: 0, fill: 1 },
  "4x6": { paper: "4x6", w: 97.6, h: 148.4, margin: 2, gap: 0, fill: 1 },
  "4x6-on-a4": { paper: "a4", w: 101.6, h: 152.4, margin: 2, gap: 1, fill: 2 },
  "9-on-a4": { paper: "a4", w: 65, h: 94, margin: 5, gap: 2, fill: 9 },
};

/** Cover crops to fill the cell; contain keeps the whole photo with white edges. */
function fitPhoto(source: HTMLCanvasElement, w: number, h: number, cover: boolean) {
  const landscape = source.width > source.height;
  const input = landscape !== w > h ? rotate90(source) : source;
  const canvas = createCanvas((w / 25.4) * 300, (h / 25.4) * 300);
  const ctx = context(canvas);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const scale = (cover ? Math.max : Math.min)(canvas.width / input.width, canvas.height / input.height);
  const dw = input.width * scale;
  const dh = input.height * scale;
  ctx.drawImage(input, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
  return canvas;
}

export function PhotoPrint({ preset }: { preset: PrintPreset }) {
  const config = PRINT_PRESETS[preset];
  const [photos, setPhotos] = useState<HTMLCanvasElement[]>([]);
  const [fit, setFit] = useState<"cover" | "contain">("cover");
  const [repeat, setRepeat] = useState(true);
  const { busy, error, run } = useTask();

  const units = useMemo<Unit[]>(() => {
    if (!photos.length) return [];
    const fitted = photos.map((p) => single(fitPhoto(p, config.w, config.h, fit === "cover"), config.w, config.h));
    // Repeat the uploaded photos until the last sheet is full.
    const total = repeat ? Math.ceil(fitted.length / config.fill) * config.fill : fitted.length;
    return Array.from({ length: total }, (_, i) => fitted[i % fitted.length]);
  }, [photos, fit, repeat, config]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="card h-fit space-y-4">
        <Dropzone
          accept="image/*"
          multiple
          onFiles={(files) =>
            run("Opening photos…", async () => {
              const added = await Promise.all(files.map((f) => fileToCanvas(f)));
              setPhotos((list) => [...list, ...added]);
            })
          }
          title="Upload photos"
        />
        <Chips
          value={fit}
          onChange={setFit}
          options={[
            { value: "cover", label: "Fill (crop edges)" },
            { value: "contain", label: "Fit whole photo" },
          ]}
        />
        {config.fill > 1 && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="accent-brand" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} />
            Repeat photos to fill the sheet
          </label>
        )}
        <Notice busy={busy} error={error} />
        {photos.length > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span>{photos.length} photo(s) added</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setPhotos([])}>
              Clear all
            </button>
          </div>
        )}
      </div>
      <SheetOutput units={units} name="ayesha-csc-print" defaultPaper={config.paper} defaultMargin={config.margin} defaultGap={config.gap} />
    </div>
  );
}

export function JointPhoto() {
  const [people, setPeople] = useState<(HTMLCanvasElement | null)[]>([null, null]);
  const [crops, setCrops] = useState<(HTMLCanvasElement | null)[]>([null, null]);
  const [copies, setCopies] = useState(8);
  const [width, setWidth] = useState(50);
  const [height, setHeight] = useState(35);
  const { busy, error, run } = useTask();
  const half = { w: Math.round(((width / 2) * 300) / 25.4), h: Math.round((height * 300) / 25.4) };
  const set = (list: typeof people, i: number, value: HTMLCanvasElement | null) => list.map((v, n) => (n === i ? value : v));

  const joined = useMemo(() => {
    const [a, b] = crops;
    if (!a || !b) return null;
    const canvas = createCanvas(a.width + b.width, a.height);
    const ctx = context(canvas);
    ctx.drawImage(a, 0, 0);
    ctx.drawImage(b, a.width, 0, b.width, a.height);
    return canvas;
  }, [crops]);

  const units = useMemo<Unit[]>(() => (joined ? Array.from({ length: copies }, () => single(joined, width, height)) : []), [joined, copies, width, height]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="card grid grid-cols-3 gap-3">
          <NumberField label="Width (mm)" value={width} min={30} max={150} onChange={setWidth} />
          <NumberField label="Height (mm)" value={height} min={25} max={150} onChange={setHeight} />
          <NumberField label="Copies" value={copies} min={1} max={100} onChange={setCopies} />
        </div>
        <Notice busy={busy} error={error} />
        {[0, 1].map((i) => (
          <div key={i} className="card space-y-3">
            <h2 className="font-bold">
              Person {i + 1} {crops[i] && "✅"}
            </h2>
            <Dropzone
              accept="image/*"
              compact
              onFiles={([file]) =>
                run("Opening…", async () => {
                  const canvas = await fileToCanvas(file, 2000);
                  setPeople((list) => set(list, i, canvas));
                  setCrops((list) => set(list, i, null));
                })
              }
              title="Upload photo"
            />
            {people[i] && (
              <CropStage
                source={people[i]!}
                outWidth={half.w}
                outHeight={half.h}
                applyLabel={crops[i] ? "Update crop" : "Apply crop"}
                onRotate={(c) => setPeople((list) => set(list, i, c))}
                onApply={(c) => setCrops((list) => set(list, i, c))}
              />
            )}
          </div>
        ))}
      </div>
      <div>
        <SheetOutput units={units} name="ayesha-csc-joint-photo" />
      </div>
    </div>
  );
}
