import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ActionForm, inputClass } from "@/components/ActionForm";
import { Card, Loading } from "@/components/Card";
import { SiteHeader } from "@/components/SiteHeader";
import { createHouseholdAction } from "@/server/actions";
import { getDb } from "@/server/db";
import { listHouseholdsFor } from "@/server/services/households";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Your households · Nestmates" };

async function Households() {
  const user = await requireUser("/households");
  const households = await listHouseholdsFor(getDb(), user.id);
  return (
    <div className="flex flex-col gap-6">
      <Card title="Your households">
        {households.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            None yet. Create one below, or open an invite link from a roommate.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
            {households.map((h) => (
              <li key={h.id} className="flex items-center justify-between py-2">
                <Link href={`/h/${h.id}`} className="font-medium underline underline-offset-4">
                  {h.name}
                </Link>
                <span className="text-sm text-zinc-500">
                  {h.role} · {h.memberCount} {h.memberCount === 1 ? "member" : "members"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Create a household">
        <ActionForm action={createHouseholdAction} submitLabel="Create household" label="Create household">
          <label className="flex flex-col gap-1 text-sm">
            Household name
            <input name="name" required maxLength={60} placeholder="Maple St 4B" className={inputClass} />
          </label>
        </ActionForm>
      </Card>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
        <Suspense fallback={<Loading what="your households" />}>
          <Households />
        </Suspense>
      </main>
    </>
  );
}
