import type { ServiceResult } from "@/services/errors";
import type {
  BillingInterval,
  CheckoutSessionResult,
  CurrencyCode,
  Invoice,
  NfcOrder,
  PlanEntitlements,
  PlanId,
  PortalSessionResult,
  Subscription,
  UsageItem,
} from "@/types";

export interface TenantBillingRef {
  ownerId?: string;
  organizationId?: string;
}

export interface CreateNfcOrderInput {
  cardId: string;
  cardType: NfcOrder["cardType"];
  quantity: number;
  recipientName: string;
  phone?: string;
  city: string;
}

export interface BillingService {
  getSubscription(tenant?: TenantBillingRef): Promise<Subscription>;
  getEntitlements(tenant?: TenantBillingRef): Promise<PlanEntitlements>;
  getUsage(tenant?: TenantBillingRef): Promise<UsageItem[]>;
  listInvoices(tenant?: TenantBillingRef): Promise<Invoice[]>;
  changePlan(planId: PlanId, interval: BillingInterval): Promise<ServiceResult<Subscription>>;
  cancelSubscription(): Promise<ServiceResult<Subscription>>;
  /** Mock checkout / billing portal preparation — returns explicit demo notice. */
  createCheckoutSession(
    planId: PlanId,
    interval: BillingInterval,
    currency?: CurrencyCode,
  ): Promise<ServiceResult<CheckoutSessionResult>>;
  createPortalSession(): Promise<ServiceResult<PortalSessionResult>>;
  listNfcOrders(query?: { cardId?: string; limit?: number }): Promise<NfcOrder[]>;
  createNfcOrder(input: CreateNfcOrderInput): Promise<ServiceResult<NfcOrder>>;
}
