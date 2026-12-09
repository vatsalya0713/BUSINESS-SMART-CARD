"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PLANS, SUPPORTED_CURRENCIES, getPlanPrice, yearlySavingsPercent } from "@/config/plans";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BillingInterval, CurrencyCode, PlanId } from "@/types";

export function PricingSection({
  currentPlanId,
  onSelectPlan,
  showCurrencyToggle = true,
}: {
  currentPlanId?: PlanId;
  onSelectPlan?: (planId: PlanId, interval: BillingInterval) => void;
  showCurrencyToggle?: boolean;
}) {
  const [interval, setInterval] = useState<BillingInterval>("yearly");
  const [currency, setCurrency] = useState<CurrencyCode>("INR");
  const savings = yearlySavingsPercent(currency);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <div className="inline-flex items-center rounded-lg border bg-card p-1" role="group" aria-label="Billing interval">
          <button
            type="button"
            onClick={() => setInterval("monthly")}
            className={cn(
              "rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors",
              interval === "monthly" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setInterval("yearly")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors",
              interval === "yearly" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            Yearly
            {savings > 0 && (
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                  interval === "yearly" ? "bg-white/20 text-white" : "bg-success/15 text-success",
                )}
              >
                Save {savings}%
              </span>
            )}
          </button>
        </div>

        {showCurrencyToggle && (
          <div className="inline-flex items-center rounded-lg border bg-card p-1" role="group" aria-label="Display currency">
            {SUPPORTED_CURRENCIES.map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrency(cur)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  currency === cur ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {cur}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan) => {
          const price = getPlanPrice(plan, interval, currency);
          const isCurrent = currentPlanId === plan.id;
          return (
            <div
              key={plan.id}
              className={cn(
                "flex flex-col rounded-2xl border bg-card p-6 shadow-xs",
                plan.highlighted && "border-primary ring-1 ring-primary",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="type-h3">{plan.name}</h3>
                {plan.badge && <Badge>{plan.badge}</Badge>}
              </div>
              <p className="type-body-sm mt-2 min-h-10 text-muted-foreground">{plan.description}</p>

              <div className="mt-5 border-b pb-5">
                {price ? (
                  <div>
                    <span className="text-3xl font-semibold tracking-tight tabular-nums">
                      {formatCurrency(price.perMonth, currency)}
                    </span>
                    <span className="text-xs text-muted-foreground"> / month</span>
                    {interval === "yearly" && price.total > 0 && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Billed {formatCurrency(price.total, currency)} yearly
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    <span className="text-2xl font-semibold tracking-tight">Custom</span>
                    <p className="mt-1 text-xs text-muted-foreground">Volume pricing &amp; SLA</p>
                  </div>
                )}
              </div>

              <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6">
                {onSelectPlan ? (
                  <Button
                    type="button"
                    variant={isCurrent ? "outline" : plan.highlighted ? "default" : "outline"}
                    className="w-full"
                    disabled={isCurrent}
                    onClick={() => onSelectPlan(plan.id, interval)}
                  >
                    {isCurrent ? "Current Plan" : plan.cta}
                  </Button>
                ) : (
                  <Button variant={plan.highlighted ? "default" : "outline"} className="w-full" asChild>
                    <Link href={plan.id === "enterprise" ? "/contact" : "/signup"}>{plan.cta}</Link>
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
