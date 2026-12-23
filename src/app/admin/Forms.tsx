"use client";

import { useActionState, type ReactNode } from "react";
import type { FormState } from "../actions";

/** A form bound to a server action that shows the returned message. */
export function ActionForm({ action, submit, children, className = "card space-y-3" }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submit: string;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      {children}
      {state.message && <p className={`text-sm font-semibold ${state.ok ? "text-brand" : "text-red-600"}`}>{state.message}</p>}
      <button className="btn btn-primary" disabled={pending}>
        {pending ? "Please wait…" : submit}
      </button>
    </form>
  );
}
