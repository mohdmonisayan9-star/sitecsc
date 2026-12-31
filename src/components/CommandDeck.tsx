"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TOOLS } from "@/lib/tools";
import { setHandoff } from "@/lib/client/handoff";

const IMAGE = ["passport-photo", "document-crop", "photo-resize", "remove-background", "image-compressor"];
const BY_TYPE: Record<string, string[]> = {
  "application/pdf": ["merge-pdf", "pdf-to-jpg", "delete-pdf-pages", "document-crop"],
  "image/jpeg": [...IMAGE, "jpg-to-pdf", "jpg-to-png"],
  "image/png": [...IMAGE, "png-to-pdf", "png-to-jpg"],
  "image/webp": IMAGE,
};

export function CommandDeck() {
  const [files, setFiles] = useState<File[]>([]);
  const [preview, setPreview] = useState("");
  const [query, setQuery] = useState("");
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);

  function take(list: File[]) {
    if (!list.length) return;
    const good = list.filter((f) => f.type === list[0].type && BY_TYPE[f.type]);
    setError(good.length === list.length ? "" : "Use JPG, PNG, WebP or PDF files, one type at a time.");
    setFiles(good);
    setQuery("");
  }

  useEffect(() => {
    if (!files[0]?.type.startsWith("image/")) return setPreview("");
    const url = URL.createObjectURL(files[0]);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [files]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName);
      if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && e.key === "k")) {
        e.preventDefault();
        search.current?.focus();
      }
    };
    const paste = (e: ClipboardEvent) => take(Array.from(e.clipboardData?.files ?? []));
    window.addEventListener("keydown", key);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("paste", paste);
    };
  }, []);

  const q = query.trim().toLowerCase();
  const shown = q
    ? TOOLS.filter((t) => (t.title + " " + t.description).toLowerCase().includes(q)).slice(0, 6)
    : files.length
      ? BY_TYPE[files[0].type].map((s) => TOOLS.find((t) => t.slug === s)!)
      : TOOLS.filter((t) => t.popular).slice(0, 6);

  return (
    <div className="deck">
      <input
        ref={search}
        className="deck-search"
        aria-label="Search tools"
        placeholder="Search tools (press / )"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <button
        type="button"
        className={`deck-drop ${over ? "is-over" : ""}`}
        onClick={() => picker.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(Array.from(e.dataTransfer.files)); }}
      >
        {preview ? (
          <span className="deck-sheet">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Your file" />
          </span>
        ) : (
          <span className="text-5xl">{files.length ? "📕" : "📥"}</span>
        )}
        <b>{files.length ? (files.length > 1 ? `${files.length} files ready` : files[0].name) : "Drop, paste or tap to add a file"}</b>
        <small>{files.length ? "Now pick what to do with it" : "Photo or PDF. It stays on your device."}</small>
      </button>
      <input
        ref={picker}
        type="file"
        hidden
        multiple
        accept={Object.keys(BY_TYPE).join(",")}
        onChange={(e) => { take(Array.from(e.target.files ?? [])); e.target.value = ""; }}
      />
      {error && <p role="alert" className="text-sm font-semibold text-[#ffd400]">{error}</p>}
      <div className="deck-tools">
        {shown.map((t) => (
          <Link key={t.slug} href={`/tools/${t.slug}`} onClick={() => files.length && setHandoff(t.slug, files)}>
            <span aria-hidden>{t.icon}</span>
            {t.title}
          </Link>
        ))}
        {!shown.length && <p className="text-sm text-white/70">No tool matches. Try “PDF” or “photo”.</p>}
      </div>
    </div>
  );
}
