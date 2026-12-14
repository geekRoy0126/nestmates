import { formatCents } from "@/components/LedgerSummary";
import { monthlyReport, type ChoreCompletion, type DatedExpense } from "@/lib/domain/report";
import type { Chore, Member } from "@/lib/domain/types";

type Props = {
  members: Member[];
  chores: Chore[];
  /** `YYYY-MM` */
  month: string;
  completions: ChoreCompletion[];
  expenses: DatedExpense[];
};

/** "2026-11" → "November 2026". UTC so the server's time zone can't shift the month. */
function monthTitle(month: string): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1, 1)).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** US8: the monthly fairness report, with the lines behind every number (CLAUDE.md decision 5). */
export function FairnessReport({ members, chores, month, completions, expenses }: Props) {
  const report = monthlyReport({ members, month, completions, expenses });
  const nameOf = new Map(members.map((m) => [m.id, m.name]));
  const choreName = new Map(chores.map((c) => [c.id, c.name]));

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-xl font-semibold">{monthTitle(report.month)}</h2>

      <table className="w-full text-left text-sm">
        <thead className="border-b border-zinc-200 dark:border-zinc-800">
          <tr>
            <th scope="col" className="py-2">
              Member
            </th>
            <th scope="col">Effort points</th>
            <th scope="col">Paid</th>
            <th scope="col">Share</th>
            <th scope="col">Net</th>
          </tr>
        </thead>
        <tbody>
          {report.rows.map((row) => (
            <tr key={row.memberId} className="border-b border-zinc-100 dark:border-zinc-900">
              <th scope="row" className="py-2 font-medium">
                {nameOf.get(row.memberId)}
              </th>
              <td>{row.points}</td>
              <td>{formatCents(row.paid)}</td>
              <td>{formatCents(row.owed)}</td>
              <td>{formatCents(row.paid - row.owed)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section aria-labelledby="why" className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <h3 id="why" className="mb-2 font-semibold">
          Why these numbers
        </h3>
        <ul className="flex flex-col gap-3 text-sm">
          {report.rows.map((row) => {
            const name = nameOf.get(row.memberId) ?? row.memberId;
            const headingId = `why-${row.memberId}`;
            return (
              <li key={row.memberId} aria-labelledby={headingId}>
                <p id={headingId} className="font-medium">
                  {name}
                </p>
                <ul className="ml-4 list-disc text-zinc-600 dark:text-zinc-400">
                  {row.choreLines.length === 0 ? (
                    <li>No chores done this month</li>
                  ) : (
                    row.choreLines.map((line, i) => (
                      <li key={`c${i}`}>
                        {choreName.get(line.choreId) ?? line.choreId} on {line.doneOn}: {line.weight}{" "}
                        {line.weight === 1 ? "point" : "points"}
                      </li>
                    ))
                  )}
                  {row.expenseLines.map((line) => (
                    <li key={line.expenseId}>
                      {line.description} on {line.date}: paid {formatCents(line.paid)}, share {formatCents(line.owed)}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
