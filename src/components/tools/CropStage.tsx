"use client";

import { useEffect, useRef, useState } from "react";
import { context, createCanvas, rotate90 } from "@/lib/client/image";
import { Slider } from "./ui";

export type CropView = { zoom: number; x: number; y: number };

function draw(target: HTMLCanvasElement, source: HTMLCanvasElement, view: CropView) {
  const ctx = context(target);
  const cover = Math.max(target.width / source.width, target.height / source.height) * view.zoom;
  const w = source.width * cover;
  const h = source.height * cover;
  // x and y run from -1 to 1 across the hidden part of the image.
  const left = (target.width - w) / 2 + (view.x * (w - target.width)) / 2;
  const top = (target.height - h) / 2 + (view.y * (h - target.height)) / 2;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, target.width, target.height);
  ctx.drawImage(source, left, top, w, h);
}

/**
 * Fixed-shape crop frame: drag to position, zoom with the slider.
 * Calls onApply with a canvas of exactly outWidth × outHeight pixels.
 */
export function CropStage({ source, outWidth, outHeight, applyLabel = "Apply crop", onApply, onRotate }: {
  source: HTMLCanvasElement;
  outWidth: number;
  outHeight: number;
  applyLabel?: string;
  onApply: (canvas: HTMLCanvasElement) => void;
  onRotate: (rotated: HTMLCanvasElement) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<CropView>({ zoom: 1, x: 0, y: 0 });
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const aspect = outWidth / outHeight;
  const previewW = Math.round(aspect >= 1 ? 640 : 640 * aspect);
  const previewH = Math.round(previewW / aspect);

  useEffect(() => {
    draw(ref.current!, source, view);
  }, [source, view, previewW, previewH]);

  const clamp = (n: number) => Math.min(1, Math.max(-1, n));

  return (
    <div className="space-y-3">
      <div className="flex justify-center">
        <div className="relative inline-block max-w-full">
          <canvas
            ref={ref}
            width={previewW}
            height={previewH}
            className="block max-h-[55vh] max-w-full cursor-move touch-none rounded-lg border border-ink/20"
            onPointerDown={(e) => {
              drag.current = { px: e.clientX, py: e.clientY, x: view.x, y: view.y };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const start = drag.current;
              if (!start) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const cover = Math.max(rect.width / source.width, rect.height / source.height) * view.zoom;
              const spareX = Math.max(1, (source.width * cover - rect.width) / 2);
              const spareY = Math.max(1, (source.height * cover - rect.height) / 2);
              setView((v) => ({ ...v, x: clamp(start.x + (e.clientX - start.px) / spareX), y: clamp(start.y + (e.clientY - start.py) / spareY) }));
            }}
            onPointerUp={() => (drag.current = null)}
          />
          {/* face guide for portrait crops */}
          {aspect < 1 && (
            <div className="pointer-events-none absolute top-[14%] left-[24%] h-[58%] w-[52%] rounded-[50%] border-2 border-dashed border-white/80" />
          )}
        </div>
      </div>
      <Slider label="Zoom" min={1} max={4} step={0.01} value={view.zoom} onChange={(zoom) => setView((v) => ({ ...v, zoom }))} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setView({ zoom: 1, x: 0, y: 0 });
            onRotate(rotate90(source));
          }}
        >
          ↻ Rotate
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            const out = createCanvas(outWidth, outHeight);
            draw(out, source, view);
            onApply(out);
          }}
        >
          ✓ {applyLabel}
        </button>
      </div>
    </div>
  );
}
