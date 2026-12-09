import type { Subscription } from "@/types";
import { MOCK_INVOICES, MOCK_SUBSCRIPTION, MOCK_USAGE } from "@/mocks/billing";

import type { BillingService } from "../contracts";

const clone = <T,>(v: T): T => structuredClone(v);

let subStore: Subscription = clone(MOCK_SUBSCRIPTION);

export const mockBillingService: BillingService = {
  async getSubscription() {
    return clone(subStore);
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
    return { ok: true, data: clone(subStore) };
  },
  async cancelSubscription() {
    subStore = { ...subStore, cancelAtPeriodEnd: true };
    return { ok: true, data: clone(subStore) };
  },
};
