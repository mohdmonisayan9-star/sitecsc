import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { questions, tests } from "@/db/schema";
import { Page } from "@/components/Page";
import { ensureSeed } from "@/lib/settings";

export const metadata = { title: "Free Mock Tests" };

export default async function TestsPage() {
  await ensureSeed();
  const list = await db
    .select({ id: tests.id, title: tests.title, description: tests.description, minutes: tests.minutes, count: sql<number>`count(${questions.id})::int` })
    .from(tests)
    .leftJoin(questions, eq(questions.testId, tests.id))
    .groupBy(tests.id)
    .orderBy(desc(tests.id));

  return (
    <Page narrow title="Mock tests" intro="Practise with a timer and see your score immediately.">
      <div className="space-y-3">
        {list.map((t) => (
          <div key={t.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">{t.title}</h2>
              <p className="text-sm text-ink/65">{t.description}</p>
              <p className="mt-1 text-xs font-semibold text-brand">
                {t.count} questions · {t.minutes} minutes
              </p>
            </div>
            <Link href={`/mock-tests/${t.id}`} className="btn btn-primary">
              Start test
            </Link>
          </div>
        ))}
        {list.length === 0 && <p className="card text-ink/55">No tests published yet.</p>}
      </div>
    </Page>
  );
}
