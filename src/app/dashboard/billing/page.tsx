import type { Metadata } from "next";

import { BillingClient } from "@/features/billing/billing-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Billing & Subscription",
};

export default async function BillingPage() {
  const serverServices = getServerServices();
  const [sub, usage, invoices] = await Promise.all([
    serverServices.billing.getSubscription(),
    serverServices.billing.getUsage(),
    serverServices.billing.listInvoices(),
  ]);
  return <BillingClient initialSub={sub} usage={usage} invoices={invoices} />;
}
