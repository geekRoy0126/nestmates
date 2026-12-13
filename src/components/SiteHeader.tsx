import Link from "next/link";
import { Suspense } from "react";

import { signOutAction } from "@/server/actions";
import { getCurrentUser } from "@/server/session";

async function Account() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Link href="/signin" className="text-sm font-medium underline underline-offset-4">
        Sign in
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-zinc-600 dark:text-zinc-400">{user.name}</span>
      <form action={signOutAction}>
        <button type="submit" className="underline underline-offset-4">
          Sign out
        </button>
      </form>
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <Link href="/households" className="font-semibold tracking-tight">
          Nestmates
        </Link>
        <Suspense fallback={<span className="text-sm text-zinc-400">…</span>}>
          <Account />
        </Suspense>
      </div>
    </header>
  );
}
