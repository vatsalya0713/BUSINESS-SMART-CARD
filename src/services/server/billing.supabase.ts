import "server-only";

import { getPlan } from "@/config/plans";
import { parsePlanMetadata } from "@/lib/supabase/plan-metadata";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { BillingService } from "@/services/contracts/billing.contract";
import { errResult } from "@/services/errors";
import type { PlanEntitlements, Subscription, UsageItem } from "@/types";

import { supabaseServerSessionService } from "./session.supabase";

function notImplemented<T = never>(feature: string) {
  return Promise.resolve(
    errResult<T>(
      "NOT_IMPLEMENTED",
      `${feature} is not enabled yet in Supabase mode.`,
    ),
  );
}

function defaultFreeSubscription(): Subscription {
  return {
    planId: "free",
    interval: "monthly",
    status: "active",
    currentPeriodEnd: new Date(Date.now() + 30 * 86_400_000).toISOString(),
    cancelAtPeriodEnd: false,
    currency: "INR",
  };
}

export const supabaseServerBillingService = {
  async getSubscription(): Promise<Subscription> {
    const supabase = await getSupabaseServerClient();
    const [
      {
        data: { user: authUser },
      },
      ctx,
    ] = await Promise.all([
      supabase.auth.getUser(),
      supabaseServerSessionService.getCurrentContext(),
    ]);

    if (!authUser) {
      return defaultFreeSubscription();
    }

    const personalPlan = parsePlanMetadata(authUser.app_metadata);
    const effectivePlanId = ctx?.user.planId ?? personalPlan.planId;

    return {
      planId: effectivePlanId,
      interval: personalPlan.interval,
      status: personalPlan.status,
      currentPeriodEnd: personalPlan.currentPeriodEnd,
      cancelAtPeriodEnd: false,
      currency: personalPlan.currency,
    };
  },

  async getEntitlements(): Promise<PlanEntitlements> {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    return structuredClone(getPlan(ctx?.user.planId ?? "free").entitlements);
  },

  async getUsage(): Promise<UsageItem[]> {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return [];

    const supabase = await getSupabaseServerClient();
    const thirtyDaysAgoIso = new Date(Date.now() - 30 * 86_400_000).toISOString();

    const [cardsRes, leadsRes] = await Promise.all([
      supabase
        .from("business_cards")
        .select("id", { count: "exact", head: true })
        .eq("owner_user_id", ctx.user.id)
        .neq("status", "archived"),
      supabase
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("owner_user_id", ctx.user.id)
        .gte("created_at", thirtyDaysAgoIso),
    ]);

    const activeCardsCount = cardsRes.count ?? 0;
    const monthlyLeadsCount = leadsRes.count ?? 0;
    const seatsUsed = ctx.activeOrganization?.seatsUsed ?? 1;

    return [
      {
        key: "cards",
        label: "Digital business cards",
        used: activeCardsCount,
        limit: ctx.entitlements.cards,
      },
      {
        key: "leads",
        label: "Enquiries this month",
        used: monthlyLeadsCount,
        limit: ctx.entitlements.leadsPerMonth,
      },
      {
        key: "seats",
        label: "Team seats",
        used: seatsUsed,
        limit: ctx.entitlements.teamSeats,
      },
    ];
  },

  listInvoices: async () => [],
  changePlan: () => notImplemented("Live subscription billing"),
  cancelSubscription: () => notImplemented("Live subscription cancellation"),
  createCheckoutSession: () => notImplemented("Payment gateway checkout"),
  createPortalSession: () => notImplemented("Customer billing portal"),
  listNfcOrders: async () => [],
  createNfcOrder: () => notImplemented("NFC card order checkout"),
} satisfies BillingService;
