import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Sparkles } from "lucide-react";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopbar } from "@/components/layout/app-topbar";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { DEMO_TEAM_ROLE } from "@/mocks/users";
import { services } from "@/services";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Dashboard · Business Smart Card" },
  robots: { index: false, follow: false },
};

const NOTIFICATIONS = [
  { id: "n1", title: "New enquiry from Rohit Bansal on “Aditi Sharma — Consulting”", time: "12 minutes ago" },
  { id: "n2", title: "Your card was scanned 18 times yesterday", time: "Today, 9:00 AM" },
  { id: "n3", title: "Kunal Joshi accepted your team invitation", time: "Yesterday" },
];

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await services.session.getCurrentUser();
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar
        variant="dashboard"
        teamRole={DEMO_TEAM_ROLE}
        user={user}
        homeHref="/dashboard"
        primaryAction={{ label: "Create New Card", href: "/dashboard/cards/create" }}
        footerCard={
          <div className="mb-1 rounded-lg border bg-subtle p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold">
              <Sparkles className="size-3.5 text-violet" /> Pro plan
            </p>
            <p className="mt-1 text-xs text-muted-foreground">4 of 5 cards used. Upgrade to Business for team cards.</p>
            <Button asChild size="sm" variant="outline" className="mt-2.5 w-full">
              <Link href="/dashboard/billing">View plans</Link>
            </Button>
          </div>
        }
      />
      <SidebarInset className="min-w-0 bg-subtle">
        <AppTopbar notifications={NOTIFICATIONS} />
        <div id="main-content" className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
