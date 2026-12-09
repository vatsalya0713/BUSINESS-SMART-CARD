import { getPlan, getPlanPrice } from "@/config/plans";
import { createCheckoutSessionSchema, createNfcOrderSchema } from "@/lib/validations";
import { MOCK_NFC_ORDERS } from "@/mocks/admin";
import { MOCK_INVOICES, MOCK_SUBSCRIPTION, MOCK_USAGE } from "@/mocks/billing";
import { errResult, okResult } from "@/services/errors";
import type { NfcOrder, Subscription } from "@/types";

import type { BillingService } from "../contracts/billing.contract";
import { getMockDemoUser } from "./session.mock";

const clone = <T,>(v: T): T => structuredClone(v);

let subStore: Subscription = clone(MOCK_SUBSCRIPTION);
let nfcOrderStore: NfcOrder[] = clone(MOCK_NFC_ORDERS);

export const mockBillingService = {
  async getSubscription() {
    return clone(subStore);
  },

  async getEntitlements() {
    return clone(getPlan(subStore.planId).entitlements);
  },

  async getUsage() {
    return clone(MOCK_USAGE);
  },

  async listInvoices() {
    return clone(MOCK_INVOICES);
  },

  async changePlan(planId, interval) {
    subStore = {
      ...subStore,
      planId,
      interval,
      status: "active",
      cancelAtPeriodEnd: false,
    };
    return okResult(clone(subStore));
  },

  async cancelSubscription() {
    subStore = { ...subStore, cancelAtPeriodEnd: true };
    return okResult(clone(subStore));
  },

  async createCheckoutSession(planId, interval, currency = "INR") {
    const parsed = createCheckoutSessionSchema.safeParse({ planId, interval, currency });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid checkout parameters.");
    }
    const plan = getPlan(parsed.data.planId);
    const priceInfo = getPlanPrice(plan, parsed.data.interval, parsed.data.currency);
    const amountMinor = Math.round((priceInfo?.total ?? 0) * 100);
    return okResult({
      mode: "mock" as const,
      sessionId: `chk_mock_${Date.now()}`,
      url: "/dashboard/billing?checkout=demo",
      planId: parsed.data.planId,
      interval: parsed.data.interval,
      amount: { amountMinor, currency: parsed.data.currency },
      notice: "Demo checkout session only — no payment gateway charge is performed in Phase 2A.",
    });
  },

  async createPortalSession() {
    return okResult({
      mode: "mock" as const,
      url: "/dashboard/billing",
      notice: "Billing customer portal connects to live provider in Phase 2B.",
    });
  },

  async listNfcOrders(query = {}) {
    const items = query.limit ? nfcOrderStore.slice(0, query.limit) : nfcOrderStore;
    return clone(items);
  },

  async createNfcOrder(input) {
    const parsed = createNfcOrderSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid NFC order.");
    }
    const unitInr =
      parsed.data.cardType === "Metal Black" || parsed.data.cardType === "Metal Gold"
        ? 1499
        : parsed.data.cardType === "Bamboo"
          ? 799
          : 599;
    const customer = getMockDemoUser();
    const order: NfcOrder = {
      id: `nfc_${Date.now()}`,
      customer: customer.name,
      cardType: parsed.data.cardType,
      quantity: parsed.data.quantity,
      amount: unitInr * parsed.data.quantity,
      currency: "INR",
      status: "pending",
      city: parsed.data.city,
      createdAt: new Date().toISOString(),
    };
    nfcOrderStore = [order, ...nfcOrderStore];
    return okResult(clone(order));
  },
} satisfies BillingService;
