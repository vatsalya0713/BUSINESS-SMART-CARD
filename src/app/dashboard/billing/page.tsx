import type { Metadata } from "next";

import { BillingClient } from "@/features/billing/billing-client";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "Billing & Subscription",
};

export default async function BillingPage() {
  const [sub, usage, invoices] = await Promise.all([
    services.billing.getSubscription(),
    services.billing.getUsage(),
    services.billing.listInvoices(),
  ]);
  return <BillingClient initialSub={sub} usage={usage} invoices={invoices} />;
}
