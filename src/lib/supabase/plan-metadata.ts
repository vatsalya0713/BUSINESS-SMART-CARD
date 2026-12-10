import type { BillingInterval, CurrencyCode, PlanId, Subscription } from "@/types";

export interface ParsedPlanMetadata {
  planId: PlanId;
  interval: BillingInterval;
  currency: Extract<CurrencyCode, "INR" | "USD">;
  status: Subscription["status"];
  currentPeriodEnd: string;
}

const VALID_PLAN_IDS: ReadonlySet<string> = new Set(["free", "pro", "business", "enterprise"]);
const VALID_INTERVALS: ReadonlySet<string> = new Set(["monthly", "yearly"]);
const VALID_CURRENCIES: ReadonlySet<string> = new Set(["INR", "USD"]);
const VALID_STATUSES: ReadonlySet<string> = new Set(["active", "trialing", "past_due", "canceled"]);

const PLAN_RANK: Record<PlanId, number> = {
  free: 0,
  pro: 1,
  business: 2,
  enterprise: 3,
};

function defaultPeriodEnd(interval: BillingInterval): string {
  const days = interval === "yearly" ? 365 : 30;
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

function isValidIsoTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || value.trim().length < 10) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
}

/**
 * Parses server-controlled billing metadata exclusively from `auth.users.app_metadata`.
 * Never reads client-writable `user_metadata`.
 */
export function parsePlanMetadata(appMetadata: unknown): ParsedPlanMetadata {
  const record =
    appMetadata && typeof appMetadata === "object" && !Array.isArray(appMetadata)
      ? (appMetadata as Record<string, unknown>)
      : {};

  const planId =
    typeof record.plan_id === "string" && VALID_PLAN_IDS.has(record.plan_id)
      ? (record.plan_id as PlanId)
      : "free";

  const interval =
    typeof record.billing_interval === "string" && VALID_INTERVALS.has(record.billing_interval)
      ? (record.billing_interval as BillingInterval)
      : "monthly";

  const currency =
    typeof record.billing_currency === "string" && VALID_CURRENCIES.has(record.billing_currency)
      ? (record.billing_currency as Extract<CurrencyCode, "INR" | "USD">)
      : "INR";

  const status =
    typeof record.plan_status === "string" && VALID_STATUSES.has(record.plan_status)
      ? (record.plan_status as Subscription["status"])
      : "active";

  const currentPeriodEnd = isValidIsoTimestamp(record.plan_period_end)
    ? new Date(record.plan_period_end).toISOString()
    : defaultPeriodEnd(interval);

  return {
    planId,
    interval,
    currency,
    status,
    currentPeriodEnd,
  };
}

/**
 * Resolves the effective plan tier between a user's personal server-assigned plan
 * and their active organization's plan, returning whichever tier grants higher entitlements.
 */
export function resolveEffectivePlanId(personalPlanId: PlanId, orgPlanId?: PlanId | null): PlanId {
  if (!orgPlanId) return personalPlanId;
  return PLAN_RANK[orgPlanId] > PLAN_RANK[personalPlanId] ? orgPlanId : personalPlanId;
}
