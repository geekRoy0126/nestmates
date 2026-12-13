import { Suspense } from "react";

import { HouseholdNav } from "@/components/HouseholdNav";
import { SiteHeader } from "@/components/SiteHeader";

export default function HouseholdLayout({ children }: LayoutProps<"/h/[householdId]">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8">
        <Suspense fallback={<div className="h-9" />}>
          <HouseholdNav />
        </Suspense>
        {children}
      </main>
    </>
  );
}
