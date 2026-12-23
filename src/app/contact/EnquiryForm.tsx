"use client";

import { useActionState } from "react";
import { submitEnquiry } from "@/app/actions";
import { Field } from "@/components/tools/ui";

export function EnquiryForm({ services }: { services: string[] }) {
  const [state, action, pending] = useActionState(submitEnquiry, {});
  if (state.ok) return <p className="card font-semibold text-brand">✅ {state.message}</p>;
  return (
    <form action={action} className="card space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Your name">
          <input name="name" required maxLength={60} className="input" />
        </Field>
        <Field label="Mobile number">
          <input name="phone" required inputMode="numeric" pattern="[0-9]{10}" maxLength={10} className="input" />
        </Field>
      </div>
      <Field label="Service needed">
        <select name="service" className="input">
          <option value="">Select a service</option>
          {services.map((s) => (
            <option key={s}>{s}</option>
          ))}
          <option>Other</option>
        </select>
      </Field>
      <Field label="Message">
        <textarea name="message" maxLength={1000} className="input min-h-28" />
      </Field>
      {state.message && <p className="text-sm text-red-600">{state.message}</p>}
      <p className="text-xs text-ink/55">Please do not send passwords, OTPs or card details.</p>
      <button className="btn btn-primary" disabled={pending}>
        {pending ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}
