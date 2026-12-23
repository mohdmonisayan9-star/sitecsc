"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { adjust, context, createCanvas, download, fileToCanvas, flatten } from "@/lib/client/image";
import { renderPdf } from "@/lib/client/pdf";
import { printImages, PAPERS } from "@/lib/client/sheet";
import { claimJob, deleteJob, setJobStatus, togglePaid } from "./actions";

type Job = {
  id: number;
  code: string;
  customerName: string;
  phone: string;
  fileName: string;
  mime: string;
  pages: number;
  copies: number;
  colorMode: string;
  sides: string;
  note: string;
  amount: number;
  paymentMode: string;
  paid: number;
  status: string;
  createdAt: string;
};

const TONE: Record<string, string> = {
  pending: "bg-marigold/25",
  queued: "bg-blue-100",
  printing: "bg-blue-200",
  printed: "bg-green-100",
  failed: "bg-red-100",
  cancelled: "bg-ink/10",
};

async function printJob(job: Job) {
  const res = await fetch(`/api/admin/print-jobs/${job.id}/file`);
  if (!res.ok) throw new Error(await res.text());
  const blob = await res.blob();
  const canvases = job.mime === "application/pdf" ? await renderPdf(blob, 200) : [await fileToCanvas(blob)];
  const pages = canvases.map((c) => {
    const landscape = c.width > c.height;
    let page = c;
    if (landscape) {
      page = createCanvas(c.height, c.width);
      const ctx = context(page);
      ctx.translate(page.width, 0);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(c, 0, 0);
    }
    return adjust(flatten(page), 100, 100, job.colorMode === "bw").toDataURL("image/jpeg", 0.92);
  });
  // Collated copies: 1,2,3, 1,2,3 …
  await printImages(Array.from({ length: job.copies }, () => pages).flat(), PAPERS.a4);
}

export function PrintQueue() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [auto, setAuto] = useState(false);
  const [message, setMessage] = useState("");
  const [qr, setQr] = useState("");
  const [link, setLink] = useState("");
  const busy = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/print-jobs", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setJobs(data);
      return data as Job[];
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not load the queue.");
      return [];
    }
  }, []);

  const print = useCallback(
    async (job: Job, claimed: boolean) => {
      busy.current = true;
      setMessage(`Printing ${job.code}…`);
      try {
        if (claimed && !(await claimJob(job.id))) return;
        await printJob(job);
        await setJobStatus(job.id, "printed");
        setMessage(`${job.code} sent to the printer.`);
      } catch (e) {
        await setJobStatus(job.id, "failed");
        setMessage(`${job.code}: ${e instanceof Error ? e.message : "printing failed"}`);
      } finally {
        busy.current = false;
        await load();
      }
    },
    [load],
  );

  useEffect(() => {
    const url = `${window.location.origin}/quick-print`;
    QRCode.toDataURL(url, { width: 600, margin: 2 }).then((data) => {
      setLink(url);
      setQr(data);
    });
  }, []);

  useEffect(() => {
    const tick = async () => {
      const list = await load();
      const next = [...list].reverse().find((j) => j.status === "queued");
      if (auto && next && !busy.current) await print(next, true);
    };
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 8000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [auto, load, print]);

  const act = async (action: () => Promise<unknown>) => {
    await action();
    await load();
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_16rem]">
      <div className="space-y-3">
        <div className="card flex flex-wrap items-center justify-between gap-3 !p-4">
          <label className="flex items-center gap-2 font-bold">
            <input type="checkbox" className="h-4 w-4 accent-brand" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
            Auto print queued jobs
          </label>
          <button className="btn btn-ghost btn-sm" onClick={load}>
            ⟳ Refresh
          </button>
          <p className="w-full text-xs text-ink/55">
            Keep this tab open. Normally the print window opens for each job. For silent printing, start Chrome on the shop PC with the <code>--kiosk-printing</code> option and
            test once with your printer. A job is marked “printed” when it is handed to the browser, so check the printer.
          </p>
          {message && <p className="w-full text-sm font-semibold text-brand">{message}</p>}
        </div>

        {jobs.length === 0 && <p className="card text-ink/55">No print jobs yet. Share the shop QR with customers.</p>}
        {jobs.map((j) => (
          <div key={j.id} className="card !p-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <b className="font-display text-lg tracking-widest">{j.code}</b>
              <span className={`rounded px-2 py-0.5 text-xs font-bold uppercase ${TONE[j.status] ?? ""}`}>{j.status}</span>
              <span className="font-semibold">{j.customerName}</span>
              <a href={`tel:${j.phone}`} className="text-brand">
                {j.phone}
              </a>
              <span className="ml-auto text-xs text-ink/50">{new Date(j.createdAt).toLocaleString("en-IN")}</span>
            </div>
            <p className="mt-1 text-sm break-all">{j.fileName}</p>
            <p className="text-xs text-ink/60">
              {j.pages} page(s) × {j.copies} · {j.colorMode === "color" ? "Colour" : "B/W"} · {j.sides === "double" ? "Both sides (set on printer)" : "Single side"} · ₹{j.amount}{" "}
              {j.paymentMode.toUpperCase()} · <b className={j.paid ? "text-green-700" : "text-red-600"}>{j.paid ? "Paid" : "Unpaid"}</b>
            </p>
            {j.note && <p className="mt-1 rounded bg-paper px-2 py-1 text-xs">📝 {j.note}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={`/api/admin/print-jobs/${j.id}/file`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                View
              </a>
              <button className="btn btn-primary btn-sm" onClick={() => print(j, false)}>
                🖨️ Print
              </button>
              {(j.status === "pending" || j.status === "failed") && (
                <button className="btn btn-accent btn-sm" onClick={() => act(() => setJobStatus(j.id, "queued"))}>
                  ✓ Approve to queue
                </button>
              )}
              <button className="btn btn-ghost btn-sm" onClick={() => act(() => togglePaid(j.id, !j.paid))}>
                {j.paid ? "Mark unpaid" : "Mark paid"}
              </button>
              {j.status !== "cancelled" && j.status !== "printed" && (
                <button className="btn btn-ghost btn-sm" onClick={() => act(() => setJobStatus(j.id, "cancelled"))}>
                  Cancel
                </button>
              )}
              <button
                className="btn btn-ghost btn-sm !text-red-600"
                onClick={() => {
                  if (window.confirm(`Delete job ${j.code} and its file?`)) act(() => deleteJob(j.id));
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <aside className="card h-fit text-center">
        <h2 className="font-bold">Shop QR code</h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr && <img src={qr} alt="QR code for customers to send files" className="mx-auto w-full max-w-52" />}
        <p className="text-xs break-all text-ink/55">{link}</p>
        <button
          className="btn btn-primary btn-sm mt-3"
          disabled={!qr}
          onClick={async () => {
            const res = await fetch(qr);
            download(await res.blob(), "ayesha-csc-shop-qr.png");
          }}
        >
          Download QR
        </button>
        <p className="mt-2 text-xs text-ink/55">Print it and paste it on your counter. Open this page from your live website address so the QR points there.</p>
      </aside>
    </div>
  );
}
