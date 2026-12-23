"use client";

import { useMemo, useState } from "react";
import { adjust, context, createCanvas, fileToCanvas, flatten } from "@/lib/client/image";
import { removePersonBackground, removePlainBackground } from "@/lib/client/segment";
import { single, type Unit } from "@/lib/client/sheet";
import { CropStage } from "./CropStage";
import { SheetOutput } from "./SheetOutput";
import { Chips, Dropzone, Field, Notice, NumberField, Slider, uid, useTask } from "./ui";

const SIZES = {
  passport: { label: "35 × 45 mm", w: 35, h: 45 },
  six: { label: "6 per row (32 × 41.14)", w: 32, h: 41.14 },
  inch: { label: "2 × 2 inch", w: 50.8, h: 50.8 },
  pan: { label: "PAN 25 × 35 mm", w: 25, h: 35 },
  stamp: { label: "Stamp 20 × 25 mm", w: 20, h: 25 },
  custom: { label: "Custom", w: 35, h: 45 },
};
type SizeKey = keyof typeof SIZES;

type Item = {
  id: string;
  source: HTMLCanvasElement;
  cropped: HTMLCanvasElement | null;
  cutout: HTMLCanvasElement | null;
  w: number;
  h: number;
  copies: number;
  background: string;
  brightness: number;
  contrast: number;
  name: string;
  date: string;
};

function compose(item: Item, caption: boolean) {
  const base = item.cutout ? flatten(item.cutout, item.background) : item.cropped!;
  const toned = adjust(base, item.brightness, item.contrast);
  if (!caption || (!item.name && !item.date)) return toned;
  const canvas = createCanvas(toned.width, toned.height);
  const ctx = context(canvas);
  ctx.drawImage(toned, 0, 0);
  const strip = canvas.height * 0.17;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, canvas.height - strip, canvas.width, strip);
  ctx.fillStyle = "#000";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = [item.name.toUpperCase(), item.date && (item.date.includes("-") ? item.date.split("-").reverse().join("-") : item.date)].filter(Boolean);
  lines.forEach((line, i) => {
    const size = strip / 2.6;
    ctx.font = `bold ${size}px Arial, sans-serif`;
    ctx.fillText(line, canvas.width / 2, canvas.height - strip + (strip / lines.length) * (i + 0.5), canvas.width * 0.94);
  });
  return canvas;
}

export function PassportStudio({ notary = false }: { notary?: boolean }) {
  const [sizeKey, setSizeKey] = useState<SizeKey>(notary ? "passport" : "six");
  const [custom, setCustom] = useState({ w: 35, h: 45 });
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState("");
  const [method, setMethod] = useState<"ai" | "plain">("ai");
  const [tolerance, setTolerance] = useState(45);
  const [cropping, setCropping] = useState(false);
  const { busy, error, run } = useTask();

  const size = sizeKey === "custom" ? custom : SIZES[sizeKey];
  const item = items.find((i) => i.id === selected);
  const patch = (id: string, change: Partial<Item>) => setItems((list) => list.map((i) => (i.id === id ? { ...i, ...change } : i)));
  const px = (mm: number) => Math.round((mm / 25.4) * 300);

  function addFiles(files: File[]) {
    run("Opening photos…", async () => {
      const added: Item[] = [];
      for (const file of files) {
        added.push({
          id: uid(),
          source: await fileToCanvas(file, 2400),
          cropped: null,
          cutout: null,
          w: size.w,
          h: size.h,
          copies: sizeKey === "six" ? 6 : 8,
          background: "#ffffff",
          brightness: 100,
          contrast: 100,
          name: "",
          date: notary ? new Date().toISOString().slice(0, 10) : "",
        });
      }
      setItems((list) => [...list, ...added]);
      setSelected(added[0].id);
      setCropping(true);
    });
  }

  const units = useMemo<Unit[]>(
    () =>
      items
        .filter((i) => i.cropped)
        .flatMap((i) => {
          const canvas = compose(i, notary);
          return Array.from({ length: i.copies }, () => single(canvas, i.w, i.h));
        }),
    [items, notary],
  );

  const preview = useMemo(() => (item?.cropped ? compose(item, notary).toDataURL("image/jpeg", 0.9) : ""), [item, notary]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="card space-y-4">
          <div>
            <span className="label">1. Photo size</span>
            <Chips<SizeKey>
              value={sizeKey}
              onChange={(k) => {
                setSizeKey(k);
                if (item) setCropping(true);
              }}
              options={Object.entries(SIZES).map(([value, s]) => ({ value: value as SizeKey, label: s.label }))}
            />
          </div>
          {sizeKey === "custom" && (
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Width (mm)" value={custom.w} min={10} max={200} onChange={(w) => setCustom((c) => ({ ...c, w }))} />
              <NumberField label="Height (mm)" value={custom.h} min={10} max={280} onChange={(h) => setCustom((c) => ({ ...c, h }))} />
            </div>
          )}
          <Dropzone accept="image/*" multiple compact={items.length > 0} onFiles={addFiles} title="2. Upload customer photos" hint="You can select several photos at once" />
          <Notice busy={busy} error={error} />
          {items.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {items.map((i, n) => (
                <button
                  key={i.id}
                  className={`btn btn-sm ${i.id === selected ? "btn-primary" : "btn-ghost"}`}
                  onClick={() => {
                    setSelected(i.id);
                    setCropping(!i.cropped);
                  }}
                >
                  Photo {n + 1}
                  {i.cropped ? ` × ${i.copies}` : " ⚠️"}
                </button>
              ))}
            </div>
          )}
        </div>

        {item && (
          <div className="card space-y-4">
            {cropping || !item.cropped ? (
              <>
                <p className="text-sm text-ink/65">Drag and zoom until the face sits inside the guide.</p>
                <CropStage
                  key={item.id}
                  source={item.source}
                  outWidth={px(size.w)}
                  outHeight={px(size.h)}
                  onRotate={(source) => patch(item.id, { source })}
                  onApply={(cropped) => {
                    patch(item.id, { cropped, cutout: null, w: size.w, h: size.h });
                    setCropping(false);
                  }}
                />
              </>
            ) : (
              <>
                <div className="flex flex-col gap-4 sm:flex-row">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="Cropped photo" className="checker h-52 self-center rounded-lg border border-ink/15" />
                  <div className="flex-1 space-y-3">
                    <NumberField label="Copies" value={item.copies} min={1} max={200} onChange={(copies) => patch(item.id, { copies })} />
                    <Slider label="Brightness %" min={70} max={140} value={item.brightness} onChange={(brightness) => patch(item.id, { brightness })} />
                    <Slider label="Contrast %" min={70} max={150} value={item.contrast} onChange={(contrast) => patch(item.id, { contrast })} />
                  </div>
                </div>

                <div className="space-y-2 rounded-xl bg-paper p-3">
                  <span className="label">Change background</span>
                  <Chips
                    value={method}
                    onChange={setMethod}
                    options={[
                      { value: "ai", label: "AI (person)" },
                      { value: "plain", label: "Plain wall" },
                    ]}
                  />
                  {method === "plain" && <Slider label="Strength" min={10} max={120} value={tolerance} onChange={setTolerance} />}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={!!busy}
                      onClick={() =>
                        run(method === "ai" ? "Removing background (first time downloads the AI model)…" : "Removing background…", async () => {
                          const cutout = method === "ai" ? await removePersonBackground(item.cropped!) : removePlainBackground(item.cropped!, tolerance);
                          patch(item.id, { cutout });
                        })
                      }
                    >
                      Remove background
                    </button>
                    {item.cutout && (
                      <>
                        {["#ffffff", "#bfe0f5", "#2f6fd1", "#d92d20"].map((c) => (
                          <button
                            key={c}
                            aria-label={`Background ${c}`}
                            onClick={() => patch(item.id, { background: c })}
                            className={`h-7 w-7 rounded-full border-2 ${item.background === c ? "border-marigold" : "border-ink/20"}`}
                            style={{ background: c }}
                          />
                        ))}
                        <input type="color" aria-label="Custom background" value={item.background} onChange={(e) => patch(item.id, { background: e.target.value })} />
                        <button className="btn btn-ghost btn-sm" onClick={() => patch(item.id, { cutout: null })}>
                          Undo
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {notary && (
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Name on photo">
                      <input className="input" value={item.name} maxLength={40} onChange={(e) => patch(item.id, { name: e.target.value })} />
                    </Field>
                    <Field label="Date">
                      <input type="date" className="input" value={item.date} onChange={(e) => patch(item.id, { date: e.target.value })} />
                    </Field>
                  </div>
                )}

                <div className="flex gap-3">
                  <button className="btn btn-ghost" onClick={() => setCropping(true)}>
                    ✂️ Crop again
                  </button>
                  <button
                    className="text-sm font-semibold text-red-600"
                    onClick={() => {
                      setItems((list) => list.filter((i) => i.id !== item.id));
                      setSelected("");
                    }}
                  >
                    Remove photo
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
      <div>
        <SheetOutput units={units} name="ayesha-csc-photos" />
      </div>
    </div>
  );
}
