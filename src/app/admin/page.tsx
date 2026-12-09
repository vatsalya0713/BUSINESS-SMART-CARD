import type { Metadata } from "next";

import { AdminOverviewClient } from "@/features/admin/admin-overview-client";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function AdminOverviewPage() {
  const [metrics, users, orders] = await Promise.all([
    services.admin.getMetrics(),
    services.admin.listUsers(),
    services.admin.listNfcOrders(),
  ]);

  return <AdminOverviewClient metrics={metrics} users={users} orders={orders} />;
}
