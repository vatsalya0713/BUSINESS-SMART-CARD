import type { Metadata } from "next";

import { AdminOverviewClient } from "@/features/admin/admin-overview-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function AdminOverviewPage() {
  const serverServices = getServerServices();
  const [metrics, users, orders] = await Promise.all([
    serverServices.admin.getMetrics(),
    serverServices.admin.listUsers(),
    serverServices.admin.listNfcOrders(),
  ]);

  return <AdminOverviewClient metrics={metrics} users={users} orders={orders} />;
}
