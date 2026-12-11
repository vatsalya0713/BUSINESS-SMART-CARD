"use client";

import { LuTriangleAlert as AlertTriangle, LuCheck as Check, LuCreditCard as CreditCard, LuDownload as Download } from "react-icons/lu";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DemoDataNotice, PageHeader, SectionCard } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getPlan, getPlanPrice } from "@/config/plans";
import { PricingSection } from "@/features/marketing/pricing-section";
import { formatCurrency, formatDate } from "@/lib/format";
import { services } from "@/services";
import type { BillingInterval, Invoice, PlanId, Subscription, UsageItem } from "@/types";

export function BillingClient({
  initialSub,
  usage,
  invoices,
}: {
  initialSub: Subscription;
  usage: UsageItem[];
  invoices: Invoice[];
}) {
  const [sub, setSub] = useState(initialSub);
  const currentPlan = getPlan(sub.planId);
  const price = getPlanPrice(currentPlan, sub.interval, sub.currency);

  async function handleSelectPlan(planId: PlanId, interval: BillingInterval) {
    const res = await services.billing.changePlan(planId, interval);
    if (res.ok && res.data) {
      setSub(res.data);
      toast.success(`Switched preview to ${getPlan(planId).name} (${interval})`, {
        description: "No payment is charged in Phase 1.",
      });
    } else if (res.error) {
      toast.error(res.error);
    }
  }

  async function handleCancel() {
    const res = await services.billing.cancelSubscription();
    if (res.ok && res.data) {
      setSub(res.data);
      toast.success("Subscription scheduled for cancellation (demo)");
    } else if (res.error) {
      toast.error(res.error);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Billing & Subscription"
        description="Manage your plan entitlements, usage limits and invoices. Real billing arrives in Phase 2."
      />

      <DemoDataNotice>Display-only billing UI — no real payments or invoices are processed in Phase 1.</DemoDataNotice>

      {/* Current Plan + Usage */}
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <SectionCard
          title="Current Plan"
          actions={<StatusBadge status={sub.cancelAtPeriodEnd ? "canceled" : sub.status} />}
        >
          <div className="space-y-4">
            <div className="flex items-baseline justify-between">
              <div>
                <h3 className="type-h2">{currentPlan.name}</h3>
                <p className="text-xs text-muted-foreground capitalize">
                  {sub.interval} billing · Renews {formatDate(sub.currentPeriodEnd)}
                </p>
              </div>
              {price && (
                <p className="text-xl font-semibold tabular-nums">
                  {formatCurrency(price.perMonth, sub.currency)}
                  <span className="text-xs font-normal text-muted-foreground">/mo</span>
                </p>
              )}
            </div>

            <ul className="space-y-1.5 border-t pt-3 text-xs">
              {currentPlan.features.slice(0, 5).map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <Check className="size-3.5 text-primary" /> {f}
                </li>
              ))}
            </ul>

            {sub.cancelAtPeriodEnd ? (
              <p className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
                <AlertTriangle className="size-4 shrink-0" />
                Scheduled to cancel at end of period ({formatDate(sub.currentPeriodEnd)}).
              </p>
            ) : (
              sub.planId !== "free" && (
                <div className="pt-2">
                  <ConfirmDialog
                    trigger={
                      <Button variant="ghost" size="sm" className="text-destructive">
                        Cancel Subscription
                      </Button>
                    }
                    title="Cancel subscription?"
                    description="Your workspace will revert to the Free plan at the end of the billing cycle."
                    confirmText="CANCEL"
                    confirmLabel="Confirm cancellation"
                    destructive
                    onConfirm={handleCancel}
                  />
                </div>
              )
            )}
          </div>
        </SectionCard>

        <SectionCard title="Usage & Entitlements" description="Current consumption against your plan limits">
          <div className="space-y-4">
            {usage.map((u) => {
              const pct = u.limit === "unlimited" ? 25 : u.limit === 0 ? 0 : Math.min(100, Math.round((u.used / u.limit) * 100));
              return (
                <div key={u.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{u.label}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {u.used} / {u.limit === "unlimited" ? "Unlimited" : u.limit}
                    </span>
                  </div>
                  <Progress value={pct} aria-label={u.label} />
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>

      {/* Upgrade Plans */}
      <SectionCard title="Available Plans" description="Compare plans and preview upgrades in INR or USD">
        <PricingSection currentPlanId={sub.planId} onSelectPlan={handleSelectPlan} />
      </SectionCard>

      {/* Invoices */}
      <SectionCard title="Payment History & Invoices" description="Sample invoice history (demo)">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground">
              <tr>
                <th className="py-2.5 pr-4 font-medium">Invoice #</th>
                <th className="py-2.5 pr-4 font-medium">Description</th>
                <th className="py-2.5 pr-4 font-medium">Date</th>
                <th className="py-2.5 pr-4 font-medium">Amount</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 text-right font-medium">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 pr-4 font-mono text-xs">{inv.number}</td>
                  <td className="py-3 pr-4">{inv.description}</td>
                  <td className="py-3 pr-4 text-xs text-muted-foreground">{formatDate(inv.date)}</td>
                  <td className="py-3 pr-4 font-medium tabular-nums">{formatCurrency(inv.amount, inv.currency)}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={inv.status} />
                  </td>
                  <td className="py-3 text-right">
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => toast.info(`Preview receipt ${inv.number} (demo)`)}
                    >
                      <Download /> PDF
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <CreditCard className="size-3.5" /> Payment method UI and GST invoicing connect in Phase 2.
        </p>
      </SectionCard>
    </div>
  );
}
