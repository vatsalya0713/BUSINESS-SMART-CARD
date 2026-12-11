"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LuBell as Bell, LuCheckCheck as CheckCheck, LuExternalLink as ExternalLink } from "react-icons/lu";
import { Fragment, useState, type ReactNode } from "react";

import { ThemeToggle } from "@/components/shared/theme-toggle";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { services } from "@/services";

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  admin: "Admin",
  cards: "My Cards",
  create: "Create",
  edit: "Edit",
  "advanced-editor": "Advanced Editor",
  leads: "Leads",
  contacts: "Contacts",
  qr: "QR Manager",
  domains: "Custom Domains",
  billing: "Subscription",
  "nfc-orders": "NFC Orders",
  "audit-logs": "Audit Logs",
};

function labelFor(segment: string) {
  if (SEGMENT_LABELS[segment]) return SEGMENT_LABELS[segment];
  if (/^card_|^[a-z]+_[a-z0-9]+$/.test(segment) || /^[0-9a-f-]{36}$/i.test(segment)) return "Detail";
  return segment.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export interface TopbarNotification {
  id: string;
  title: string;
  body?: string;
  time: string;
  href?: string;
}

export function AppTopbar({ notifications = [], actions }: { notifications?: TopbarNotification[]; actions?: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [items, setItems] = useState<TopbarNotification[]>(notifications);
  const isSupabase = isSupabaseProviderEnabled();
  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((seg, i) => ({ label: labelFor(seg), href: `/${segments.slice(0, i + 1).join("/")}` }));

  async function handleNotificationClick(n: TopbarNotification) {
    setItems((prev) => prev.filter((item) => item.id !== n.id));
    await services.notifications.markRead(n.id);
    if (n.href) {
      router.push(n.href);
    }
  }

  async function handleMarkAllRead() {
    if (items.length === 0) return;
    setItems([]);
    await services.notifications.markAllRead({
      scope: pathname.startsWith("/admin") ? "admin" : "dashboard",
    });
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/70 sm:px-4">
      <SidebarTrigger className="-ml-1 size-9" aria-label="Toggle sidebar" />
      <Separator orientation="vertical" className="mx-1 h-5!" />
      <Breadcrumb className="min-w-0 flex-1">
        <BreadcrumbList className="flex-nowrap">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            const hiddenClass = i < crumbs.length - 2 ? "hidden md:inline-flex" : "min-w-0";
            return (
              <Fragment key={c.href}>
                <BreadcrumbItem className={hiddenClass}>
                  {last ? (
                    <BreadcrumbPage className="truncate">{c.label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link href={c.href}>{c.label}</Link>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {!last && <BreadcrumbSeparator className={i < crumbs.length - 2 ? "hidden md:list-item" : undefined} />}
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="flex items-center gap-1">
        {actions}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications (${items.length} unread)`}>
              <Bell />
              {items.length > 0 && <span className="absolute top-2 right-2 size-2 rounded-full bg-primary ring-2 ring-background" />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                Notifications
                {!isSupabase && <span className="text-xs font-normal text-muted-foreground">Demo</span>}
              </span>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                >
                  <CheckCheck className="size-3" /> Mark all read
                </button>
              )}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {items.length === 0 && (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>
            )}
            {items.map((n) => (
              <DropdownMenuItem
                key={n.id}
                onSelect={() => void handleNotificationClick(n)}
                className="cursor-pointer flex-col items-start gap-0.5 py-2"
              >
                <span className="text-sm font-medium">{n.title}</span>
                {n.body && <span className="line-clamp-1 text-xs text-muted-foreground">{n.body}</span>}
                <span className="text-[11px] text-muted-foreground">{n.time}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <ThemeToggle />
        <Button variant="ghost" size="icon" asChild className="hidden sm:inline-flex">
          <Link href="/" aria-label="Open marketing site">
            <ExternalLink />
          </Link>
        </Button>
      </div>
    </header>
  );
}
