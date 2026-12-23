import { randomInt } from "node:crypto";
import { and, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { printJobs } from "@/db/schema";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;
const fail = (error: string, status = 400) => Response.json({ error }, { status });

function sniff(data: Buffer) {
  if (data.subarray(0, 5).toString() === "%PDF-") return "application/pdf";
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if (data.subarray(0, 4).toString("hex") === "89504e47") return "image/png";
  if (data.subarray(0, 4).toString() === "RIFF" && data.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

const newCode = () => Array.from({ length: 7 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)]).join("");

export async function POST(request: Request) {
  if (!rateLimit(`upload:${clientIp(request.headers)}`, 15, 10 * 60_000)) return fail("Too many uploads. Please wait a few minutes.", 429);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES + 100_000) return fail("File is larger than 10 MB.", 413);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!form || !(file instanceof File) || !file.size) return fail("Please choose a file.");
  if (file.size > MAX_BYTES) return fail("File is larger than 10 MB.", 413);

  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  const phone = String(form.get("phone") ?? "").replace(/\D/g, "").slice(-10);
  if (!name) return fail("Please enter your name.");
  if (phone.length !== 10) return fail("Please enter a 10 digit mobile number.");

  const data = Buffer.from(await file.arrayBuffer());
  const mime = sniff(data);
  if (!mime) return fail("Only PDF, JPG, PNG or WebP files are accepted.");

  let pages = 1;
  if (mime === "application/pdf") {
    try {
      const { PDFDocument } = await import("pdf-lib");
      pages = (await PDFDocument.load(data)).getPageCount();
    } catch {
      return fail("This PDF is password protected or damaged. Please upload an unlocked copy.");
    }
    if (pages > 100) return fail("PDFs are limited to 100 pages.");
  }

  const shop = await getSettings();
  const day = 24 * 60 * 60 * 1000;
  // Remove customer files after 7 days.
  await db.update(printJobs).set({ data: null }).where(and(isNotNull(printJobs.data), lt(printJobs.createdAt, new Date(Date.now() - 7 * day))));
  const [waiting] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(printJobs)
    .where(inArray(printJobs.status, ["pending", "queued"]));
  if (waiting.count >= 200) return fail("The print queue is full. Please ask at the counter.", 503);

  const copies = Math.min(50, Math.max(1, Math.floor(Number(form.get("copies")) || 1)));
  const colorMode = form.get("colorMode") === "color" ? "color" : "bw";
  const sides = form.get("sides") === "double" ? "double" : "single";
  const paymentMode = form.get("paymentMode") === "upi" && shop.upiId ? "upi" : "cash";
  const rate = Number(colorMode === "color" ? shop.colorRate : shop.bwRate) || 0;
  const amount = Math.round(rate * pages * copies);
  const status = shop.requireApproval === "yes" || paymentMode === "upi" ? "pending" : "queued";

  const [job] = await db
    .insert(printJobs)
    .values({
      code: newCode(),
      customerName: name,
      phone,
      fileName: file.name.slice(0, 120),
      mime,
      size: file.size,
      pages,
      data,
      copies,
      colorMode,
      sides,
      note: String(form.get("note") ?? "").trim().slice(0, 300),
      amount,
      paymentMode,
      status,
    })
    .returning({ code: printJobs.code });

  return Response.json({ code: job.code, amount, pages, status, paymentMode });
}
