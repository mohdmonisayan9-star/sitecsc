import { desc } from "drizzle-orm";
import { db } from "@/db";
import { printJobs } from "@/db/schema";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: "Please sign in again." }, { status: 401 });
  const jobs = await db
    .select({
      id: printJobs.id,
      code: printJobs.code,
      customerName: printJobs.customerName,
      phone: printJobs.phone,
      fileName: printJobs.fileName,
      mime: printJobs.mime,
      pages: printJobs.pages,
      copies: printJobs.copies,
      colorMode: printJobs.colorMode,
      sides: printJobs.sides,
      note: printJobs.note,
      amount: printJobs.amount,
      paymentMode: printJobs.paymentMode,
      paid: printJobs.paid,
      status: printJobs.status,
      createdAt: printJobs.createdAt,
    })
    .from(printJobs)
    .orderBy(desc(printJobs.id))
    .limit(100);
  return Response.json(jobs);
}
