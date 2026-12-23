import type { Metadata } from "next";
import { Bricolage_Grotesque, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getSettings } from "@/lib/settings";
import "./globals.css";

const body = Manrope({ subsets: ["latin"], variable: "--font-body" });
const head = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-head" });

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { shopName } = await getSettings();
  return {
    title: { default: `${shopName} — Photo, Document, PDF & Print Tools`, template: `%s | ${shopName}` },
    description: `${shopName}: document crop, passport size photos, PDF tools, A4 print layouts, online forms, job updates and mock tests.`,
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const shop = await getSettings();
  return (
    <html lang="en" className={`${body.variable} ${head.variable}`}>
      <body className="bg-paper font-sans text-ink antialiased">
        <SiteHeader name={shop.shopName} />
        <main className="min-h-[60vh]">{children}</main>
        <SiteFooter shop={shop} />
      </body>
    </html>
  );
}
