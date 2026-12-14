import Link from "next/link";

import { SiteHeader } from "@/components/SiteHeader";

const features = [
  ["Fair chore rotation", "Each week every chore goes to whoever has the fewest effort points so far — and says why."],
  ["Bills split to the cent", "Even, by shares or exact amounts. Integer cents, no rounding drift."],
  ["Explained balances", "Every balance comes with the line items that produce it."],
  ["Settle in the fewest transfers", "The provably minimal set of payments that zeroes everyone out."],
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-4 py-16">
        <div className="flex flex-col gap-4">
          <h1 className="text-4xl font-semibold tracking-tight">Fair chores and clear bills for shared apartments.</h1>
          <p className="text-lg text-zinc-600 dark:text-zinc-400">
            Nestmates rotates chores by effort, splits bills to the cent, and shows every roommate why their balance is
            what it is.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="rounded-md bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800"
            >
              Get started
            </Link>
            <Link
              href="/signin"
              className="rounded-md border border-zinc-300 px-4 py-2 font-medium dark:border-zinc-700"
            >
              Sign in
            </Link>
          </div>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {features.map(([title, text]) => (
            <li key={title} className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
              <h2 className="font-semibold">{title}</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{text}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Try it without an account:{" "}
          <Link href="/chores" className="underline underline-offset-4">
            chore rotation demo
          </Link>{" "}
          ·{" "}
          <Link href="/ledger" className="underline underline-offset-4">
            bills demo
          </Link>{" "}
          ·{" "}
          <Link href="/report" className="underline underline-offset-4">
            fairness report demo
          </Link>
        </p>
      </main>
    </>
  );
}
