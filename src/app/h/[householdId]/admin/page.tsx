import type { Metadata } from "next";
import { Suspense } from "react";

import { ActionForm, inputClass } from "@/components/ActionForm";
import { Card, Loading } from "@/components/Card";
import { formatCents } from "@/components/LedgerSummary";
import { archiveChoreAction, defineChoreAction, removeMemberAction } from "@/server/actions";
import { listChoresAs } from "@/server/services/chores";
import { monthParam } from "@/lib/validation";
import { reportAs } from "@/server/services/money";
import { householdPage } from "@/server/page-context";

export const metadata: Metadata = { title: "Admin · Nestmates" };

type Props = {
  params: Promise<{ householdId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function Admin({ params, searchParams }: Props) {
  const { user, view, db } = await householdPage(params, "/admin");
  if (view.role !== "admin") {
    return (
      <Card title="Admin only">
        <p className="text-sm">Only the household admin can manage chores, members and the fairness report.</p>
      </Card>
    );
  }
  const raw = (await searchParams).month;
  // Zod at the boundary: an impossible month like 2026-13 falls back instead of failing the page (BUG2, #22).
  const month = monthParam(raw, new Date().toISOString().slice(0, 7));
  const [chores, report] = await Promise.all([
    listChoresAs(db, user.id, view.id),
    reportAs(db, user.id, view.id, month),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Admin</h1>
      <div className="grid gap-6 sm:grid-cols-2">
        <Card title="Chores">
          <ul className="mb-4 flex flex-col gap-2 text-sm">
            {chores.length === 0 ? <li className="text-zinc-500">No chores yet.</li> : null}
            {chores.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2">
                <span>
                  {c.name} · {c.weight} {c.weight === 1 ? "point" : "points"}
                </span>
                <ActionForm
                  action={archiveChoreAction}
                  submitLabel={`Remove ${c.name}`}
                  hidden={{ householdId: view.id, choreId: c.id }}
                  variant="danger"
                />
              </li>
            ))}
          </ul>
          <ActionForm
            action={defineChoreAction}
            submitLabel="Add chore"
            label="Add chore"
            hidden={{ householdId: view.id }}
          >
            <label className="flex flex-col gap-1 text-sm">
              Chore name
              <input name="name" required maxLength={60} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Effort (1–5)
              <input name="weight" type="number" min={1} max={5} step={1} defaultValue={2} className={inputClass} />
            </label>
          </ActionForm>
          <p className="mt-2 text-xs text-zinc-500">
            New and removed chores take effect from the next week that is planned.
          </p>
        </Card>

        <Card title="Members">
          <ul className="flex flex-col gap-2 text-sm">
            {view.members.map((m) => (
              <li key={m.userId} className="flex items-center justify-between gap-2">
                <span>
                  {m.name} <span className="text-zinc-500">· {m.role}</span>
                </span>
                {m.role === "roommate" ? (
                  <ActionForm
                    action={removeMemberAction}
                    submitLabel={`Remove ${m.name}`}
                    hidden={{ householdId: view.id, userId: m.userId }}
                    variant="danger"
                  />
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Fairness report">
        <form className="mb-4 flex items-end gap-2" aria-label="Choose month">
          <label className="flex flex-col gap-1 text-sm">
            Month
            <input name="month" type="month" defaultValue={month} className={inputClass} />
          </label>
          <button type="submit" className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700">
            Show
          </button>
        </form>
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Fairness report for {month}</caption>
          <thead className="text-zinc-500">
            <tr>
              <th className="py-1 font-normal">Member</th>
              <th className="py-1 font-normal">Effort points</th>
              <th className="py-1 font-normal">Paid</th>
              <th className="py-1 font-normal">Owed</th>
            </tr>
          </thead>
          <tbody>
            {report.rows.map((r) => (
              <tr key={r.memberId} className="border-t border-zinc-200 align-top dark:border-zinc-800">
                <td className="py-2 font-medium">{r.name}</td>
                <td className="py-2">{r.points}</td>
                <td className="py-2">{formatCents(r.paid)}</td>
                <td className="py-2">{formatCents(r.owed)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {/* US8.5: every number comes with the lines behind it. */}
        <ul className="mt-4 flex flex-col gap-2 text-sm">
          {report.rows
            .filter((r) => r.choreLines.length > 0 || r.expenseLines.length > 0)
            .map((r) => (
              <li key={r.memberId}>
                <details>
                  <summary className="cursor-pointer">Why — {r.name}</summary>
                  <ul className="mt-1 list-disc pl-6 text-zinc-600 dark:text-zinc-400">
                    {r.choreLines.map((l, i) => (
                      <li key={`c${i}`}>
                        {l.choreName} on {l.doneOn}: {l.weight} {l.weight === 1 ? "point" : "points"}
                      </li>
                    ))}
                    {r.expenseLines.map((l) => (
                      <li key={l.expenseId}>
                        {l.description} ({l.date}): paid {formatCents(l.paid)}, owes {formatCents(l.owed)}
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
        </ul>
      </Card>
    </div>
  );
}

export default function Page(props: PageProps<"/h/[householdId]/admin">) {
  return (
    <Suspense fallback={<Loading what="admin" />}>
      <Admin params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
