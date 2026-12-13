"use client";

import { useActionState, type ReactNode } from "react";

import type { FormState } from "@/server/actions";

type Props = {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submitLabel: string;
  /** Accessible name for the form, e.g. "Add expense". */
  label?: string;
  hidden?: Record<string, string>;
  children?: ReactNode;
  className?: string;
  variant?: "primary" | "secondary" | "danger";
  /** Show "Saved."-style confirmations (off for tiny inline buttons). */
  showOk?: boolean;
};

const buttons = {
  primary: "bg-emerald-700 text-white hover:bg-emerald-800",
  secondary: "border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900",
  danger: "border border-red-300 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400",
};

/** A form bound to a server action; shows the domain's error message (decision 4) next to the button. */
export function ActionForm({
  action,
  submitLabel,
  label,
  hidden = {},
  children,
  className = "flex flex-col gap-3",
  variant = "primary",
  showOk = false,
}: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} aria-label={label} className={className}>
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className={`rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-50 ${buttons[variant]}`}
        >
          {pending ? "Working…" : submitLabel}
        </button>
        {state?.error ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {state.error}
          </p>
        ) : null}
        {showOk && state?.ok ? (
          <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">
            {state.ok}
          </p>
        ) : null}
      </div>
    </form>
  );
}

export const inputClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm dark:border-zinc-700 focus:outline-2 focus:outline-emerald-600";
