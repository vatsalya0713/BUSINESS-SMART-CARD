"use server";

import type { CreateNfcOrderInput, TenantBillingRef } from "@/services/contracts/billing.contract";
import { getServerServices } from "@/services/server";
import type { BillingInterval, CurrencyCode, PlanId } from "@/types";

export async function getSubscriptionAction(tenant?: TenantBillingRef) {
  return getServerServices().billing.getSubscription(tenant);
}

export async function getEntitlementsAction(tenant?: TenantBillingRef) {
  return getServerServices().billing.getEntitlements(tenant);
}

export async function getUsageAction(tenant?: TenantBillingRef) {
  return getServerServices().billing.getUsage(tenant);
}

export async function listInvoicesAction(tenant?: TenantBillingRef) {
  return getServerServices().billing.listInvoices(tenant);
}

export async function changePlanAction(planId: PlanId, interval: BillingInterval) {
  return getServerServices().billing.changePlan(planId, interval);
}

export async function cancelSubscriptionAction() {
  return getServerServices().billing.cancelSubscription();
}

export async function createCheckoutSessionAction(
  planId: PlanId,
  interval: BillingInterval,
  currency?: CurrencyCode,
) {
  return getServerServices().billing.createCheckoutSession(planId, interval, currency);
}

export async function createPortalSessionAction() {
  return getServerServices().billing.createPortalSession();
}

export async function listNfcOrdersAction(query?: { cardId?: string; limit?: number }) {
  return getServerServices().billing.listNfcOrders(query);
}

export async function createNfcOrderAction(input: CreateNfcOrderInput) {
  return getServerServices().billing.createNfcOrder(input);
}
