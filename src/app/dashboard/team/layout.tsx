"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/shared/states";
import { cn } from "@/lib/utils";

const TEAM_TABS = [
  { label: "Organization Overview", href: "/dashboard/team", exact: true },
  { label: "Members", href: "/dashboard/team/members", exact: false },
  { label: "Invitations", href: "/dashboard/team/invitations", exact: false },
];

export default function TeamLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organization"
        title="Team & Organization"
        description="Manage company branding, departments, roles and employee digital business cards."
      />
      <nav aria-label="Team sections" className="flex gap-1 border-b">
        {TEAM_TABS.map((t) => {
          const active = t.exact ? pathname === t.href : pathname.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
                active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
