import Link from "next/link";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { enquiries, rates, tests, updates } from "@/db/schema";
import { Page } from "@/components/Page";
import { Field } from "@/components/tools/ui";
import { isAdmin, needsSetup } from "@/lib/auth";
import { getSettings, type SettingKey } from "@/lib/settings";
import {
  addRate,
  addTest,
  addUpdate,
  deleteRow,
  finishEnquiry,
  loginAction,
  logoutAction,
  passwordAction,
  saveSettings,
  setupAction,
  updateRate,
} from "./actions";
import { ActionForm } from "./Forms";
import { PrintQueue } from "./PrintQueue";

export const metadata = { title: "Owner Panel", robots: { index: false } };

const TABS = [
  ["queue", "Print Queue"],
  ["enquiries", "Enquiries"],
  ["updates", "Job Updates"],
  ["tests", "Mock Tests"],
  ["rates", "Services & Rates"],
  ["settings", "Settings"],
];

function DeleteButton({ table, id }: { table: string; id: number }) {
  return (
    <form action={deleteRow}>
      <input type="hidden" name="table" value={table} />
      <input type="hidden" name="id" value={id} />
      <button className="btn btn-ghost btn-sm !text-red-600">Delete</button>
    </form>
  );
}

const SETTING_FIELDS: [SettingKey, string][] = [
  ["shopName", "Shop name"],
  ["tagline", "Tagline"],
  ["phone", "Phone"],
  ["whatsapp", "WhatsApp number"],
  ["email", "Email"],
  ["address", "Address"],
  ["hours", "Opening hours"],
  ["upiId", "UPI ID (for QR payments)"],
  ["bwRate", "B/W print rate ₹/page"],
  ["colorRate", "Colour print rate ₹/page"],
  ["whatsappChannel", "WhatsApp channel link"],
  ["youtube", "YouTube link"],
  ["instagram", "Instagram link"],
  ["facebook", "Facebook link"],
];

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  if (await needsSetup()) {
    return (
      <Page narrow title="Create owner password" intro="This is the first visit to the owner panel. Set a password now — only you should know it.">
        <ActionForm action={setupAction} submit="Create password">
          <Field label="New password (min 8 characters)">
            <input type="password" name="password" required minLength={8} className="input" autoComplete="new-password" />
          </Field>
          <Field label="Confirm password">
            <input type="password" name="confirm" required minLength={8} className="input" autoComplete="new-password" />
          </Field>
        </ActionForm>
      </Page>
    );
  }

  if (!(await isAdmin())) {
    return (
      <Page narrow title="Owner login">
        <ActionForm action={loginAction} submit="Sign in">
          <Field label="Password">
            <input type="password" name="password" required className="input" autoComplete="current-password" />
          </Field>
        </ActionForm>
      </Page>
    );
  }

  const shop = await getSettings();
  const requested = (await searchParams).tab;
  const tab = TABS.some(([key]) => key === requested) ? requested! : "queue";
  const [open] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(enquiries)
    .where(eq(enquiries.done, 0));

  return (
    <Page title="Owner panel" intro={shop.shopName}>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {TABS.map(([key, label]) => (
          <Link key={key} href={`/admin?tab=${key}`} className={`btn btn-sm ${tab === key ? "btn-primary" : "btn-ghost"}`}>
            {label}
            {key === "enquiries" && open.count > 0 && <span className="rounded-full bg-marigold px-1.5 text-ink">{open.count}</span>}
          </Link>
        ))}
        <form action={logoutAction} className="ml-auto">
          <button className="btn btn-ghost btn-sm">Sign out</button>
        </form>
      </div>

      {tab === "queue" && <PrintQueue />}
      {tab === "enquiries" && <Enquiries />}
      {tab === "updates" && <Updates />}
      {tab === "tests" && <Tests />}
      {tab === "rates" && <Rates />}
      {tab === "settings" && (
        <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
          <ActionForm action={saveSettings} submit="Save settings">
            <h2 className="text-lg font-bold">Shop details</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {SETTING_FIELDS.map(([key, label]) => (
                <Field key={key} label={label}>
                  <input name={key} defaultValue={shop[key]} className="input" />
                </Field>
              ))}
              <Field label="Approve jobs before printing?">
                <select name="requireApproval" defaultValue={shop.requireApproval} className="input">
                  <option value="yes">Yes — I approve each job</option>
                  <option value="no">No — cash jobs go straight to queue</option>
                </select>
              </Field>
            </div>
          </ActionForm>
          <ActionForm action={passwordAction} submit="Change password" className="card h-fit space-y-3">
            <h2 className="text-lg font-bold">Password</h2>
            <Field label="Current password">
              <input type="password" name="current" required className="input" autoComplete="current-password" />
            </Field>
            <Field label="New password">
              <input type="password" name="password" required minLength={8} className="input" autoComplete="new-password" />
            </Field>
          </ActionForm>
        </div>
      )}
    </Page>
  );
}

async function Enquiries() {
  const list = await db.select().from(enquiries).orderBy(asc(enquiries.done), desc(enquiries.id)).limit(200);
  return (
    <div className="space-y-3">
      {list.length === 0 && <p className="card text-ink/55">No service requests yet.</p>}
      {list.map((e) => (
        <div key={e.id} className={`card flex flex-wrap items-center gap-3 !p-4 ${e.done ? "opacity-55" : ""}`}>
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-bold">
              {e.name} ·{" "}
              <a href={`tel:${e.phone}`} className="text-brand">
                {e.phone}
              </a>
            </p>
            <p>{e.service}</p>
            <p className="text-ink/65">{e.message}</p>
            <p className="text-xs text-ink/45">{e.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
          </div>
          {!e.done && (
            <form action={finishEnquiry}>
              <input type="hidden" name="id" value={e.id} />
              <button className="btn btn-primary btn-sm">Mark done</button>
            </form>
          )}
          <DeleteButton table="enquiries" id={e.id} />
        </div>
      ))}
    </div>
  );
}

async function Updates() {
  const list = await db.select().from(updates).orderBy(desc(updates.id));
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <form action={addUpdate} className="card h-fit space-y-3">
        <h2 className="text-lg font-bold">Publish an update</h2>
        <Field label="Title">
          <input name="title" required className="input" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category">
            <select name="category" className="input">
              {["Job", "Result", "Admit Card", "Scheme", "Guide"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Last date (optional)">
            <input name="lastDate" className="input" placeholder="31 Dec 2026" />
          </Field>
        </div>
        <Field label="Short summary">
          <input name="summary" className="input" />
        </Field>
        <Field label="Details">
          <textarea name="body" className="input min-h-32" />
        </Field>
        <Field label="Official link (https://…)">
          <input name="link" type="url" className="input" />
        </Field>
        <button className="btn btn-primary">Publish</button>
      </form>
      <div className="space-y-2">
        {list.map((u) => (
          <div key={u.id} className="card flex items-center gap-3 !p-3 text-sm">
            <span className="flex-1">
              <b>{u.category}</b> · {u.title}
            </span>
            <DeleteButton table="updates" id={u.id} />
          </div>
        ))}
      </div>
    </div>
  );
}

async function Tests() {
  const list = await db.select().from(tests).orderBy(desc(tests.id));
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <form action={addTest} className="card h-fit space-y-3">
        <h2 className="text-lg font-bold">Create a mock test</h2>
        <Field label="Title">
          <input name="title" required className="input" />
        </Field>
        <Field label="Description">
          <input name="description" className="input" />
        </Field>
        <Field label="Time (minutes)">
          <input name="minutes" type="number" defaultValue={10} min={1} max={180} className="input" />
        </Field>
        <Field label="Questions — one per line: Question | A | B | C | D | correct number">
          <textarea name="questions" required className="input min-h-48 font-mono" placeholder="Capital of Rajasthan? | Jodhpur | Jaipur | Kota | Udaipur | 2" />
        </Field>
        <button className="btn btn-primary">Create test</button>
        <p className="text-xs text-ink/55">Lines that do not follow the format are skipped.</p>
      </form>
      <div className="space-y-2">
        {list.map((t) => (
          <div key={t.id} className="card flex items-center gap-3 !p-3 text-sm">
            <Link href={`/mock-tests/${t.id}`} className="flex-1 font-bold hover:text-brand">
              {t.title}
            </Link>
            <DeleteButton table="tests" id={t.id} />
          </div>
        ))}
      </div>
    </div>
  );
}

async function Rates() {
  const list = await db.select().from(rates).orderBy(asc(rates.id));
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_2fr]">
      <form action={addRate} className="card h-fit space-y-3">
        <h2 className="text-lg font-bold">Add a service</h2>
        <Field label="Category">
          <input name="category" className="input" defaultValue="CSC & Online Forms" />
        </Field>
        <Field label="Service name">
          <input name="name" required className="input" />
        </Field>
        <Field label="Price (blank = Ask at counter)">
          <input name="price" className="input" />
        </Field>
        <button className="btn btn-primary">Add</button>
      </form>
      <div className="space-y-2">
        {list.map((r) => (
          <div key={r.id} className="card flex flex-wrap items-center gap-2 !p-3 text-sm">
            <span className="min-w-40 flex-1">
              {r.name}
              <span className="block text-xs text-ink/50">{r.category}</span>
            </span>
            <form action={updateRate} className="flex gap-2">
              <input type="hidden" name="id" value={r.id} />
              <input name="price" defaultValue={r.price} placeholder="Price" aria-label={`Price for ${r.name}`} className="input !w-28" />
              <button className="btn btn-ghost btn-sm">Save</button>
            </form>
            <DeleteButton table="rates" id={r.id} />
          </div>
        ))}
      </div>
    </div>
  );
}
