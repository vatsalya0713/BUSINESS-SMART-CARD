"use client";

import { LuCheck as Check } from "react-icons/lu";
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
        <div className="inline-flex items-center rounded-full border bg-ivory p-1 dark:bg-secondary" role="group" aria-label="Billing interval">
          <button
            type="button"
            onClick={() => setInterval("monthly")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-medium transition-colors",
              interval === "monthly" ? "bg-navy text-white dark:bg-gold dark:text-navy" : "text-muted-foreground hover:text-foreground",
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setInterval("yearly")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors",
              interval === "yearly" ? "bg-navy text-white dark:bg-gold dark:text-navy" : "text-muted-foreground hover:text-foreground",
            )}
          >
            Yearly
            {savings > 0 && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                  interval === "yearly" ? "bg-gold/25 text-gold-light dark:bg-navy/20 dark:text-navy" : "bg-forest/15 text-forest dark:text-emerald-300",
                )}
              >
                Save {savings}%
              </span>
            )}
          </button>
        </div>

        {showCurrencyToggle && (
          <div className="inline-flex items-center rounded-full border bg-ivory p-1 dark:bg-secondary" role="group" aria-label="Display currency">
            {SUPPORTED_CURRENCIES.map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrency(cur)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                  currency === cur ? "bg-navy text-white dark:bg-gold dark:text-navy" : "text-muted-foreground hover:text-foreground",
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
          const isHighlighted = Boolean(plan.highlighted);
          return (
            <div
              key={plan.id}
              className={cn(
                "flex flex-col rounded-2xl border p-6 transition-shadow",
                isHighlighted
                  ? "border-gold/55 bg-navy text-ivory shadow-xl ring-1 ring-gold/40 dark:bg-midnight"
                  : "border-border bg-card shadow-xs hover:shadow-md",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className={cn("font-editorial text-xl font-semibold", isHighlighted ? "text-ivory" : "text-foreground")}>
                  {plan.name}
                </h3>
                {plan.badge && (
                  <Badge variant={isHighlighted ? "gold" : "secondary"}>{plan.badge}</Badge>
                )}
              </div>
              <p className={cn("type-body-sm mt-2 min-h-10", isHighlighted ? "text-ivory/80" : "text-muted-foreground")}>
                {plan.description}
              </p>

              <div className={cn("mt-5 border-b pb-5", isHighlighted ? "border-white/15" : "border-border")}>
                {price ? (
                  <div>
                    <span className={cn("text-3xl font-semibold tracking-tight tabular-nums", isHighlighted ? "text-white" : "text-foreground")}>
                      {formatCurrency(price.perMonth, currency)}
                    </span>
                    <span className={cn("text-xs", isHighlighted ? "text-ivory/70" : "text-muted-foreground")}> / month</span>
                    {interval === "yearly" && price.total > 0 && (
                      <p className={cn("mt-1 text-xs", isHighlighted ? "text-gold-light" : "text-muted-foreground")}>
                        Billed {formatCurrency(price.total, currency)} yearly
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    <span className={cn("text-2xl font-semibold tracking-tight", isHighlighted ? "text-white" : "text-foreground")}>
                      Custom
                    </span>
                    <p className={cn("mt-1 text-xs", isHighlighted ? "text-ivory/75" : "text-muted-foreground")}>
                      Volume pricing &amp; SLA
                    </p>
                  </div>
                )}
              </div>

              <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className={cn("mt-0.5 size-4 shrink-0", isHighlighted ? "text-gold-light" : "text-gold")} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6">
                {onSelectPlan ? (
                  <Button
                    type="button"
                    variant={isCurrent ? "outline" : isHighlighted ? "gold" : "outline"}
                    className={cn(
                      "w-full",
                      isHighlighted && isCurrent && "border-white/25 bg-transparent text-white hover:bg-white/10",
                    )}
                    disabled={isCurrent}
                    onClick={() => onSelectPlan(plan.id, interval)}
                  >
                    {isCurrent ? "Current Plan" : plan.cta}
                  </Button>
                ) : (
                  <Button
                    variant={isHighlighted ? "gold" : "outline"}
                    className={cn("w-full", !isHighlighted && "bg-card")}
                    asChild
                  >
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
