import { eq } from "drizzle-orm";
import { db } from "@/db";
import { printJobs } from "@/db/schema";
import { clientIp, rateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  if (!rateLimit(`track:${clientIp(request.headers)}`, 120, 10 * 60_000)) {
    return Response.json({ error: "Too many requests." }, { status: 429 });
  }
  const { code } = await params;
  const [job] = await db
    .select({ status: printJobs.status, amount: printJobs.amount, paid: printJobs.paid, pages: printJobs.pages, copies: printJobs.copies })
    .from(printJobs)
    .where(eq(printJobs.code, code.toUpperCase().slice(0, 12)));
  if (!job) return Response.json({ error: "No job found with this code." }, { status: 404 });
  return Response.json(job);
}
