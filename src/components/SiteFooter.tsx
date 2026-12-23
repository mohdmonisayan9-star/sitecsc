import Link from "next/link";
import type { ShopSettings } from "@/lib/settings";
import { Logo } from "./Logo";

export function socialLinks(shop: ShopSettings) {
  const number = shop.whatsapp.replace(/\D/g, "");
  return [
    { label: "WhatsApp", href: number ? `https://wa.me/${number.length === 10 ? `91${number}` : number}` : "" },
    { label: "WhatsApp Channel", href: shop.whatsappChannel },
    { label: "YouTube", href: shop.youtube },
    { label: "Instagram", href: shop.instagram },
    { label: "Facebook", href: shop.facebook },
  ].filter((l) => l.href);
}

export function SiteFooter({ shop }: { shop: ShopSettings }) {
  const links = socialLinks(shop);
  return (
    <footer className="mt-16 bg-ink text-white print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo name={shop.shopName} light />
          <p className="mt-3 max-w-md text-sm text-white/65">{shop.tagline}</p>
          <p className="mt-3 text-sm text-white/65">
            {shop.address && <span className="block">📍 {shop.address}</span>}
            {shop.phone && <span className="block">📞 {shop.phone}</span>}
            {shop.email && <span className="block">✉️ {shop.email}</span>}
            <span className="block">🕘 {shop.hours}</span>
          </p>
          {links.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-marigold">
              {links.map((l) => (
                <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label}
                </a>
              ))}
            </p>
          )}
        </div>
        {[
          { title: "Explore", items: [["/tools", "All tools"], ["/quick-print", "Send for print"], ["/updates", "Job updates"], ["/mock-tests", "Mock tests"], ["/rates", "Services & rates"]] },
          { title: "Information", items: [["/about", "About"], ["/help", "Help & FAQ"], ["/privacy", "Privacy Policy"], ["/terms", "Terms"], ["/disclaimer", "Disclaimer"], ["/admin", "Owner login"]] },
        ].map((col) => (
          <div key={col.title}>
            <h2 className="mb-3 text-sm font-bold text-white">{col.title}</h2>
            <ul className="space-y-2 text-sm text-white/65">
              {col.items.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-marigold">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} {shop.shopName}. A privately operated service centre website — it does not issue or verify government documents.
      </p>
    </footer>
  );
}
