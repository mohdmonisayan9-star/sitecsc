"use client";

import { useMemo, useState } from "react";
import { context, createCanvas, fileToCanvas } from "@/lib/client/image";
import { single, type Unit } from "@/lib/client/sheet";
import { SheetOutput } from "./SheetOutput";
import { Dropzone, Field, Notice, NumberField, useTask } from "./ui";

export type CardKind = "id" | "visiting" | "poster" | "invite";
type Values = Record<string, string>;

type Spec = {
  w: number;
  h: number;
  copies: number;
  margin: number;
  fields: { key: string; label: string; area?: boolean }[];
  initial: Values;
  photo?: string;
  draw: (ctx: CanvasRenderingContext2D, W: number, H: number, v: Values, color: string, photo: HTMLCanvasElement | null) => void;
};

const FONT = "Arial, 'Noto Sans Devanagari', sans-serif";

/** Draws wrapped text and returns the y position after the last line. */
function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, maxWidth: number, color = "#111", bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? "bold " : ""}${size}px ${FONT}`;
  for (const paragraph of (value ?? "").split("\n")) {
    let line = "";
    for (const word of paragraph.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        ctx.fillText(line, x, y, maxWidth);
        y += size * 1.3;
        line = word;
      } else line = next;
    }
    ctx.fillText(line, x, y, maxWidth);
    y += size * 1.3;
  }
  return y;
}

function cover(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, w, h);
}

const SPECS: Record<CardKind, Spec> = {
  id: {
    w: 54,
    h: 86,
    copies: 1,
    margin: 8,
    photo: "Add card holder photo",
    fields: [
      { key: "org", label: "School / shop / company" },
      { key: "name", label: "Name" },
      { key: "role", label: "Class / designation" },
      { key: "number", label: "ID / roll number" },
      { key: "dob", label: "Date of birth" },
      { key: "blood", label: "Blood group" },
      { key: "phone", label: "Contact" },
      { key: "address", label: "Address", area: true },
    ],
    initial: { org: "Your Institute Name", name: "Student Name", role: "Class 10", number: "001" },
    draw(ctx, W, H, v, color, photo) {
      ctx.textAlign = "center";
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, W, H * 0.2);
      text(ctx, v.org, W / 2, H * 0.08, W * 0.075, W * 0.9, "#fff", true);
      if (photo) cover(ctx, photo, W * 0.3, H * 0.23, W * 0.4, H * 0.3);
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      ctx.strokeRect(W * 0.3, H * 0.23, W * 0.4, H * 0.3);
      text(ctx, v.name, W / 2, H * 0.59, W * 0.085, W * 0.9, color, true);
      text(ctx, v.role, W / 2, H * 0.64, W * 0.06, W * 0.9);
      ctx.textAlign = "left";
      let y = H * 0.71;
      for (const [label, value] of [["ID No", v.number], ["DOB", v.dob], ["Blood", v.blood], ["Phone", v.phone], ["Address", v.address]]) {
        if (value) y = text(ctx, `${label}: ${value}`, W * 0.08, y, W * 0.05, W * 0.84);
      }
      ctx.fillStyle = color;
      ctx.fillRect(0, H - H * 0.025, W, H * 0.025);
    },
  },
  visiting: {
    w: 90,
    h: 54,
    copies: 10,
    margin: 8,
    photo: "Add logo (optional)",
    fields: [
      { key: "business", label: "Business name" },
      { key: "tag", label: "Tagline" },
      { key: "name", label: "Owner name" },
      { key: "phone", label: "Mobile" },
      { key: "email", label: "Email / website" },
      { key: "address", label: "Address", area: true },
    ],
    initial: { business: "Business Name", tag: "Your tagline here", name: "Owner Name", phone: "+91 " },
    draw(ctx, W, H, v, color, photo) {
      ctx.textAlign = "left";
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, W * 0.035, H);
      ctx.fillRect(0, H * 0.82, W, H * 0.18);
      if (photo) cover(ctx, photo, W * 0.77, H * 0.08, H * 0.28, H * 0.28);
      const width = photo ? W * 0.66 : W * 0.86;
      let y = text(ctx, v.business, W * 0.08, H * 0.2, H * 0.11, width, color, true);
      text(ctx, v.tag, W * 0.08, y, H * 0.06, width, "#555");
      y = text(ctx, v.name, W * 0.08, H * 0.48, H * 0.085, W * 0.85, "#111", true);
      y = text(ctx, [v.phone, v.email].filter(Boolean).join("   "), W * 0.08, y, H * 0.065, W * 0.86);
      text(ctx, v.address, W * 0.08, H * 0.9, H * 0.058, W * 0.86, "#fff");
    },
  },
  poster: {
    w: 210,
    h: 297,
    copies: 1,
    margin: 0,
    photo: "Add picture (optional)",
    fields: [
      { key: "title", label: "Shop name" },
      { key: "headline", label: "Headline / offer" },
      { key: "services", label: "Services (one per line)", area: true },
      { key: "phone", label: "Phone" },
      { key: "address", label: "Address", area: true },
    ],
    initial: {
      title: "AYESHA CSC CENTER",
      headline: "सभी ऑनलाइन काम एक ही जगह",
      services: "Online form filling\nPAN & Passport form assistance\nBill payment & money transfer\nPassport size photo\nPrint, scan & lamination",
    },
    draw(ctx, W, H, v, color, photo) {
      ctx.textAlign = "center";
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, W, H * 0.2);
      text(ctx, v.title, W / 2, H * 0.11, W * 0.078, W * 0.92, "#fff", true);
      ctx.fillStyle = "#f2a20c";
      ctx.fillRect(0, H * 0.2, W, H * 0.07);
      text(ctx, v.headline, W / 2, H * 0.247, W * 0.046, W * 0.92, "#13233a", true);
      let y = H * 0.33;
      if (photo) {
        cover(ctx, photo, W * 0.1, H * 0.29, W * 0.8, H * 0.24);
        y = H * 0.59;
      }
      for (const line of (v.services ?? "").split("\n").filter(Boolean)) y = text(ctx, `✔ ${line}`, W / 2, y, W * 0.042, W * 0.86) + W * 0.015;
      ctx.fillStyle = color;
      ctx.fillRect(0, H * 0.86, W, H * 0.14);
      text(ctx, v.phone ? `📞 ${v.phone}` : "", W / 2, H * 0.915, W * 0.055, W * 0.9, "#fff", true);
      text(ctx, v.address, W / 2, H * 0.955, W * 0.03, W * 0.9, "#fff");
    },
  },
  invite: {
    w: 148,
    h: 210,
    copies: 1,
    margin: 0,
    photo: "Add photo (optional)",
    fields: [
      { key: "top", label: "Blessing line" },
      { key: "title", label: "Occasion" },
      { key: "names", label: "Names" },
      { key: "message", label: "Invitation message", area: true },
      { key: "date", label: "Date & time" },
      { key: "venue", label: "Venue", area: true },
      { key: "host", label: "From" },
    ],
    initial: {
      top: "॥ श्री गणेशाय नमः ॥",
      title: "Wedding Invitation",
      names: "Name ❤ Name",
      message: "With great joy we invite you and your family to bless the couple with your presence.",
      date: "Sunday, 1 January — 7:00 PM",
      venue: "Venue name, City",
    },
    draw(ctx, W, H, v, color, photo) {
      ctx.textAlign = "center";
      ctx.fillStyle = "#fffaf0";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = color;
      ctx.lineWidth = W * 0.012;
      ctx.strokeRect(W * 0.04, W * 0.04, W * 0.92, H - W * 0.08);
      ctx.lineWidth = W * 0.003;
      ctx.strokeRect(W * 0.065, W * 0.065, W * 0.87, H - W * 0.13);
      text(ctx, v.top, W / 2, H * 0.11, W * 0.038, W * 0.8, color);
      let y = text(ctx, v.title, W / 2, H * 0.19, W * 0.075, W * 0.8, color, true);
      if (photo) {
        cover(ctx, photo, W * 0.3, y, W * 0.4, H * 0.22);
        y += H * 0.28;
      } else y += H * 0.07;
      y = text(ctx, v.names, W / 2, y, W * 0.065, W * 0.82, "#13233a", true) + H * 0.02;
      y = text(ctx, v.message, W / 2, y, W * 0.037, W * 0.76, "#333") + H * 0.025;
      y = text(ctx, v.date, W / 2, y, W * 0.044, W * 0.8, color, true);
      y = text(ctx, v.venue, W / 2, y, W * 0.037, W * 0.76);
      text(ctx, v.host, W / 2, Math.max(y + H * 0.03, H * 0.91), W * 0.035, W * 0.76, color, true);
    },
  },
};

export function CardMaker({ kind }: { kind: CardKind }) {
  const spec = SPECS[kind];
  const [values, setValues] = useState<Values>(spec.initial);
  const [color, setColor] = useState(kind === "invite" ? "#8a1c3b" : "#0b6b63");
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [copies, setCopies] = useState(spec.copies);
  const { busy, error, run } = useTask();

  const card = useMemo(() => {
    const canvas = createCanvas((spec.w / 25.4) * 300, (spec.h / 25.4) * 300);
    const ctx = context(canvas);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    spec.draw(ctx, canvas.width, canvas.height, values, color, photo);
    return canvas;
  }, [spec, values, color, photo]);

  const units = useMemo<Unit[]>(() => Array.from({ length: copies }, () => single(card, spec.w, spec.h)), [card, copies, spec]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="card h-fit space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Theme colour">
            <input type="color" className="input h-10" value={color} onChange={(e) => setColor(e.target.value)} />
          </Field>
          <NumberField label="Copies" value={copies} min={1} max={100} onChange={setCopies} />
        </div>
        {spec.photo && (
          <Dropzone accept="image/*" compact title={spec.photo} onFiles={([file]) => run("Opening…", async () => setPhoto(await fileToCanvas(file, 1800)))} />
        )}
        <Notice busy={busy} error={error} />
        {spec.fields.map((f) => (
          <Field key={f.key} label={f.label}>
            {f.area ? (
              <textarea className="input min-h-20" value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
            ) : (
              <input className="input" value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
            )}
          </Field>
        ))}
      </div>
      <SheetOutput units={units} name={`ayesha-csc-${kind}`} defaultPaper={kind === "invite" ? "a5" : "a4"} defaultMargin={spec.margin} />
    </div>
  );
}
