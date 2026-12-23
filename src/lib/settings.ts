import { db } from "@/db";
import { questions, rates, settings, tests, updates } from "@/db/schema";

export const DEFAULT_SETTINGS = {
  shopName: "AYESHA CSC CENTER",
  tagline: "Online forms, printing, photos & documents — all at one counter",
  phone: "",
  whatsapp: "",
  email: "",
  address: "",
  hours: "Mon – Sat, 9:00 AM – 8:00 PM",
  upiId: "",
  whatsappChannel: "",
  youtube: "",
  instagram: "",
  facebook: "",
  bwRate: "3",
  colorRate: "10",
  requireApproval: "yes",
};

export type ShopSettings = typeof DEFAULT_SETTINGS;
export type SettingKey = keyof ShopSettings;

const SERVICE_NAMES: [string, string][] = [
  ["CSC & Online Forms", "Aadhaar related online assistance"],
  ["CSC & Online Forms", "PAN card application form"],
  ["CSC & Online Forms", "Passport application form filling"],
  ["CSC & Online Forms", "Voter ID form assistance"],
  ["CSC & Online Forms", "Income / Caste / Residence certificate"],
  ["CSC & Online Forms", "Government job & exam form filling"],
  ["CSC & Online Forms", "Scholarship form filling"],
  ["CSC & Online Forms", "Ayushman / health card assistance"],
  ["Bills & Banking", "Electricity, water & mobile bill payment"],
  ["Bills & Banking", "Money transfer & AEPS cash withdrawal"],
  ["Bills & Banking", "Railway / bus ticket booking"],
  ["Print & Photo", "Passport size photo set"],
  ["Print & Photo", "Lamination"],
  ["Print & Photo", "Resume / biodata typing & print"],
  ["Print & Photo", "Scan to PDF"],
];

async function seed() {
  await db.transaction(async (tx) => {
    const claimed = await tx
      .insert(settings)
      .values({ key: "seeded", value: "1" })
      .onConflictDoNothing()
      .returning();
    if (claimed.length === 0) return;

    await tx.insert(rates).values(SERVICE_NAMES.map(([category, name]) => ({ category, name, price: "" })));

    await tx.insert(updates).values([
      {
        title: "Online form bharne se pehle ye documents taiyar rakhein",
        category: "Guide",
        summary: "Photo, signature, ID proof aur marksheet — checklist before you visit the centre.",
        body: "Recent passport size photo (white or light background)\nSignature on white paper with black or blue pen\nIdentity proof and address proof\n10th / 12th marksheets and other certificates\nActive mobile number (for OTP) and email ID\n\nHar form ke rules alag hote hain — official notification zaroor check karein.",
      },
      {
        title: "Photo aur signature ko form ke size (KB) mein kaise laayein",
        category: "Guide",
        summary: "Use our Photo Resize tool to set exact pixels and maximum file size.",
        body: "1. Open Tools → Photo Crop & Resize.\n2. Upload the photo or signature.\n3. Enter the width, height and maximum KB written in the notification.\n4. Download and check the preview before uploading to the portal.",
      },
      {
        title: "National Scholarship Portal",
        category: "Scheme",
        summary: "Official portal for central and state scholarship applications. Check dates there.",
        link: "https://scholarships.gov.in/",
      },
    ]);

    const [test] = await tx
      .insert(tests)
      .values({ title: "Computer & GK Practice Test", description: "10 basic questions useful for CCC, typing and general exams.", minutes: 8 })
      .returning();

    const qs: [string, string[], number][] = [
      ["CPU stands for?", ["Central Processing Unit", "Computer Personal Unit", "Central Program Utility", "Control Processing User"], 0],
      ["Keyboard shortcut to print a document is?", ["Ctrl + S", "Ctrl + P", "Ctrl + C", "Ctrl + N"], 1],
      ["1 KB is equal to how many bytes?", ["1000", "512", "1024", "2048"], 2],
      ["Which of these is an input device?", ["Monitor", "Printer", "Speaker", "Scanner"], 3],
      ["Standard size of A4 paper is?", ["210 × 297 mm", "216 × 279 mm", "148 × 210 mm", "297 × 420 mm"], 0],
      ["PDF stands for?", ["Printed Data File", "Portable Document Format", "Personal Document File", "Public Data Format"], 1],
      ["UPI stands for?", ["Universal Payment Internet", "United Pay India", "Unified Payments Interface", "Unique Payment ID"], 2],
      ["Who wrote the national anthem of India?", ["Bankim Chandra Chattopadhyay", "Sarojini Naidu", "Premchand", "Rabindranath Tagore"], 3],
      ["Republic Day of India is celebrated on?", ["26 January", "15 August", "2 October", "14 November"], 0],
      ["Which key is used to refresh a web page in most browsers?", ["F1", "F5", "F9", "F12"], 1],
    ];
    await tx.insert(questions).values(qs.map(([question, options, answer]) => ({ testId: test.id, question, options, answer })));
  });
}

const globalSeed = globalThis as typeof globalThis & { __cscSeeded?: boolean };

export async function ensureSeed() {
  if (globalSeed.__cscSeeded) return;
  await seed();
  globalSeed.__cscSeeded = true;
}

export async function getSettings(): Promise<ShopSettings> {
  await ensureSeed();
  const rows = await db.select().from(settings);
  const result: ShopSettings = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    if (Object.hasOwn(DEFAULT_SETTINGS, row.key)) result[row.key as SettingKey] = row.value;
  }
  return result;
}
