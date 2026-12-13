import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ActionForm, inputClass } from "@/components/ActionForm";
import { Card, Loading } from "@/components/Card";
import { addDays, isIsoDate, weekStartOf } from "@/lib/dates";
import { acceptSwapAction, markDoneAction, requestSwapAction, setAwayAction } from "@/server/actions";
import { getWeekAs } from "@/server/services/chores";
import { householdPage } from "@/server/page-context";

export const metadata: Metadata = { title: "Chores · Nestmates" };

type Props = {
  params: Promise<{ householdId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function Week({ params, searchParams }: Props) {
  const { user, view, db } = await householdPage(params, "/chores");
  const raw = (await searchParams).week;
  const today = new Date().toISOString().slice(0, 10);
  const week = weekStartOf(typeof raw === "string" && isIsoDate(raw) ? raw : today);
  const data = await getWeekAs(db, user.id, view.id, week);
  const nameOf = new Map(data.members.map((m) => [m.id, m.name]));
  const choreName = new Map(data.tasks.map((t) => [t.choreId, t.choreName]));
  const imAway = data.away.includes(user.id);
  const mine = data.tasks.filter((t) => t.memberId === user.id && !t.done);
  const theirs = data.tasks.filter((t) => t.memberId && t.memberId !== user.id && !t.done);
  const hidden = { householdId: view.id, week };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Week of {week}</h1>
        <div className="flex gap-3 text-sm">
          <Link href={`?week=${addDays(week, -7)}`} className="underline underline-offset-4">
            ← Previous week
          </Link>
          <Link href={`?week=${addDays(week, 7)}`} className="underline underline-offset-4">
            Next week →
          </Link>
        </div>
      </div>

      <Card title="This week's chores" id="week-chores">
        {data.tasks.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No chores yet. {view.role === "admin" ? "Add some on the Admin tab." : "Ask your admin to add some."}
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-zinc-500">
              <tr>
                <th className="py-1 font-normal">Chore</th>
                <th className="py-1 font-normal">Points</th>
                <th className="py-1 font-normal">Who</th>
                <th className="py-1 font-normal">Why</th>
                <th className="py-1 font-normal">
                  <span className="sr-only">Status</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.tasks.map((t) => (
                <tr key={t.choreId} className="border-t border-zinc-200 align-top dark:border-zinc-800">
                  <td className="py-2 font-medium">{t.choreName}</td>
                  <td className="py-2">{t.weight}</td>
                  <td className="py-2">
                    {t.memberName ?? <span className="font-medium text-amber-700 dark:text-amber-400">Unassigned</span>}
                  </td>
                  <td className="py-2 text-zinc-600 dark:text-zinc-400">{t.reason}</td>
                  <td className="py-2">
                    {t.done ? (
                      <span className="text-emerald-700 dark:text-emerald-400">Done {t.doneOn}</span>
                    ) : t.memberId === user.id ? (
                      <ActionForm
                        action={markDoneAction}
                        submitLabel={`Mark ${t.choreName} done`}
                        hidden={{ ...hidden, choreId: t.choreId }}
                        variant="secondary"
                      />
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <div className="grid gap-6 sm:grid-cols-2">
        <Card title="Away this week">
          <p className="mb-3 text-sm text-zinc-600 dark:text-zinc-400">
            {data.away.length === 0
              ? "Everyone is around."
              : `Away: ${data.away.map((id) => nameOf.get(id)).join(", ")}.`}
          </p>
          <ActionForm
            action={setAwayAction}
            submitLabel={imAway ? "I'm back this week" : "I'm away this week"}
            hidden={{ ...hidden, away: imAway ? "false" : "true" }}
            variant="secondary"
            showOk
          />
        </Card>

        <Card title="Swaps">
          <ul className="mb-3 flex flex-col gap-2 text-sm">
            {data.swaps.length === 0 ? <li className="text-zinc-500">No swap requests.</li> : null}
            {data.swaps.map((s) => (
              <li key={s.id} className="flex flex-col gap-1">
                <span>
                  {nameOf.get(s.requesterId)} offers {choreName.get(s.choreId)} for {nameOf.get(s.targetId)}&apos;s{" "}
                  {choreName.get(s.targetChoreId)} · {s.status}
                </span>
                {s.status === "pending" && s.targetId === user.id ? (
                  <ActionForm
                    action={acceptSwapAction}
                    submitLabel="Accept swap"
                    hidden={{ householdId: view.id, swapId: s.id }}
                    variant="secondary"
                  />
                ) : null}
              </li>
            ))}
          </ul>
          {mine.length > 0 && theirs.length > 0 ? (
            <ActionForm
              action={requestSwapAction}
              submitLabel="Request swap"
              label="Request swap"
              hidden={hidden}
              showOk
            >
              <label className="flex flex-col gap-1 text-sm">
                My chore
                <select name="choreId" className={inputClass}>
                  {mine.map((t) => (
                    <option key={t.choreId} value={t.choreId}>
                      {t.choreName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Swap for
                <select name="targetChoreId" className={inputClass}>
                  {theirs.map((t) => (
                    <option key={t.choreId} value={t.choreId}>
                      {t.choreName} ({t.memberName})
                    </option>
                  ))}
                </select>
              </label>
            </ActionForm>
          ) : null}
        </Card>
      </div>
    </div>
  );
}

export default function Page(props: PageProps<"/h/[householdId]/chores">) {
  return (
    <Suspense fallback={<Loading what="this week" />}>
      <Week params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
