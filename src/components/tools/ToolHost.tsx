"use client";

import dynamic from "next/dynamic";

// The tools rely on canvas and other browser APIs, so they are rendered on the client only.
export const ToolHost = dynamic(() => import("./ToolRenderer").then((m) => m.ToolRenderer), {
  ssr: false,
  loading: () => <p className="card text-center text-ink/55">Loading tool…</p>,
});
