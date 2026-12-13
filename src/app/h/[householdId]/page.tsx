import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ActionForm } from "@/components/ActionForm";
import { Card, Loading } from "@/components/Card";
import { CopyInvite } from "@/components/CopyInvite";
import { formatCents } from "@/components/LedgerSummary";
import { rotateInviteAction } from "@/server/actions";
import { getLedgerAs } from "@/server/services/money";
import { householdPage } from "@/server/page-context";

export const metadata: Metadata = { title: "Household · Nestmates" };

async function Overview({ params }: { params: Promise<{ householdId: string }> }) {
  const { user, view, db } = await householdPage(params);
  const ledger = await getLedgerAs(db, user.id, view.id);
  const mine = ledger.balances[user.id]?.balance ?? 0;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{view.name}</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          You are the {view.role} · {view.readiness.reason}
        </p>
      </div>

      {!view.readiness.ready ? (
        <p
          role="status"
          className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200"
        >
          {view.readiness.reason}
        </p>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <Card title="Members">
          <ol className="flex flex-col gap-1 text-sm">
            {view.members.map((m) => (
              <li key={m.userId}>
                {m.name}
                {m.userId === user.id ? " (you)" : ""} <span className="text-zinc-500">· {m.role}</span>
              </li>
            ))}
          </ol>
        </Card>
        <Card title="Your balance">
          <p className="text-lg">
            {mine > 0
              ? `You are owed ${formatCents(mine)}`
              : mine < 0
                ? `You owe ${formatCents(-mine)}`
                : "You are settled"}
          </p>
          <Link href={`/h/${view.id}/money`} className="text-sm underline underline-offset-4">
            See why and settle up
          </Link>
        </Card>
      </div>

      {view.inviteToken ? (
        <Card title="Invite roommates">
          <p className="mb-3 text-sm text-zinc-600 dark:text-zinc-400">
            Anyone signed in who opens this link joins as a roommate. Treat it like a key.
          </p>
          <CopyInvite path={`/join/${view.inviteToken}`} />
          <div className="mt-3">
            <ActionForm
              action={rotateInviteAction}
              submitLabel="Make a new link"
              hidden={{ householdId: view.id }}
              variant="secondary"
              showOk
            />
          </div>
        </Card>
      ) : null}
    </div>
  );
}

export default function Page(props: PageProps<"/h/[householdId]">) {
  return (
    <Suspense fallback={<Loading what="household" />}>
      <Overview params={props.params} />
    </Suspense>
  );
}
