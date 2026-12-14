import type { Metadata } from "next";
import Link from "next/link";

import { FairnessReport } from "@/components/FairnessReport";
import { DEMO_REPORT_MONTH, demoChores, demoCompletions, demoDatedExpenses, demoMembers } from "@/lib/demo/household";

export const metadata: Metadata = { title: "Fairness report · Nestmates" };

export default function ReportPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10">
      <div>
        <Link href="/" className="text-sm text-zinc-500 hover:underline">
          ← Nestmates
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">Monthly fairness report</h1>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
          Effort points and money for each roommate this month, so an imbalance shows up early. Every number lists the
          chores and expenses behind it.
        </p>
      </div>
      <FairnessReport
        members={demoMembers}
        chores={demoChores}
        month={DEMO_REPORT_MONTH}
        completions={demoCompletions}
        expenses={demoDatedExpenses}
      />
    </main>
  );
}
