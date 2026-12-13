import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthForm } from "@/components/AuthForm";
import { Loading } from "@/components/Card";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = { title: "Sign in · Nestmates" };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-12">
        <h1 className="text-2xl font-semibold">Sign in</h1>
        <Suspense fallback={<Loading what="form" />}>
          <AuthForm mode="signin" />
        </Suspense>
      </main>
    </>
  );
}
