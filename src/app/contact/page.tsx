import { asc } from "drizzle-orm";
import { db } from "@/db";
import { rates } from "@/db/schema";
import { Page } from "@/components/Page";
import { socialLinks } from "@/components/SiteFooter";
import { getSettings } from "@/lib/settings";
import { EnquiryForm } from "./EnquiryForm";

export const metadata = { title: "Contact Us" };

export default async function ContactPage() {
  const shop = await getSettings();
  const services = await db.select({ name: rates.name }).from(rates).orderBy(asc(rates.id));
  return (
    <Page title="Contact & service request" intro="Tell us what you need and we will call you back.">
      <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
        <EnquiryForm services={services.map((s) => s.name)} />
        <div className="card h-fit space-y-2 text-sm">
          <h2 className="text-lg font-bold">{shop.shopName}</h2>
          {shop.address && <p>📍 {shop.address}</p>}
          {shop.phone && (
            <p>
              📞{" "}
              <a className="font-bold text-brand" href={`tel:${shop.phone}`}>
                {shop.phone}
              </a>
            </p>
          )}
          {shop.email && (
            <p>
              ✉️ <a href={`mailto:${shop.email}`}>{shop.email}</a>
            </p>
          )}
          <p>🕘 {shop.hours}</p>
          <div className="flex flex-wrap gap-2 pt-2">
            {socialLinks(shop).map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                {l.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </Page>
  );
}
