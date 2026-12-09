import type { BillingInterval, CurrencyCode, Plan, PlanId } from "@/types";

/**
 * Plan catalogue. Prices are display-only in Phase 1 (no payment processing).
 * Add a currency by extending each `prices` table — UI reads from here only.
 */
export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    description: "For individuals getting started with a digital card.",
    prices: { INR: { monthly: 0, yearly: 0 }, USD: { monthly: 0, yearly: 0 } },
    cta: "Create Your Free Card",
    features: [
      "1 digital business card",
      "6 free templates",
      "Smart QR code",
      "Save-contact (vCard) button",
      "25 enquiries / month",
      "7-day analytics",
    ],
    entitlements: {
      cards: 1,
      templates: "free",
      leadsPerMonth: 25,
      analyticsRetentionDays: 7,
      teamSeats: 1,
      customDomain: false,
      removeBranding: false,
      advancedEditor: false,
      integrations: false,
      prioritySupport: false,
    },
  },
  {
    id: "pro",
    name: "Pro",
    description: "For professionals who want a premium, branded presence.",
    prices: { INR: { monthly: 299, yearly: 2990 }, USD: { monthly: 6, yearly: 60 } },
    highlighted: true,
    badge: "Most popular",
    cta: "Start Pro",
    features: [
      "5 digital business cards",
      "All premium templates",
      "Advanced visual editor",
      "Custom QR with logo & colours",
      "Unlimited enquiries + lead inbox",
      "90-day analytics",
      "Remove Business Smart Card branding",
    ],
    entitlements: {
      cards: 5,
      templates: "all",
      leadsPerMonth: "unlimited",
      analyticsRetentionDays: 90,
      teamSeats: 1,
      customDomain: false,
      removeBranding: true,
      advancedEditor: true,
      integrations: false,
      prioritySupport: false,
    },
  },
  {
    id: "business",
    name: "Business",
    description: "For growing teams that need consistent, managed cards.",
    prices: { INR: { monthly: 999, yearly: 9990 }, USD: { monthly: 19, yearly: 190 } },
    cta: "Start Business",
    features: [
      "Everything in Pro",
      "Up to 25 team members",
      "Organization branding & locked templates",
      "Custom domain",
      "CRM & webhook integrations",
      "12-month analytics",
      "Priority support",
    ],
    entitlements: {
      cards: 50,
      templates: "all",
      leadsPerMonth: "unlimited",
      analyticsRetentionDays: 365,
      teamSeats: 25,
      customDomain: true,
      removeBranding: true,
      advancedEditor: true,
      integrations: true,
      prioritySupport: true,
    },
  },
  {
    id: "enterprise",
    name: "Enterprise",
    description: "For organisations with advanced security and scale needs.",
    prices: null,
    cta: "Contact Sales",
    features: [
      "Unlimited members & cards",
      "SSO / SAML (planned)",
      "Dedicated success manager",
      "Bulk NFC card programmes",
      "Custom contracts & invoicing",
      "Uptime SLA",
    ],
    entitlements: {
      cards: "unlimited",
      templates: "all",
      leadsPerMonth: "unlimited",
      analyticsRetentionDays: 730,
      teamSeats: "unlimited",
      customDomain: true,
      removeBranding: true,
      advancedEditor: true,
      integrations: true,
      prioritySupport: true,
    },
  },
];

export const SUPPORTED_CURRENCIES: CurrencyCode[] = ["INR", "USD"];

export function getPlan(id: PlanId): Plan {
  const plan = PLANS.find((p) => p.id === id);
  if (!plan) throw new Error(`Unknown plan: ${id}`);
  return plan;
}

/** Monthly-equivalent price for display. Returns null for contact-sales plans. */
export function getPlanPrice(plan: Plan, interval: BillingInterval, currency: CurrencyCode = "INR") {
  const table = plan.prices?.[currency];
  if (!table) return null;
  const total = table[interval];
  return {
    total,
    perMonth: interval === "yearly" ? Math.round(total / 12) : total,
    currency,
  };
}

/** Percentage saved by paying yearly (rounded). */
export function yearlySavingsPercent(currency: CurrencyCode = "INR") {
  const pro = PLANS.find((p) => p.id === "pro")?.prices?.[currency];
  if (!pro || pro.monthly === 0) return 0;
  return Math.round((1 - pro.yearly / (pro.monthly * 12)) * 100);
}

/** One-time purchases (display only in Phase 1). */
export const ONE_TIME_PRODUCTS = [
  { id: "nfc-pvc", name: "NFC Smart Card — PVC", price: 799, currency: "INR" as const },
  { id: "nfc-metal", name: "NFC Smart Card — Metal", price: 2499, currency: "INR" as const },
  { id: "premium-template", name: "Single premium template", price: 499, currency: "INR" as const },
];
