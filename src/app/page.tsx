import Link from "next/link";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { updates } from "@/db/schema";
import { FAQ } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { TOOLS } from "@/lib/tools";
import { socialLinks } from "@/components/SiteFooter";
import { CommandDeck } from "@/components/CommandDeck";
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

      <section className="studio-hero text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-5 py-14 md:grid-cols-[1.12fr_1fr] md:gap-10 md:py-20">
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold tracking-wider text-[#d6f993]">
              <span className="h-2 w-2 rounded-full bg-[#c5f36b]" /> {shop.shopName} · DIGITAL STUDIO
            </p>
            <h1 className="mt-6 text-4xl leading-[1.03] font-extrabold tracking-tight sm:text-5xl lg:text-7xl">
              Drop it in. Print it out.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-white/80 md:text-lg">
              Crop scans, create photo sheets, edit PDFs and prepare prints from one beautifully simple workspace.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/tools" className="btn btn-accent !px-6 !py-3">Explore all tools <span aria-hidden>→</span></Link>
              <Link href="/quick-print" className="btn !border !border-white/30 !bg-white/10 !px-6 !py-3 !text-white hover:!bg-white/20">Send for print</Link>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-white/70">
              <span>✓ {TOOLS.length} useful tools</span><span>✓ A4 print layouts</span><span>✓ No login for tools</span>
            </div>
          </div>
          <CommandDeck />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <p className="section-kicker mb-2">Tool library</p>
        <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">Explore the tool library</h2>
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
