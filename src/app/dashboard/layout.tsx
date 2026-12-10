import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopbar } from "@/components/layout/app-topbar";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { getPlan } from "@/config/plans";
import { formatRelative } from "@/lib/format";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Dashboard · Business Smart Card" },
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const serverServices = getServerServices();
  const [ctx, unreadNotifications, usage] = await Promise.all([
    serverServices.session.getCurrentContext(),
    serverServices.notifications.listUnread({ scope: "dashboard", limit: 6 }),
    serverServices.billing.getUsage(),
  ]);

  if (isSupabaseProviderEnabled() && !ctx) {
    redirect("/login?redirectTo=/dashboard");
  }

  const activePlan = getPlan(ctx?.user.planId ?? "free");
  const cardsUsage = usage.find((u) => u.key === "cards");
  const cardsSummary = cardsUsage
    ? `${cardsUsage.used} of ${cardsUsage.limit === "unlimited" ? "Unlimited" : cardsUsage.limit} cards used.`
    : null;
  const planSubtitle =
    activePlan.id === "business" || activePlan.id === "enterprise"
      ? "All 16 templates & team features active."
      : "Upgrade to Business for team cards.";

  const user = ctx?.user ?? {
    name: "Guest Demo",
    email: "demo@businesssmartcard.in",
    avatarUrl: undefined,
  };
  const teamRole = ctx?.activeTeamRole ?? "employee";
  const topbarNotifications = unreadNotifications.map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    href: n.href,
    time: formatRelative(n.createdAt),
  }));

  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar
        variant="dashboard"
        teamRole={teamRole}
        user={user}
        homeHref="/dashboard"
        primaryAction={{ label: "Create New Card", href: "/dashboard/cards/create" }}
        footerCard={
          <div className="mb-1 rounded-lg border bg-subtle p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold">
              <Sparkles className="size-3.5 text-violet" /> {activePlan.name} plan
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {cardsSummary ? `${cardsSummary} ` : ""}
              {planSubtitle}
            </p>
            <Button asChild size="sm" variant="outline" className="mt-2.5 w-full">
              <Link href="/dashboard/billing">View plans</Link>
            </Button>
          </div>
        }
      />
      <SidebarInset className="min-w-0 bg-subtle">
        <AppTopbar notifications={topbarNotifications} />
        <div id="main-content" className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
