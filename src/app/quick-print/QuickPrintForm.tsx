"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Field, Notice, useTask } from "@/components/tools/ui";

type Result = { code: string; amount: number; pages: number; status: string; paymentMode: string };
type Status = { status: string; amount: number; paid: number; pages: number; copies: number };

const LABELS: Record<string, string> = {
  pending: "⏳ Waiting for shop approval",
  queued: "🖨️ In print queue",
  printing: "🖨️ Printing now",
  printed: "✅ Printed — please collect",
  failed: "⚠️ Print problem — ask at the counter",
  cancelled: "✕ Cancelled",
};

export function QuickPrintForm({ upiId, shopName, bwRate, colorRate }: { upiId: string; shopName: string; bwRate: string; colorRate: string }) {
  const [result, setResult] = useState<Result | null>(null);
  const [upiQr, setUpiQr] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status | null>(null);
  const upload = useTask();
  const track = useTask();

  const upiLink = result
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(shopName)}&am=${result.amount}&cu=INR&tn=${encodeURIComponent(`Print ${result.code}`)}`
    : "";

  useEffect(() => {
    if (result?.paymentMode === "upi" && result.amount > 0) QRCode.toDataURL(upiLink, { width: 260, margin: 1 }).then(setUpiQr);
  }, [result, upiLink]);

  function check(value: string) {
    track.run("Checking…", async () => {
      setStatus(null);
      const res = await fetch(`/api/print-jobs/${encodeURIComponent(value.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStatus(data);
    });
  }

  return (
    <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
      {result ? (
        <div className="card space-y-3 text-center">
          <p className="text-4xl">✅</p>
          <h2 className="text-xl font-extrabold">File received!</h2>
          <p className="text-sm text-ink/65">Tell this job code at the counter</p>
          <p className="font-display text-4xl font-extrabold tracking-[0.2em] text-brand">{result.code}</p>
          <p className="font-semibold">
            {result.pages} page(s) · Amount ₹{result.amount}
          </p>
          {result.paymentMode === "upi" && result.amount > 0 ? (
            <div className="space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {upiQr && <img src={upiQr} alt="UPI payment QR" className="mx-auto" />}
              <a href={upiLink} className="btn btn-primary">
                Pay ₹{result.amount} with UPI app
              </a>
              <p className="text-xs text-ink/55">
                UPI ID: {upiId}. Show the payment success screen at the counter; printing starts after the shop confirms it.
              </p>
            </div>
          ) : (
            <p className="text-sm">Pay at the counter.</p>
          )}
          <div className="flex justify-center gap-2">
            <button className="btn btn-ghost" onClick={() => check(result.code)}>
              Check status
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => {
                setResult(null);
                setUpiQr("");
                setStatus(null);
              }}
            >
              Send another file
            </button>
          </div>
        </div>
      ) : (
        <form
          className="card space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const body = new FormData(e.currentTarget);
            upload.run("Uploading your file…", async () => {
              const res = await fetch("/api/print-jobs", { method: "POST", body });
              const data = await res.json().catch(() => ({ error: "Upload failed. Please try again." }));
              if (!res.ok) throw new Error(data.error);
              setCode(data.code);
              setResult(data);
            });
          }}
        >
          <Field label="File (PDF, JPG, PNG — max 10 MB)">
            <input type="file" name="file" required accept="application/pdf,image/jpeg,image/png,image/webp" className="input" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Your name">
              <input name="name" required maxLength={60} className="input" />
            </Field>
            <Field label="Mobile number">
              <input name="phone" required inputMode="numeric" pattern="[0-9]{10}" maxLength={10} className="input" placeholder="10 digits" />
            </Field>
            <Field label="Copies">
              <input type="number" name="copies" min={1} max={50} defaultValue={1} className="input" />
            </Field>
            <Field label="Colour">
              <select name="colorMode" className="input">
                <option value="bw">Black &amp; white — ₹{bwRate}/page</option>
                <option value="color">Colour — ₹{colorRate}/page</option>
              </select>
            </Field>
            <Field label="Sides">
              <select name="sides" className="input">
                <option value="single">Single side</option>
                <option value="double">Both sides</option>
              </select>
            </Field>
            <Field label="Payment">
              <select name="paymentMode" className="input">
                <option value="cash">Cash at counter</option>
                {upiId && <option value="upi">UPI</option>}
              </select>
            </Field>
          </div>
          <Field label="Note for the shop (optional)">
            <textarea name="note" maxLength={300} className="input" placeholder="e.g. only page 1, glossy paper" />
          </Field>
          <Notice busy={upload.busy} error={upload.error} />
          <button className="btn btn-primary w-full" disabled={!!upload.busy}>
            Send for print
          </button>
          <p className="text-xs text-ink/55">Only the shop owner can open your file. It is removed after 7 days.</p>
        </form>
      )}

      <form
        className="card h-fit space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim()) check(code);
        }}
      >
        <h2 className="text-lg font-bold">Track your job</h2>
        <input className="input uppercase" placeholder="Job code" aria-label="Job code" value={code} maxLength={12} onChange={(e) => setCode(e.target.value)} />
        <button className="btn btn-ghost w-full">Check status</button>
        <Notice busy={track.busy} error={track.error} />
        {status && (
          <div className="rounded-xl bg-paper p-3 text-sm">
            <p className="font-bold">{LABELS[status.status] ?? status.status}</p>
            <p>
              {status.pages} page(s) × {status.copies} · ₹{status.amount} {status.paid ? "(Paid)" : "(Unpaid)"}
            </p>
          </div>
        )}
      </form>
    </div>
  );
}
