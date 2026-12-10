import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminOverviewClient } from "@/features/admin/admin-overview-client";
import { canAccessAdminPath, getDefaultAdminLandingPath } from "@/lib/platform-roles";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function AdminOverviewPage() {
  const serverServices = getServerServices();
  if (isSupabaseProviderEnabled()) {
    const ctx = await serverServices.session.getCurrentContext();
    if (!ctx || !canAccessAdminPath(ctx.platformRole, "/admin")) {
      redirect(ctx ? getDefaultAdminLandingPath(ctx.platformRole) : "/login?redirectTo=/admin");
    }
  }

  const [metrics, users, orders] = await Promise.all([
    serverServices.admin.getMetrics(),
    serverServices.admin.listUsers(),
    serverServices.admin.listNfcOrders(),
  ]);

  return <AdminOverviewClient metrics={metrics} users={users} orders={orders} />;
}
