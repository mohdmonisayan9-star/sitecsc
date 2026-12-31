"use client";

import Link from "next/link";
import { useState } from "react";
import { CATEGORIES, TOOLS, type Category } from "@/lib/tools";

export function ToolGrid() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "All">("All");
  const q = query.trim().toLowerCase();
  const list = TOOLS.filter(
    (t) => (category === "All" || t.category === category) && `${t.title} ${t.description}`.toLowerCase().includes(q),
  );

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {(["All", ...CATEGORIES] as const).map((c) => (
            <button key={c} onClick={() => setCategory(c)} className={`btn btn-sm ${category === c ? "btn-primary" : "btn-ghost"}`}>
              {c}
            </button>
          ))}
        </div>
        <input type="search" className="input md:max-w-xs" placeholder="Search tools… (e.g. passport, PDF)" aria-label="Search tools" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((t) => (
          <Link key={t.slug} href={`/tools/${t.slug}`} className="card tool-tile group flex flex-col gap-3 transition hover:-translate-y-1 hover:border-brand">
            <span data-category={t.category} className="tool-symbol flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl font-bold">{t.icon}</span>
            <span>
              <span className="block font-bold group-hover:text-brand">{t.title}</span>
              <span className="mt-1 block text-xs font-bold uppercase tracking-wider text-brand">{t.category}</span>
              <span className="mt-1 block text-sm text-ink/60">{t.description}</span>
            </span>
          </Link>
        ))}
      </div>
      {list.length === 0 && <p className="py-10 text-center text-ink/55">No tool matches “{query}”.</p>}
    </div>
  );
}
