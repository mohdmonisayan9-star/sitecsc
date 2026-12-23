"use server";

import { headers } from "next/headers";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { enquiries, questions } from "@/db/schema";
import { clientIp, rateLimit } from "@/lib/rateLimit";

export type FormState = { ok?: boolean; message?: string };

export async function submitEnquiry(_state: FormState, form: FormData): Promise<FormState> {
  if (!rateLimit(`enquiry:${clientIp(await headers())}`, 5, 10 * 60_000)) {
    return { message: "Too many requests. Please try again later." };
  }
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  const phone = String(form.get("phone") ?? "").replace(/\D/g, "").slice(-10);
  if (!name || phone.length !== 10) return { message: "Please enter your name and a 10 digit mobile number." };
  await db.insert(enquiries).values({
    name,
    phone,
    service: String(form.get("service") ?? "").slice(0, 100),
    message: String(form.get("message") ?? "").trim().slice(0, 1000),
  });
  return { ok: true, message: "Thank you! We will contact you soon." };
}

export async function gradeTest(testId: number, answers: (number | null)[]) {
  const rows = await db.select().from(questions).where(eq(questions.testId, Number(testId))).orderBy(asc(questions.id));
  const correct = rows.map((q) => q.answer);
  const score = correct.filter((answer, i) => answers[i] === answer).length;
  return { score, total: rows.length, correct };
}
