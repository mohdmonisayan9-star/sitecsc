"use client";

import { useState } from "react";
import { download } from "@/lib/client/image";
import { krutiToUnicode, unicodeToKruti } from "@/lib/client/krutidev";
import { Chips } from "./ui";

export function FontConverter() {
  const [direction, setDirection] = useState<"u2k" | "k2u">("u2k");
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const output = direction === "u2k" ? unicodeToKruti(text) : krutiToUnicode(text);
  const krutiFont = { fontFamily: "'Kruti Dev 010', 'Kruti Dev', monospace" };

  return (
    <div className="space-y-4">
      <Chips
        value={direction}
        onChange={(d) => {
          setDirection(d);
          setText("");
        }}
        options={[
          { value: "u2k", label: "Unicode → Kruti Dev" },
          { value: "k2u", label: "Kruti Dev → Unicode" },
        ]}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <label className="card block">
          <span className="label">{direction === "u2k" ? "Unicode Hindi (Mangal)" : "Kruti Dev text"}</span>
          <textarea
            className="input h-72"
            style={direction === "k2u" ? krutiFont : undefined}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setCopied(false);
            }}
            placeholder={direction === "u2k" ? "यहाँ हिंदी लिखें या पेस्ट करें…" : "Paste Kruti Dev text here…"}
          />
        </label>
        <div className="card">
          <span className="label">{direction === "u2k" ? "Kruti Dev output" : "Unicode output"}</span>
          <textarea className="input h-72" style={direction === "u2k" ? krutiFont : undefined} value={output} readOnly />
          <div className="mt-3 flex gap-2">
            <button
              className="btn btn-primary"
              disabled={!output}
              onClick={async () => {
                await navigator.clipboard.writeText(output);
                setCopied(true);
              }}
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
            <button className="btn btn-ghost" disabled={!output} onClick={() => download(new Blob([output], { type: "text/plain;charset=utf-8" }), "converted.txt")}>
              Download .txt
            </button>
          </div>
        </div>
      </div>
      <p className="text-xs text-ink/55">
        Kruti Dev output looks like English letters unless the Kruti Dev 010 font is installed. Paste it into Word and select that font. Please proofread before printing.
      </p>
    </div>
  );
}
