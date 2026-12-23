import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { updates } from "@/db/schema";
import { Page } from "@/components/Page";
import { ensureSeed } from "@/lib/settings";

export const metadata = { title: "Job Updates, Results & Schemes" };

const CATEGORIES = ["Job", "Result", "Admit Card", "Scheme", "Guide"];

export default async function UpdatesPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  await ensureSeed();
  const { category } = await searchParams;
  const active = CATEGORIES.find((c) => c === category);
  const list = await db
    .select()
    .from(updates)
    .where(active ? eq(updates.category, active) : undefined)
    .orderBy(desc(updates.id))
    .limit(100);

  return (
    <Page narrow title="Job updates & guides" intro="Always confirm dates and eligibility on the official website before applying.">
      <div className="mb-5 flex flex-wrap gap-2">
        {["All", ...CATEGORIES].map((c) => (
          <Link key={c} href={c === "All" ? "/updates" : `/updates?category=${encodeURIComponent(c)}`} className={`btn btn-sm ${(active ?? "All") === c ? "btn-primary" : "btn-ghost"}`}>
            {c}
          </Link>
        ))}
      </div>
      <div className="space-y-3">
        {list.map((u) => (
          <Link key={u.id} href={`/updates/${u.id}`} className="card block hover:border-brand">
            <p className="text-xs font-semibold text-ink/55">
              <span className="mr-2 rounded bg-marigold/20 px-1.5 py-0.5 text-ink">{u.category}</span>
              {u.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
              {u.lastDate && <span className="ml-2 text-red-600">Last date: {u.lastDate}</span>}
            </p>
            <h2 className="mt-2 text-lg font-bold">{u.title}</h2>
            <p className="text-sm text-ink/65">{u.summary}</p>
          </Link>
        ))}
        {list.length === 0 && <p className="card text-ink/55">Nothing in this category yet.</p>}
      </div>
    </Page>
  );
}
