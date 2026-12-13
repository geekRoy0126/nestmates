"use client";

import { useState } from "react";

import { addExpenseAction } from "@/server/actions";

import { ActionForm, inputClass } from "./ActionForm";

type Member = { id: string; name: string };

/** US5 form: amount in dollars (parsed to cents on the server), three split modes. */
export function ExpenseForm({ householdId, members, me }: { householdId: string; members: Member[]; me: string }) {
  const [mode, setMode] = useState<"even" | "shares" | "exact">("even");
  return (
    <ActionForm
      action={addExpenseAction}
      submitLabel="Add expense"
      label="Add expense"
      hidden={{ householdId, memberIds: JSON.stringify(members.map((m) => m.id)) }}
      showOk
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          What for
          <input name="description" required maxLength={80} placeholder="Groceries" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Amount ($)
          <input name="amount" required inputMode="decimal" placeholder="42.50" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Paid by
          <select name="paidById" defaultValue={me} className={inputClass}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Date
          <input name="date" type="date" className={inputClass} />
        </label>
      </div>
      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-1">Split</legend>
        <div className="flex gap-4">
          {(["even", "shares", "exact"] as const).map((m) => (
            <label key={m} className="flex items-center gap-1">
              <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} />
              {m === "even" ? "Evenly" : m === "shares" ? "By shares" : "Exact amounts"}
            </label>
          ))}
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {members.map((m) => (
            <li key={m.id}>
              {mode === "even" ? (
                <label className="flex items-center gap-2">
                  <input type="checkbox" name={`include:${m.id}`} defaultChecked />
                  Include {m.name}
                </label>
              ) : (
                <label className="flex items-center gap-2">
                  <span className="w-24 truncate">{m.name}</span>
                  <input
                    // Keyed by mode so switching modes gives a fresh input instead of reusing the old value.
                    key={mode}
                    name={`${mode === "shares" ? "share" : "exact"}:${m.id}`}
                    inputMode={mode === "shares" ? "numeric" : "decimal"}
                    defaultValue={mode === "shares" ? "1" : ""}
                    aria-label={`${m.name} ${mode === "shares" ? "shares" : "amount"}`}
                    className={inputClass}
                  />
                </label>
              )}
            </li>
          ))}
        </ul>
      </fieldset>
    </ActionForm>
  );
}
