import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopbar } from "@/components/layout/app-topbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { DEMO_SUPER_ADMIN } from "@/mocks/users";

export const metadata: Metadata = {
  title: { default: "Super Admin", template: "%s · Admin · Business Smart Card" },
  robots: { index: false, follow: false },
};

const ADMIN_NOTIFICATIONS = [
  { id: "an_1", title: "Urgent ticket TKT-898 opened by Vikramaditya Sen", time: "20 minutes ago" },
  { id: "an_2", title: "New NFC Metal Black order NFC-4821 pending engraving", time: "1 hour ago" },
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar
        variant="admin"
        user={DEMO_SUPER_ADMIN}
        homeHref="/admin"
        label="Super Admin navigation"
        footerCard={
          <div className="mb-1 rounded-lg border bg-subtle p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold">
              <ShieldCheck className="size-3.5 text-primary" /> Super Admin Console
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Phase 1 platform operations demo.</p>
            <Button asChild size="sm" variant="outline" className="mt-2.5 w-full">
              <Link href="/dashboard">User Dashboard</Link>
            </Button>
          </div>
        }
      />
      <SidebarInset className="min-w-0 bg-subtle">
        <AppTopbar
          notifications={ADMIN_NOTIFICATIONS}
          actions={
            <Badge variant="violet" className="hidden sm:inline-flex">
              Admin Mode
            </Badge>
          }
        />
        <div id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
