import Link from "next/link";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { updates } from "@/db/schema";
import { FAQ } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { TOOLS } from "@/lib/tools";
import { socialLinks } from "@/components/SiteFooter";
import { ToolGrid } from "@/components/ToolGrid";

export default async function Home() {
  const shop = await getSettings();
  const latest = await db.select().from(updates).orderBy(desc(updates.id)).limit(3);
  const links = socialLinks(shop);

  return (
    <>
      {links.length > 0 && (
        <div className="bg-ink px-4 py-2 text-center text-xs text-white">
          Follow us for updates:{" "}
          {links.map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="ml-3 font-bold text-marigold">
              {l.label}
            </a>
          ))}
        </div>
      )}

      <section className="border-b border-ink/10 bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-[1.3fr_1fr] md:py-20">
          <div>
            <p className="text-sm font-bold text-brand">{shop.shopName} · आपका अपना सेवा केंद्र</p>
            <h1 className="mt-3 text-4xl leading-[1.05] font-extrabold tracking-tight md:text-6xl">
              Smart print &amp; online service tools, <span className="text-brand">all at one counter.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-ink/65">
              Straighten documents, make passport photos, work with PDFs and prepare A4 print sheets. Send files to our counter from your own phone.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/tools/document-crop" className="btn btn-primary !px-6 !py-3">
                📐 Crop a document
              </Link>
              <Link href="/tools/passport-photo" className="btn btn-ghost !px-6 !py-3">
                🪪 Make passport photos
              </Link>
              <Link href="/quick-print" className="btn btn-accent !px-6 !py-3">
                📲 Send for print
              </Link>
            </div>
          </div>
          {/* Illustration: an A4 photo sheet with crop marks */}
          <div aria-hidden className="crop-marks mx-auto w-full max-w-xs p-7">
            <div className="aspect-[210/297] rotate-2 rounded-sm border border-ink/10 bg-white p-4 shadow-2xl">
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 8 }, (_, i) => (
                  <div key={i} className="relative aspect-[35/45] overflow-hidden border border-ink/20 bg-[#cfe6f7]">
                    <span className="absolute top-[18%] left-1/2 h-[34%] w-[46%] -translate-x-1/2 rounded-full bg-[#c98f6b]" />
                    <span className="absolute -bottom-[12%] left-1/2 h-[48%] w-[82%] -translate-x-1/2 rounded-t-full bg-brand" />
                  </div>
                ))}
              </div>
              <div className="mt-5 space-y-3">
                {[0, 1].map((i) => (
                  <div key={i} className="mx-auto flex aspect-[85.6/54] w-3/5 gap-2 rounded-md border border-ink/20 p-2">
                    <span className="w-1/4 rounded-sm bg-ink/15" />
                    <span className="flex-1 space-y-1.5 pt-1">
                      <span className="block h-1.5 w-4/5 rounded bg-marigold" />
                      <span className="block h-1.5 w-full rounded bg-ink/15" />
                      <span className="block h-1.5 w-2/3 rounded bg-ink/15" />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-2xl font-extrabold md:text-3xl">All-in-one tools — {TOOLS.length} free tools</h2>
        <p className="mt-1 mb-6 text-ink/65">Pick a tool, check the preview, then download or print. No login needed.</p>
        <ToolGrid />
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-4 md:grid-cols-2">
        <div className="rounded-2xl bg-brand p-7 text-white">
          <h2 className="text-2xl font-extrabold">Scan, upload, collect your print</h2>
          <p className="mt-2 text-white/80">No need to share files on WhatsApp. Upload from your phone and give us the job code at the counter.</p>
          <ol className="mt-4 space-y-1 text-sm">
            <li>1. Scan the shop QR or open “Send for print”</li>
            <li>
              2. Choose file, copies and colour — B/W ₹{shop.bwRate}, Colour ₹{shop.colorRate} per page
            </li>
            <li>3. Pay{shop.upiId ? " by UPI or cash" : " at the counter"} and collect</li>
          </ol>
          <Link href="/quick-print" className="btn btn-accent mt-5">
            Send a file now →
          </Link>
        </div>
        <div className="card !p-7">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-extrabold">Latest updates</h2>
            <Link href="/updates" className="text-sm font-bold text-brand">
              View all →
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-ink/10">
            {latest.map((u) => (
              <li key={u.id}>
                <Link href={`/updates/${u.id}`} className="block py-3 hover:text-brand">
                  <span className="mr-2 rounded bg-marigold/20 px-1.5 py-0.5 text-xs font-bold">{u.category}</span>
                  <span className="text-sm font-semibold">{u.title}</span>
                </Link>
              </li>
            ))}
            {latest.length === 0 && <li className="py-3 text-sm text-ink/55">No updates yet.</li>}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pt-14">
        <h2 className="mb-4 text-2xl font-extrabold">Common questions</h2>
        <div className="space-y-2">
          {FAQ.slice(0, 5).map(([q, a]) => (
            <details key={q} className="card !p-4">
              <summary className="cursor-pointer font-bold">{q}</summary>
              <p className="mt-2 text-sm text-ink/70">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
