"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

const tabs = [
  { href: "", label: "Overview" },
  { href: "/chores", label: "Chores" },
  { href: "/money", label: "Bills" },
  { href: "/admin", label: "Admin" },
];

export function HouseholdNav() {
  const { householdId } = useParams<{ householdId: string }>();
  const pathname = usePathname();
  const base = `/h/${householdId}`;
  return (
    <nav aria-label="Household">
      <ul className="flex gap-1 border-b border-zinc-200 text-sm dark:border-zinc-800">
        {tabs.map((t) => {
          const href = `${base}${t.href}`;
          const current = pathname === href;
          return (
            <li key={t.label}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={`inline-block border-b-2 px-3 py-2 ${current ? "border-emerald-700 font-medium" : "border-transparent text-zinc-600 hover:text-zinc-900 dark:text-zinc-400"}`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
