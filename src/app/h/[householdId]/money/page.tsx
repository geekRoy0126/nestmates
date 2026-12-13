import type { Metadata } from "next";
import { Suspense } from "react";

import { ActionForm } from "@/components/ActionForm";
import { Card, Loading } from "@/components/Card";
import { ExpenseForm } from "@/components/ExpenseForm";
import { formatCents, LedgerSummary } from "@/components/LedgerSummary";
import { deleteExpenseAction, recordPaymentAction } from "@/server/actions";
import { getLedgerAs } from "@/server/services/money";
import { householdPage } from "@/server/page-context";

export const metadata: Metadata = { title: "Bills · Nestmates" };

function splitLabel(mode: string) {
  return mode === "even" ? "split evenly" : mode === "shares" ? "split by shares" : "exact amounts";
}

async function Money({ params }: { params: Promise<{ householdId: string }> }) {
  const { user, view, db } = await householdPage(params, "/money");
  const ledger = await getLedgerAs(db, user.id, view.id);
  const nameOf = new Map(ledger.members.map((m) => [m.id, m.name]));
  const myPayments = ledger.plan.filter((t) => t.from === user.id);
  const current = view.members.map((m) => ({ id: m.userId, name: m.name }));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Bills</h1>
      <Card title="Add an expense">
        <ExpenseForm householdId={view.id} members={current} me={user.id} />
      </Card>

      <LedgerSummary members={ledger.members} expenses={ledger.expenses} />

      {myPayments.length > 0 ? (
        <Card title="Pay back">
          <ul className="flex flex-col gap-2 text-sm">
            {myPayments.map((t) => (
              <li key={t.to} className="flex flex-wrap items-center gap-3">
                <span>
                  Pay {nameOf.get(t.to)} {formatCents(t.amount)}
                </span>
                <ActionForm
                  action={recordPaymentAction}
                  submitLabel={`I paid ${nameOf.get(t.to)}`}
                  hidden={{ householdId: view.id, toId: t.to, amountCents: String(t.amount) }}
                  variant="secondary"
                />
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card title="All expenses">
        {ledger.expenses.length === 0 ? (
          <p className="text-sm text-zinc-500">No expenses yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
            {[...ledger.expenses].reverse().map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <span className="font-medium">{e.description}</span> · {formatCents(e.total)} paid by{" "}
                  {nameOf.get(e.paidBy)} on {e.date} · {splitLabel(e.split.mode)}
                </span>
                {e.createdById === user.id || view.role === "admin" ? (
                  <ActionForm
                    action={deleteExpenseAction}
                    submitLabel="Delete"
                    hidden={{ householdId: view.id, expenseId: e.id }}
                    variant="danger"
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function Page(props: PageProps<"/h/[householdId]/money">) {
  return (
    <Suspense fallback={<Loading what="bills" />}>
      <Money params={props.params} />
    </Suspense>
  );
}
