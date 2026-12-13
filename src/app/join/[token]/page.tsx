import type { Metadata } from "next";
import { Suspense } from "react";

import { ActionForm } from "@/components/ActionForm";
import { Card, Loading } from "@/components/Card";
import { SiteHeader } from "@/components/SiteHeader";
import { joinAction } from "@/server/actions";
import { getDb } from "@/server/db";
import { peekInvite } from "@/server/services/households";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Join a household · Nestmates", robots: { index: false } };

async function Join({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await requireUser(`/join/${encodeURIComponent(token)}`);
  const invite = await peekInvite(getDb(), token);
  if (!invite) {
    return (
      <Card title="Invite not valid">
        <p className="text-sm">This invite link is not valid any more. Ask your household admin for a new one.</p>
      </Card>
    );
  }
  return (
    <Card title={`Join ${invite.name}?`} id="join">
      <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
        {invite.memberCount} of 8 members. You will join as a roommate.
      </p>
      <ActionForm action={joinAction} submitLabel="Join household" hidden={{ token }} label="Join household" />
    </Card>
  );
}

export default function Page(props: PageProps<"/join/[token]">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12">
        <Suspense fallback={<Loading what="invite" />}>
          <Join params={props.params} />
        </Suspense>
      </main>
    </>
  );
}
