import Link from "next/link";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { rates } from "@/db/schema";
import { Page } from "@/components/Page";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Services & Rates" };

export default async function RatesPage() {
  const shop = await getSettings();
  const list = await db.select().from(rates).orderBy(asc(rates.id));
  const groups = Object.entries(Object.groupBy(list, (r) => r.category));

  return (
    <Page title="Services & rates" intro="Government fees, where applicable, are charged separately. Please confirm the final amount at the counter.">
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 text-lg font-bold">Printing</h2>
          <ul className="divide-y divide-ink/10 text-sm">
            <li className="flex justify-between py-2">
              <span>Black &amp; white print (per page)</span>
              <b>₹{shop.bwRate}</b>
            </li>
            <li className="flex justify-between py-2">
              <span>Colour print (per page)</span>
              <b>₹{shop.colorRate}</b>
            </li>
          </ul>
        </section>
        {groups.map(([category, items]) => (
          <section key={category} className="card">
            <h2 className="mb-3 text-lg font-bold">{category}</h2>
            <ul className="divide-y divide-ink/10 text-sm">
              {items!.map((r) => (
                <li key={r.id} className="flex justify-between gap-4 py-2">
                  <span>{r.name}</span>
                  <b className="shrink-0">{r.price ? (/^\d+$/.test(r.price) ? `₹${r.price}` : r.price) : "Ask at counter"}</b>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <Link href="/contact" className="btn btn-primary mt-6">
        Request a service →
      </Link>
    </Page>
  );
}
