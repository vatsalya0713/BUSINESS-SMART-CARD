"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ExternalLink } from "lucide-react";
import { Fragment, type ReactNode } from "react";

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

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  admin: "Admin",
  cards: "My Cards",
  create: "Create",
  edit: "Edit",
  "advanced-editor": "Advanced Editor",
  qr: "QR Manager",
  domains: "Custom Domains",
  billing: "Subscription",
  "nfc-orders": "NFC Orders",
  "audit-logs": "Audit Logs",
};

function labelFor(segment: string) {
  if (SEGMENT_LABELS[segment]) return SEGMENT_LABELS[segment];
  if (/^card_|^[a-z]+_[a-z0-9]+$/.test(segment)) return "Card";
  return segment.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export interface TopbarNotification {
  id: string;
  title: string;
  time: string;
}

export function AppTopbar({ notifications = [], actions }: { notifications?: TopbarNotification[]; actions?: ReactNode }) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((seg, i) => ({ label: labelFor(seg), href: `/${segments.slice(0, i + 1).join("/")}` }));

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
            <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications (${notifications.length} unread)`}>
              <Bell />
              {notifications.length > 0 && <span className="absolute top-2 right-2 size-2 rounded-full bg-primary ring-2 ring-background" />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel className="flex items-center justify-between">
              Notifications <span className="text-xs font-normal text-muted-foreground">Demo</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {notifications.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>}
            {notifications.map((n) => (
              <DropdownMenuItem key={n.id} className="flex-col items-start gap-0.5 py-2">
                <span className="text-sm">{n.title}</span>
                <span className="text-xs text-muted-foreground">{n.time}</span>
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
