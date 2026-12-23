import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ToolHost } from "@/components/tools/ToolHost";
import { findTool, TOOLS } from "@/lib/tools";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tool = findTool((await params).slug);
  return tool ? { title: tool.title, description: tool.description } : {};
}

export default async function ToolPage({ params }: Props) {
  const tool = findTool((await params).slug);
  if (!tool) notFound();
  const related = TOOLS.filter((t) => t.category === tool.category && t.slug !== tool.slug).slice(0, 5);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 print:p-0">
      <div className="mb-5 print:hidden">
        <p className="text-xs text-ink/55">
          <Link href="/" className="hover:text-brand">
            Home
          </Link>{" "}
          /{" "}
          <Link href="/tools" className="hover:text-brand">
            Tools
          </Link>{" "}
          / {tool.title}
        </p>
        <h1 className="mt-2 text-2xl font-extrabold md:text-3xl">
          {tool.icon} {tool.title} <span className="text-base font-semibold text-brand">{tool.hindi}</span>
        </h1>
        <p className="mt-1 text-ink/65">{tool.description}</p>
      </div>
      <ToolHost slug={tool.slug} />
      <div className="mt-10 flex flex-wrap items-center gap-2 text-sm print:hidden">
        <span className="font-bold">Related:</span>
        {related.map((t) => (
          <Link key={t.slug} href={`/tools/${t.slug}`} className="btn btn-ghost btn-sm">
            {t.title}
          </Link>
        ))}
      </div>
    </div>
  );
}
