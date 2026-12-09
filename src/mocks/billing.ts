import type { Invoice, Subscription, UsageItem } from "@/types";

export const MOCK_SUBSCRIPTION: Subscription = {
  planId: "pro",
  interval: "monthly",
  status: "active",
  currentPeriodEnd: "2027-01-01T00:00:00+05:30",
  cancelAtPeriodEnd: false,
  currency: "INR",
};

export const MOCK_USAGE: UsageItem[] = [
  { key: "cards", label: "Digital Business Cards", used: 4, limit: 5 },
  { key: "leads", label: "Monthly Enquiries", used: 67, limit: "unlimited" },
  { key: "seats", label: "Team Seats (Org Add-on)", used: 1, limit: 1 },
  { key: "domains", label: "Custom Domains", used: 0, limit: 0 },
];

export const MOCK_INVOICES: Invoice[] = [
  { id: "inv_2026_12", number: "BSC-2026-0124", date: "2026-12-01", amount: 299, currency: "INR", status: "paid", description: "Pro Plan — Monthly (Dec 2026)" },
  { id: "inv_2026_11", number: "BSC-2026-0112", date: "2026-11-01", amount: 299, currency: "INR", status: "paid", description: "Pro Plan — Monthly (Nov 2026)" },
  { id: "inv_2026_10", number: "BSC-2026-0098", date: "2026-10-01", amount: 299, currency: "INR", status: "paid", description: "Pro Plan — Monthly (Oct 2026)" },
  { id: "inv_2026_09b", number: "BSC-2026-0084", date: "2026-09-14", amount: 799, currency: "INR", status: "paid", description: "NFC Smart Card — PVC Matte (1x)" },
  { id: "inv_2026_09", number: "BSC-2026-0077", date: "2026-09-01", amount: 299, currency: "INR", status: "paid", description: "Pro Plan — Monthly (Sep 2026)" },
  { id: "inv_2026_08", number: "BSC-2026-0061", date: "2026-08-01", amount: 299, currency: "INR", status: "paid", description: "Pro Plan — Monthly (Aug 2026)" },
];
