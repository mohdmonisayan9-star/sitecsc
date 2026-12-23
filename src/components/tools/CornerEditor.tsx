"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Point } from "@/lib/client/image";

/** Four draggable corner dots over an image, with a magnifier while dragging. */
export function CornerEditor({ source, corners, onChange }: {
  source: HTMLCanvasElement;
  corners: Point[];
  onChange: (c: Point[]) => void;
}) {
  const view = useRef<HTMLCanvasElement>(null);
  const loupe = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const canvas = view.current!;
    canvas.width = source.width;
    canvas.height = source.height;
    canvas.getContext("2d")!.drawImage(source, 0, 0);
  }, [source]);

  useEffect(() => {
    if (active === null || !loupe.current) return;
    const ctx = loupe.current.getContext("2d")!;
    const size = Math.max(source.width, source.height) / 12;
    const p = corners[active];
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 140, 140);
    ctx.drawImage(source, p.x - size / 2, p.y - size / 2, size, size, 0, 0, 140, 140);
    ctx.strokeStyle = "#f2a20c";
    ctx.beginPath();
    ctx.moveTo(70, 50);
    ctx.lineTo(70, 90);
    ctx.moveTo(50, 70);
    ctx.lineTo(90, 70);
    ctx.stroke();
  }, [active, corners, source]);

  function move(e: PointerEvent<SVGSVGElement>) {
    if (active === null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(source.width, Math.max(0, ((e.clientX - rect.left) / rect.width) * source.width));
    const y = Math.min(source.height, Math.max(0, ((e.clientY - rect.top) / rect.height) * source.height));
    onChange(corners.map((c, i) => (i === active ? { x, y } : c)));
  }

  const r = Math.max(source.width, source.height) / 45;

  return (
    <div className="flex justify-center">
      <div className="relative inline-block max-w-full">
        <canvas ref={view} className="block max-h-[65vh] max-w-full rounded-lg" />
        <svg
          viewBox={`0 0 ${source.width} ${source.height}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full touch-none overflow-visible"
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * source.width;
            const y = ((e.clientY - rect.top) / rect.height) * source.height;
            const distances = corners.map((c) => Math.hypot(c.x - x, c.y - y));
            setActive(distances.indexOf(Math.min(...distances)));
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={move}
          onPointerUp={() => setActive(null)}
          onPointerCancel={() => setActive(null)}
        >
          <polygon
            points={corners.map((c) => `${c.x},${c.y}`).join(" ")}
            fill="rgba(11,107,99,0.15)"
            stroke="#f2a20c"
            strokeWidth={r / 5}
          />
          {corners.map((c, i) => (
            <circle key={i} cx={c.x} cy={c.y} r={r} fill={active === i ? "#f2a20c" : "#0b6b63"} stroke="#fff" strokeWidth={r / 4} />
          ))}
        </svg>
        {active !== null && (
          <canvas
            ref={loupe}
            width={140}
            height={140}
            className={`pointer-events-none absolute top-2 rounded-full border-4 border-white shadow-lg ${
              corners[active].x < source.width / 2 ? "right-2" : "left-2"
            }`}
          />
        )}
      </div>
    </div>
  );
}
