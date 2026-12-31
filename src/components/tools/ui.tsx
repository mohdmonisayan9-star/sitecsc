"use client";

import { takeHandoff } from "@/lib/client/handoff";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function Dropzone({
  accept,
  multiple,
  onFiles,
  title = "Click to upload or drag and drop",
  hint = "JPG, PNG or WebP",
  compact,
}: {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  title?: string;
  hint?: string;
  compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };
  useEffect(() => {
    const files = takeHandoff();
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
    // Runs once, when the tool opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <button
      type="button"
      onClick={() => input.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files);
      }}
      className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition ${
        compact ? "px-4 py-4" : "px-6 py-14"
      } ${over ? "border-brand bg-brand/10" : "border-brand/35 bg-brand/5 hover:bg-brand/10"}`}
    >
      <span className={compact ? "text-xl" : "text-4xl"}>⬆️</span>
      <span className="mt-2 font-semibold text-ink">{title}</span>
      <span className="mt-1 text-xs text-ink/55">{hint}</span>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
    </button>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function NumberField({ label, value, onChange, min = 0, max = 10000, step = 1 }: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        className="input"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || min)))}
      />
    </Field>
  );
}

export function Slider({ label, value, onChange, min, max, step = 1 }: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <label className="block">
      <span className="label flex justify-between">
        <span>{label}</span>
        <span>{Math.round(value * 100) / 100}</span>
      </span>
      <input type="range" className="w-full accent-brand" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function Chips<T extends string>({ value, options, onChange }: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`btn btn-sm ${value === o.value ? "btn-primary" : "btn-ghost"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Notice({ error, busy }: { error?: string; busy?: string }) {
  return (
    <>
      {busy && (
        <p role="status" className="rounded-lg bg-marigold/15 px-3 py-2 text-sm font-medium">
          ⏳ {busy}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </>
  );
}

/** Runs an async action while tracking a busy label and any error. */
export function useTask() {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function run(label: string, action: () => Promise<void>) {
    setBusy(label);
    setError("");
    // Let the browser paint the message before heavy canvas work.
    await new Promise((r) => setTimeout(r, 30));
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy("");
    }
  }
  return { busy, error, run };
}

export const uid = () => Math.random().toString(36).slice(2, 10);
