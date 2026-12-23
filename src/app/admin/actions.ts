"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { enquiries, printJobs, questions, rates, settings, tests, updates } from "@/db/schema";
import { changePassword, checkPassword, createPassword, endSession, needsSetup, requireAdmin, startSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { DEFAULT_SETTINGS, type SettingKey } from "@/lib/settings";
import type { FormState } from "../actions";

const value = (form: FormData, key: string, max = 200) => String(form.get(key) ?? "").trim().slice(0, max);
const safeUrl = (url: string) => (/^https?:\/\//i.test(url) ? url : "");

export async function setupAction(_state: FormState, form: FormData): Promise<FormState> {
  if (!(await needsSetup())) return { message: "A password already exists. Reload the page to sign in." };
  const password = value(form, "password");
  if (password.length < 8) return { message: "Use at least 8 characters." };
  if (password !== value(form, "confirm")) return { message: "The two passwords do not match." };
  if (!(await createPassword(password))) return { message: "A password already exists. Reload the page." };
  await startSession();
  redirect("/admin");
}

export async function loginAction(_state: FormState, form: FormData): Promise<FormState> {
  if (!rateLimit(`login:${clientIp(await headers())}`, 8, 10 * 60_000)) {
    return { message: "Too many attempts. Wait 10 minutes and try again." };
  }
  if (!(await checkPassword(value(form, "password")))) return { message: "Wrong password." };
  await startSession();
  redirect("/admin");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin");
}

export async function passwordAction(_state: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  if (process.env.ADMIN_PASSWORD) return { message: "The password is set by the ADMIN_PASSWORD environment variable." };
  const password = value(form, "password");
  if (!(await checkPassword(value(form, "current")))) return { message: "Current password is wrong." };
  if (password.length < 8) return { message: "Use at least 8 characters." };
  await changePassword(password);
  await startSession();
  return { ok: true, message: "Password changed." };
}

export async function saveSettings(_state: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  for (const key of Object.keys(DEFAULT_SETTINGS) as SettingKey[]) {
    if (!form.has(key)) continue;
    let next = value(form, key, 300);
    if (["youtube", "instagram", "facebook", "whatsappChannel"].includes(key)) next = safeUrl(next);
    if (key === "shopName" && !next) next = DEFAULT_SETTINGS.shopName;
    await db.insert(settings).values({ key, value: next }).onConflictDoUpdate({ target: settings.key, set: { value: next } });
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved." };
}

export async function setJobStatus(id: number, status: "queued" | "printed" | "failed" | "cancelled") {
  await requireAdmin();
  if (!["queued", "printed", "failed", "cancelled"].includes(status)) return;
  await db.update(printJobs).set({ status }).where(eq(printJobs.id, Number(id)));
}

/** Atomically takes a queued job so two open tabs never print it twice. */
export async function claimJob(id: number) {
  await requireAdmin();
  const rows = await db
    .update(printJobs)
    .set({ status: "printing" })
    .where(and(eq(printJobs.id, Number(id)), eq(printJobs.status, "queued")))
    .returning({ id: printJobs.id });
  return rows.length > 0;
}

export async function togglePaid(id: number, paid: boolean) {
  await requireAdmin();
  await db.update(printJobs).set({ paid: paid ? 1 : 0 }).where(eq(printJobs.id, Number(id)));
}

export async function deleteJob(id: number) {
  await requireAdmin();
  await db.delete(printJobs).where(eq(printJobs.id, Number(id)));
}

export async function addUpdate(form: FormData) {
  await requireAdmin();
  const title = value(form, "title");
  if (!title) return;
  await db.insert(updates).values({
    title,
    category: value(form, "category", 30) || "Job",
    summary: value(form, "summary", 400),
    body: value(form, "body", 8000),
    link: safeUrl(value(form, "link", 500)),
    lastDate: value(form, "lastDate", 40),
  });
  revalidatePath("/", "layout");
}

export async function addTest(form: FormData) {
  await requireAdmin();
  const title = value(form, "title");
  // One question per line: question | option A | option B | option C | option D | correct number
  const rows = value(form, "questions", 30000)
    .split("\n")
    .map((line) => line.split("|").map((p) => p.trim()))
    .filter((p) => p.length >= 4)
    .map((p) => ({ question: p[0], options: p.slice(1, -1), answer: Number(p[p.length - 1]) - 1 }))
    .filter((q) => q.question && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
  if (!title || !rows.length) return;
  const [test] = await db
    .insert(tests)
    .values({ title, description: value(form, "description", 300), minutes: Math.min(180, Math.max(1, Number(form.get("minutes")) || 10)) })
    .returning();
  await db.insert(questions).values(rows.map((q) => ({ ...q, testId: test.id })));
  revalidatePath("/", "layout");
}

export async function addRate(form: FormData) {
  await requireAdmin();
  const name = value(form, "name");
  if (!name) return;
  await db.insert(rates).values({ name, category: value(form, "category", 60) || "Services", price: value(form, "price", 40) });
  revalidatePath("/", "layout");
}

export async function updateRate(form: FormData) {
  await requireAdmin();
  await db.update(rates).set({ price: value(form, "price", 40) }).where(eq(rates.id, Number(form.get("id"))));
  revalidatePath("/", "layout");
}

export async function deleteRow(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const table = { updates, tests, rates, enquiries }[value(form, "table") as "updates" | "tests" | "rates" | "enquiries"];
  if (!table || !Number.isInteger(id)) return;
  await db.delete(table).where(eq(table.id, id));
  revalidatePath("/", "layout");
}

export async function finishEnquiry(form: FormData) {
  await requireAdmin();
  await db.update(enquiries).set({ done: 1 }).where(eq(enquiries.id, Number(form.get("id"))));
  revalidatePath("/admin");
}
