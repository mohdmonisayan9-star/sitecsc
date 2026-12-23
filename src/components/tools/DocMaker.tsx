"use client";

import { useState, type ReactNode } from "react";
import { fileToCanvas } from "@/lib/client/image";
import { Chips, Dropzone, Field, useTask, Notice } from "./ui";

type FieldDef = { key: string; label: string; area?: boolean; placeholder?: string };
type Values = Record<string, string>;

const COLORS = ["#0b6b63", "#13233a", "#8a1c3b", "#1d4ed8", "#a35a00"];

function Sheet({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-auto rounded-xl bg-ink/5 p-3 print:overflow-visible print:bg-white print:p-0">
      <article className="print-sheet mx-auto min-h-[296mm] w-[210mm] bg-white p-[16mm] text-[13px] leading-relaxed text-black shadow-lg [box-decoration-break:clone] [zoom:0.42] sm:[zoom:0.7] lg:[zoom:0.55] xl:[zoom:0.7] 2xl:[zoom:0.8]">
        {children}
      </article>
    </div>
  );
}

function Editor({ fields, values, set, children, preview }: {
  fields: FieldDef[];
  values: Values;
  set: (key: string, value: string) => void;
  children?: ReactNode;
  preview: ReactNode;
}) {
  return (
    <div className="grid gap-5 lg:grid-cols-2 print:block">
      <div className="card h-fit space-y-3 print:hidden">
        {children}
        {fields.map((f) => (
          <Field key={f.key} label={f.label}>
            {f.area ? (
              <textarea className="input min-h-20" value={values[f.key] ?? ""} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} />
            ) : (
              <input className="input" value={values[f.key] ?? ""} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} />
            )}
          </Field>
        ))}
        <button className="btn btn-primary w-full" onClick={() => window.print()}>
          🖨️ Print / Save as PDF
        </button>
        <p className="text-xs text-ink/55">To save a PDF, choose “Save as PDF” as the printer. Your details are not uploaded or stored.</p>
      </div>
      <div>{preview}</div>
    </div>
  );
}

function PhotoPicker({ onPhoto }: { onPhoto: (url: string) => void }) {
  const { busy, error, run } = useTask();
  return (
    <>
      <Dropzone
        accept="image/*"
        compact
        title="Add photo (optional)"
        onFiles={([file]) => run("Opening…", async () => onPhoto((await fileToCanvas(file, 800)).toDataURL("image/jpeg", 0.9)))}
      />
      <Notice busy={busy} error={error} />
    </>
  );
}

function ColorPicker({ color, onChange }: { color: string; onChange: (c: string) => void }) {
  return (
    <div className="flex gap-2">
      {COLORS.map((c) => (
        <button key={c} aria-label={`Theme ${c}`} onClick={() => onChange(c)} style={{ background: c }} className={`h-8 w-8 rounded-full border-4 ${color === c ? "border-marigold" : "border-white"}`} />
      ))}
    </div>
  );
}

function useValues(initial: Values) {
  const [values, setValues] = useState(initial);
  return [values, (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }))] as const;
}

const lines = (text = "") => text.split("\n").map((l) => l.trim()).filter(Boolean);

export function ResumeMaker() {
  const [v, set] = useValues({});
  const [photo, setPhoto] = useState("");
  const [color, setColor] = useState(COLORS[0]);

  const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className="mt-5">
      <h3 className="mb-2 border-b-2 pb-1 text-[14px] font-bold tracking-wide uppercase" style={{ color, borderColor: color }}>
        {title}
      </h3>
      {children}
    </section>
  );
  const List = ({ text }: { text: string }) => (
    <ul className="list-disc pl-5">
      {lines(text).map((l, i) => (
        <li key={i}>{l}</li>
      ))}
    </ul>
  );

  const fields: FieldDef[] = [
    { key: "name", label: "Full name" },
    { key: "role", label: "Job title / applying for" },
    { key: "phone", label: "Mobile" },
    { key: "email", label: "Email" },
    { key: "address", label: "Address" },
    { key: "objective", label: "Career objective", area: true },
    { key: "education", label: "Education (one per line)", area: true, placeholder: "12th — RBSE — 2023 — 78%" },
    { key: "experience", label: "Experience (one per line)", area: true },
    { key: "skills", label: "Skills (one per line)", area: true },
    { key: "languages", label: "Languages", placeholder: "Hindi, English" },
    { key: "father", label: "Father's name" },
    { key: "dob", label: "Date of birth" },
  ];

  return (
    <Editor
      fields={fields}
      values={v}
      set={set}
      preview={
        <Sheet>
          <header className="flex items-start justify-between gap-4 border-b-4 pb-4" style={{ borderColor: color }}>
            <div>
              <h2 className="text-3xl font-bold" style={{ color }}>
                {v.name || "Your Name"}
              </h2>
              <p className="text-[15px] font-semibold">{v.role}</p>
              <p className="mt-1">{[v.phone, v.email].filter(Boolean).join("  •  ")}</p>
              <p>{v.address}</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {photo && <img src={photo} alt="" className="h-[45mm] w-[35mm] border object-cover" />}
          </header>
          {v.objective && (
            <Section title="Objective">
              <p>{v.objective}</p>
            </Section>
          )}
          {v.education && (
            <Section title="Education">
              <List text={v.education} />
            </Section>
          )}
          {v.experience && (
            <Section title="Experience">
              <List text={v.experience} />
            </Section>
          )}
          {v.skills && (
            <Section title="Skills">
              <List text={v.skills} />
            </Section>
          )}
          {(v.father || v.dob || v.languages) && (
            <Section title="Personal details">
              {v.father && <p>Father&apos;s name: {v.father}</p>}
              {v.dob && <p>Date of birth: {v.dob}</p>}
              {v.languages && <p>Languages: {v.languages}</p>}
            </Section>
          )}
          <Section title="Declaration">
            <p>I hereby declare that the information given above is true to the best of my knowledge.</p>
            <div className="mt-10 flex justify-between">
              <span>Date: ________</span>
              <span>Signature: ________________</span>
            </div>
          </Section>
        </Sheet>
      }
    >
      <ColorPicker color={color} onChange={setColor} />
      <PhotoPicker onPhoto={setPhoto} />
    </Editor>
  );
}

const BIODATA_GROUPS: { title: string; fields: FieldDef[] }[] = [
  {
    title: "Personal Details",
    fields: [
      { key: "name", label: "Name" },
      { key: "dob", label: "Date of Birth" },
      { key: "birthPlace", label: "Birth Time & Place" },
      { key: "height", label: "Height" },
      { key: "religion", label: "Religion / Caste" },
      { key: "education", label: "Education" },
      { key: "job", label: "Occupation" },
      { key: "income", label: "Income" },
    ],
  },
  {
    title: "Family Details",
    fields: [
      { key: "father", label: "Father" },
      { key: "mother", label: "Mother" },
      { key: "siblings", label: "Brothers / Sisters" },
    ],
  },
  {
    title: "Contact",
    fields: [
      { key: "address", label: "Address" },
      { key: "phone", label: "Contact Number" },
    ],
  },
];

export function BiodataMaker() {
  const [v, set] = useValues({ heading: "॥ श्री गणेशाय नमः ॥" });
  const [photo, setPhoto] = useState("");
  const [color, setColor] = useState(COLORS[2]);
  return (
    <Editor
      fields={[{ key: "heading", label: "Top line (optional)" }, ...BIODATA_GROUPS.flatMap((g) => g.fields)]}
      values={v}
      set={set}
      preview={
        <Sheet>
          <div className="min-h-[262mm] border-4 border-double p-8" style={{ borderColor: color }}>
            <p className="text-center font-semibold" style={{ color }}>
              {v.heading}
            </p>
            <h2 className="mb-4 text-center text-3xl font-bold" style={{ color }}>
              BIODATA
            </h2>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {photo && <img src={photo} alt="" className="mx-auto mb-4 h-[50mm] w-[40mm] border-2 object-cover" style={{ borderColor: color }} />}
            {BIODATA_GROUPS.map((group) => (
              <section key={group.title} className="mt-4">
                <h3 className="mb-1 border-b pb-1 text-[15px] font-bold" style={{ color, borderColor: color }}>
                  {group.title}
                </h3>
                {group.fields
                  .filter((f) => v[f.key])
                  .map((f) => (
                    <p key={f.key} className="flex gap-2 py-0.5">
                      <span className="w-44 shrink-0 font-semibold">{f.label}</span>
                      <span>: {v[f.key]}</span>
                    </p>
                  ))}
              </section>
            ))}
          </div>
        </Sheet>
      }
    >
      <ColorPicker color={color} onChange={setColor} />
      <PhotoPicker onPhoto={setPhoto} />
    </Editor>
  );
}

const TEMPLATES = {
  job: {
    label: "Job application",
    to: "श्रीमान् प्रबंधक महोदय,",
    subject: "नौकरी हेतु आवेदन पत्र",
    body: "महोदय,\n\nसविनय निवेदन है कि मुझे ज्ञात हुआ है कि आपके संस्थान में ______ का पद रिक्त है। मैं इस पद के लिए आवेदन करना चाहता/चाहती हूँ। मेरी शैक्षणिक योग्यता ______ है तथा मुझे ______ का अनुभव है।\n\nअतः आपसे निवेदन है कि मुझे सेवा का अवसर प्रदान करने की कृपा करें।",
  },
  leave: {
    label: "Leave (school)",
    to: "श्रीमान् प्रधानाचार्य महोदय,",
    subject: "अवकाश हेतु प्रार्थना पत्र",
    body: "महोदय,\n\nसविनय निवेदन है कि मैं आपके विद्यालय की कक्षा ______ का/की छात्र/छात्रा हूँ। ______ के कारण मैं दिनांक ______ से ______ तक विद्यालय आने में असमर्थ हूँ।\n\nअतः मुझे अवकाश प्रदान करने की कृपा करें।",
  },
  bank: {
    label: "Bank request",
    to: "The Branch Manager,",
    subject: "Request for change of mobile number in my account",
    body: "Respected Sir/Madam,\n\nI hold a savings account number ______ in your branch. I request you to update my registered mobile number to ______. A copy of my identity proof is attached.\n\nKindly do the needful.",
  },
  general: {
    label: "General (English)",
    to: "The Officer in Charge,",
    subject: "Application for ______",
    body: "Respected Sir/Madam,\n\nI respectfully state that ______.\n\nI therefore request you to kindly ______. I shall be grateful to you.",
  },
};
type TemplateKey = keyof typeof TEMPLATES;

export function ApplicationMaker() {
  const [kind, setKind] = useState<TemplateKey>("job");
  const [v, set] = useValues({ to: TEMPLATES.job.to, subject: TEMPLATES.job.subject, body: TEMPLATES.job.body, date: "" });
  const hindi = kind === "job" || kind === "leave";
  return (
    <Editor
      fields={[
        { key: "to", label: "To (designation)" },
        { key: "office", label: "Office / institution & place", area: true },
        { key: "subject", label: "Subject" },
        { key: "body", label: "Letter", area: true },
        { key: "name", label: "Your name" },
        { key: "address", label: "Your address", area: true },
        { key: "phone", label: "Mobile" },
        { key: "date", label: "Date" },
      ]}
      values={v}
      set={set}
      preview={
        <Sheet>
          <div className="text-[15px] leading-7 whitespace-pre-wrap">
            <p>{hindi ? "सेवा में," : "To,"}</p>
            <p>{v.to}</p>
            <p>{v.office}</p>
            <p className="mt-5 font-bold">
              {hindi ? "विषय: " : "Subject: "}
              {v.subject}
            </p>
            <p className="mt-5">{v.body}</p>
            <div className="mt-10 flex justify-between gap-8">
              <p>
                {hindi ? "दिनांक: " : "Date: "}
                {v.date}
              </p>
              <div>
                <p>{hindi ? "प्रार्थी" : "Yours faithfully"}</p>
                <p className="mt-10">{v.name}</p>
                <p>{v.address}</p>
                <p>{v.phone}</p>
              </div>
            </div>
          </div>
        </Sheet>
      }
    >
      <Chips<TemplateKey>
        value={kind}
        onChange={(k) => {
          setKind(k);
          set("to", TEMPLATES[k].to);
          set("subject", TEMPLATES[k].subject);
          set("body", TEMPLATES[k].body);
        }}
        options={Object.entries(TEMPLATES).map(([value, t]) => ({ value: value as TemplateKey, label: t.label }))}
      />
    </Editor>
  );
}
