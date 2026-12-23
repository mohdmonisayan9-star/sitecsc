import { eq } from "drizzle-orm";
import { db } from "@/db";
import { printJobs } from "@/db/schema";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new Response("Not authorised", { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const [job] = await db.select().from(printJobs).where(eq(printJobs.id, id));
  if (!job?.data) return new Response("File no longer available", { status: 404 });
  return new Response(new Uint8Array(job.data), {
    headers: {
      "Content-Type": job.mime,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(job.fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
