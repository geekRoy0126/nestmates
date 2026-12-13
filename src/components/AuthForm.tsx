"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";

import { signInAction, signUpAction } from "@/server/actions";

import { inputClass } from "./ActionForm";

export function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const next = useSearchParams().get("next") ?? "/households";
  const [state, action, pending] = useActionState(mode === "signin" ? signInAction : signUpAction, undefined);
  const other = mode === "signin" ? "/signup" : "/signin";
  return (
    <form action={action} className="flex flex-col gap-4" aria-label={mode === "signin" ? "Sign in" : "Create account"}>
      <input type="hidden" name="next" value={next} />
      {mode === "signup" ? (
        <label className="flex flex-col gap-1 text-sm">
          Name
          <input name="name" required maxLength={40} autoComplete="name" className={inputClass} />
        </label>
      ) : null}
      <label className="flex flex-col gap-1 text-sm">
        Email
        <input name="email" type="email" required autoComplete="email" className={inputClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Password
        <input
          name="password"
          type="password"
          required
          minLength={mode === "signup" ? 10 : 1}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          className={inputClass}
        />
      </label>
      {state?.error ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
      >
        {pending ? "Working…" : mode === "signin" ? "Sign in" : "Create account"}
      </button>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {mode === "signin" ? "New here? " : "Already have an account? "}
        <Link href={`${other}?next=${encodeURIComponent(next)}`} className="underline underline-offset-4">
          {mode === "signin" ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </form>
  );
}
