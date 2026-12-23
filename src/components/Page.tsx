import type { ReactNode } from "react";

export function Page({ title, intro, children, narrow }: { title: string; intro?: string; children: ReactNode; narrow?: boolean }) {
  return (
    <div className={`mx-auto px-4 py-8 ${narrow ? "max-w-3xl" : "max-w-6xl"}`}>
      <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
      {intro && <p className="mt-2 max-w-2xl text-ink/65">{intro}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}
