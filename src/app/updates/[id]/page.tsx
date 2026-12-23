import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { updates } from "@/db/schema";
import { Page } from "@/components/Page";

export default async function UpdatePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) notFound();
  const [update] = await db.select().from(updates).where(eq(updates.id, id));
  if (!update) notFound();

  return (
    <Page narrow title={update.title} intro={update.summary}>
      <article className="card space-y-4">
        <p className="text-sm font-semibold">
          <span className="mr-2 rounded bg-marigold/20 px-1.5 py-0.5">{update.category}</span>
          {update.lastDate && <span className="text-red-600">Last date: {update.lastDate}</span>}
        </p>
        {update.body && <p className="whitespace-pre-wrap">{update.body}</p>}
        {update.link && (
          <a href={update.link} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            Open official website ↗
          </a>
        )}
        <p className="text-sm text-ink/55">
          Need help filling the form?{" "}
          <Link href="/contact" className="font-bold text-brand">
            Contact us
          </Link>
          .
        </p>
      </article>
    </Page>
  );
}
