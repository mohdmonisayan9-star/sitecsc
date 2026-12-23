import { customType, index, integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const printJobs = pgTable(
  "print_jobs",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull().unique(),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    fileName: text("file_name").notNull(),
    mime: text("mime").notNull(),
    size: integer("size").notNull(),
    pages: integer("pages").notNull().default(1),
    data: bytea("data"),
    copies: integer("copies").notNull().default(1),
    colorMode: text("color_mode").notNull().default("bw"),
    sides: text("sides").notNull().default("single"),
    note: text("note").notNull().default(""),
    amount: integer("amount").notNull().default(0),
    paymentMode: text("payment_mode").notNull().default("cash"),
    paid: integer("paid").notNull().default(0),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("print_jobs_status_idx").on(t.status)],
);

export const updates = pgTable("updates", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull().default("Job"),
  summary: text("summary").notNull().default(""),
  body: text("body").notNull().default(""),
  link: text("link").notNull().default(""),
  lastDate: text("last_date").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tests = pgTable("tests", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  minutes: integer("minutes").notNull().default(10),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  testId: integer("test_id")
    .notNull()
    .references(() => tests.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  options: jsonb("options").$type<string[]>().notNull(),
  answer: integer("answer").notNull(),
});

export const rates = pgTable("rates", {
  id: serial("id").primaryKey(),
  category: text("category").notNull().default("Services"),
  name: text("name").notNull(),
  price: text("price").notNull().default(""),
});

export const enquiries = pgTable("enquiries", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  service: text("service").notNull().default(""),
  message: text("message").notNull().default(""),
  done: integer("done").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
