import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";

const COOKIE = "ayesha_admin";
const MAX_AGE = 60 * 60 * 12;

async function readKey(key: string) {
  const [row] = await db.select().from(settings).where(eq(settings.key, key));
  return row?.value ?? null;
}

async function sessionSecret() {
  await db
    .insert(settings)
    .values({ key: "session_secret", value: randomBytes(32).toString("hex") })
    .onConflictDoNothing();
  return (await readKey("session_secret"))!;
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export async function needsSetup() {
  if (process.env.ADMIN_PASSWORD) return false;
  return (await readKey("admin_hash")) === null;
}

/** First-run only: returns false if a password already exists. */
export async function createPassword(password: string) {
  const rows = await db
    .insert(settings)
    .values({ key: "admin_hash", value: hashPassword(password) })
    .onConflictDoNothing()
    .returning();
  return rows.length > 0;
}

export async function checkPassword(password: string) {
  const env = process.env.ADMIN_PASSWORD;
  if (env) return safeEqual(password, env);
  const stored = await readKey("admin_hash");
  if (!stored) return false;
  return safeEqual(hashPassword(password, stored.split(":")[0]), stored);
}

export async function changePassword(password: string) {
  const value = hashPassword(password);
  await db.insert(settings).values({ key: "admin_hash", value }).onConflictDoUpdate({ target: settings.key, set: { value } });
  // Rotating the secret signs out every other session.
  await db.delete(settings).where(eq(settings.key, "session_secret"));
}

async function cookieOptions() {
  const https = (await headers()).get("x-forwarded-proto")?.startsWith("https") ?? false;
  // The preview may run inside a cross-site frame, which needs None + Partitioned over HTTPS.
  return https
    ? { httpOnly: true, secure: true, sameSite: "none" as const, partitioned: true, path: "/" }
    : { httpOnly: true, secure: false, sameSite: "lax" as const, path: "/" };
}

export async function startSession() {
  const exp = Date.now() + MAX_AGE * 1000;
  const sig = createHmac("sha256", await sessionSecret()).update(String(exp)).digest("hex");
  (await cookies()).set(COOKIE, `${exp}.${sig}`, { ...(await cookieOptions()), maxAge: MAX_AGE });
}

export async function endSession() {
  (await cookies()).set(COOKIE, "", { ...(await cookieOptions()), maxAge: 0 });
}

export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = createHmac("sha256", await sessionSecret()).update(exp).digest("hex");
  return safeEqual(sig, expected);
}

export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Not authorised");
}
