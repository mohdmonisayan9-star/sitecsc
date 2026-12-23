import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { questions, tests } from "@/db/schema";
import { Page } from "@/components/Page";
import { TestRunner } from "./TestRunner";

export default async function TestPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) notFound();
  const [test] = await db.select().from(tests).where(eq(tests.id, id));
  if (!test) notFound();
  // Answers stay on the server until the test is submitted.
  const list = await db
    .select({ id: questions.id, question: questions.question, options: questions.options })
    .from(questions)
    .where(eq(questions.testId, id))
    .orderBy(asc(questions.id));

  return (
    <Page narrow title={test.title} intro={test.description}>
      <TestRunner testId={test.id} minutes={test.minutes} questions={list} />
    </Page>
  );
}
