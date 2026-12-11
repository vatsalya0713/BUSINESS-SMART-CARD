import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LuShieldCheck as ShieldCheck } from "react-icons/lu";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopbar } from "@/components/layout/app-topbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { formatRelative } from "@/lib/format";
import { isPlatformAdminRole } from "@/lib/platform-roles";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: { default: "Super Admin", template: "%s · Admin · Business Smart Card" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const serverServices = getServerServices();
  const [ctx, unreadNotifications] = await Promise.all([
    serverServices.session.getCurrentContext(),
    serverServices.notifications.listUnread({ scope: "admin", limit: 6 }),
  ]);

  if (isSupabaseProviderEnabled()) {
    if (!ctx) {
      redirect("/login?redirectTo=/admin");
    }
    if (!isPlatformAdminRole(ctx.platformRole)) {
      redirect("/dashboard");
    }
  }

  const adminUser = ctx?.user ?? {
    name: "Platform Admin (Demo)",
    email: "admin@businesssmartcard.in",
    avatarUrl: undefined,
  };
  const topbarNotifications = unreadNotifications.map((n) => ({
    id: n.id,
    title: n.title,
    time: formatRelative(n.createdAt),
  }));

  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";

  const isSupportAdmin = isSupabaseProviderEnabled() && ctx?.platformRole === "support_admin";

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar
        variant="admin"
        platformRole={ctx?.platformRole}
        user={adminUser}
        homeHref={isSupportAdmin ? "/admin/support" : "/admin"}
        label="Platform Admin navigation"
        footerCard={
          <div className="mb-1 rounded-lg border bg-subtle p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold">
              <ShieldCheck className="size-3.5 text-primary" />
              {isSupportAdmin ? "Support Operations" : "Super Admin Console"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isSupabaseProviderEnabled()
                ? isSupportAdmin
                  ? "Scoped support administrator session (read-only directory & support tools)."
                  : "Verified super administrator session."
                : "Demo operations UI — enable Supabase provider for live RBAC."}
            </p>
            <Button asChild size="sm" variant="outline" className="mt-2.5 w-full">
              <Link href="/dashboard">User Dashboard</Link>
            </Button>
          </div>
        }
      />
      <SidebarInset className="min-w-0 bg-subtle">
        <AppTopbar
          notifications={topbarNotifications}
          actions={
            <Badge variant="violet" className="hidden sm:inline-flex">
              {isSupportAdmin ? "Support Admin" : "Admin Mode"}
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
