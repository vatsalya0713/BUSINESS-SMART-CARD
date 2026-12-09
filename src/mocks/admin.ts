import type {
  AdminCard,
  AdminMetric,
  AdminOrganization,
  AdminSubscription,
  AuditLogEntry,
  Coupon,
  NfcOrder,
  Payment,
  SupportTicket,
  TemplateCategoryRecord,
  User,
} from "@/types";
import { TEMPLATE_CATEGORIES, TEMPLATE_REGISTRY } from "@/features/templates/registry";
import { IMG, avatar } from "./images";

export const MOCK_ADMIN_METRICS: AdminMetric[] = [
  { key: "totalUsers", label: "Total Users", value: 14820, change: 14.8, format: "number" },
  { key: "activeUsers", label: "Active Users (30d)", value: 9410, change: 11.2, format: "number" },
  { key: "totalCards", label: "Total Cards", value: 23640, change: 19.4, format: "number" },
  { key: "publishedCards", label: "Published Cards", value: 18290, change: 16.1, format: "number" },
  { key: "organizations", label: "Organizations", value: 842, change: 9.7, format: "number" },
  { key: "revenueDemo", label: "Revenue (Demo MRR)", value: 1486000, change: 21.3, format: "currency" },
  { key: "activeSubscriptions", label: "Active Subscriptions", value: 3420, change: 13.5, format: "number" },
  { key: "pendingOrders", label: "Pending NFC Orders", value: 47, change: -6.0, format: "number" },
];

export const MOCK_ADMIN_USERS: User[] = [
  { id: "u_1", name: "Aditi Sharma", email: "aditi@northstargrowth.in", avatarUrl: avatar(IMG.womanSmile), role: "user", accountType: "organization", status: "active", planId: "pro", country: "IN", language: "en", organizationId: "org_northstar", createdAt: "2026-08-01", lastActiveAt: "2026-12-09" },
  { id: "u_2", name: "Dr. Ananya Rao", email: "ananya@skinwise.in", avatarUrl: avatar(IMG.doctorFemale), role: "user", accountType: "individual", status: "active", planId: "pro", country: "IN", language: "en", createdAt: "2026-03-12", lastActiveAt: "2026-12-08" },
  { id: "u_3", name: "Vikram Malhotra", email: "vikram@primeestates.in", avatarUrl: avatar(IMG.manSuit), role: "user", accountType: "individual", status: "active", planId: "business", country: "IN", language: "en", createdAt: "2026-01-20", lastActiveAt: "2026-12-09" },
  { id: "u_4", name: "Priya Nair", email: "priya.nair@nimbustech.io", avatarUrl: avatar(IMG.womanPro), role: "user", accountType: "organization", status: "active", planId: "enterprise", country: "IN", language: "en", organizationId: "org_nimbus", createdAt: "2026-06-11", lastActiveAt: "2026-12-07" },
  { id: "u_5", name: "Aarav Kulkarni", email: "hello@aaravdesigns.in", avatarUrl: avatar(IMG.man2), role: "user", accountType: "individual", status: "active", planId: "free", country: "IN", language: "en", createdAt: "2026-05-02", lastActiveAt: "2026-12-06" },
  { id: "u_6", name: "Rohan Verma", email: "hello@chaico.in", avatarUrl: avatar(IMG.man3), role: "user", accountType: "organization", status: "active", planId: "business", country: "IN", language: "hi", createdAt: "2025-11-04", lastActiveAt: "2026-12-08" },
  { id: "u_7", name: "Tarun Bhatia", email: "tarun@spamtest.example", avatarUrl: avatar(IMG.man6), role: "user", accountType: "individual", status: "suspended", planId: "free", country: "IN", language: "en", createdAt: "2026-11-01", lastActiveAt: "2026-11-18" },
  { id: "u_8", name: "Neha Kapoor", email: "neha@kapoorwealth.in", avatarUrl: avatar(IMG.woman5), role: "user", accountType: "individual", status: "invited", planId: "pro", country: "IN", language: "en", createdAt: "2026-12-02", lastActiveAt: "2026-12-02" },
];

export const MOCK_ADMIN_ORGANIZATIONS: AdminOrganization[] = [
  { id: "org_nimbus", name: "Nimbus Technologies Pvt. Ltd.", slug: "nimbus", industry: "Cloud Infrastructure", size: "201–500", website: "https://nimbustech.io", brandColor: "#1E3A8A", departments: ["Sales", "Partnerships", "Engineering"], seatsUsed: 142, seatsTotal: 200, createdAt: "2026-06-10", ownerName: "Priya Nair", planId: "enterprise", status: "active" },
  { id: "org_northstar", name: "Northstar Growth Partners", slug: "northstar", industry: "Consulting", size: "11–50", website: "https://northstargrowth.in", brandColor: "#2563EB", departments: ["Leadership", "Strategy", "Marketing", "Sales"], seatsUsed: 9, seatsTotal: 25, createdAt: "2026-08-01", ownerName: "Aditi Sharma", planId: "business", status: "active" },
  { id: "org_chaico", name: "Rohan's Chai Co.", slug: "chaico", industry: "Hospitality", size: "11–50", website: "https://chaico.in", brandColor: "#9A3412", departments: ["Cafés", "Catering"], seatsUsed: 12, seatsTotal: 25, createdAt: "2025-11-04", ownerName: "Rohan Verma", planId: "business", status: "active" },
  { id: "org_veritas", name: "Veritas Legal LLP", slug: "veritas-legal", industry: "Legal", size: "51–200", website: "https://veritaslegal.in", brandColor: "#7F1D1D", departments: ["Corporate", "Litigation"], seatsUsed: 18, seatsTotal: 25, createdAt: "2026-11-22", ownerName: "Siddharth Menon", planId: "business", status: "trial" },
  { id: "org_skyline", name: "Skyline Realty Group", slug: "skyline", industry: "Real Estate", size: "11–50", brandColor: "#B45309", departments: ["Residential", "Commercial"], seatsUsed: 4, seatsTotal: 25, createdAt: "2026-07-15", ownerName: "Deepak Oberoi", planId: "business", status: "suspended" },
];

export const MOCK_ADMIN_CARDS: AdminCard[] = [
  { id: "card_owner", name: "Rohan's Chai Co.", slug: "rohan-chai-co", ownerName: "Rohan Verma", templateId: "hearth", status: "published", views: 9120, createdAt: "2025-11-04", flagged: false },
  { id: "card_realestate", name: "Vikram Malhotra — Prime Estates", slug: "vikram-malhotra", ownerName: "Vikram Malhotra", templateId: "estate-prime", status: "published", views: 7340, createdAt: "2026-01-20", flagged: false },
  { id: "card_doctor", name: "Dr. Ananya Rao — Clinic", slug: "dr-ananya-rao", ownerName: "Dr. Ananya Rao", templateId: "clinic-care", status: "published", views: 4821, createdAt: "2026-03-12", flagged: false },
  { id: "card_education", name: "Prof. Sanjay Gupta", slug: "prof-sanjay-gupta", ownerName: "Prof. Sanjay Gupta", templateId: "scholar", status: "published", views: 3980, createdAt: "2026-03-10", flagged: false },
  { id: "card_freelancer", name: "Aarav Kulkarni — Portfolio", slug: "aarav-designs", ownerName: "Aarav Kulkarni", templateId: "studio-folio", status: "published", views: 3150, createdAt: "2026-05-02", flagged: false },
  { id: "card_demo_1", name: "Aditi Sharma — Consulting", slug: "aditi-sharma", ownerName: "Aditi Sharma", templateId: "slate-pro", status: "published", views: 1284, createdAt: "2026-08-02", flagged: false },
  { id: "card_flag_1", name: "Quick Crypto Signals", slug: "quick-crypto-99", ownerName: "Tarun Bhatia", templateId: "verve", status: "unpublished", views: 420, createdAt: "2026-11-01", flagged: true },
];

export const MOCK_TEMPLATE_CATEGORIES: TemplateCategoryRecord[] = TEMPLATE_CATEGORIES.map((c, idx) => ({
  id: `cat_${idx + 1}`,
  name: c.label,
  slug: c.value,
  description: `Templates crafted for ${c.label.toLowerCase()} professionals and brands.`,
  templateCount: TEMPLATE_REGISTRY.filter((t) => t.category === c.value).length,
  active: true,
}));

export const MOCK_ADMIN_SUBSCRIPTIONS: AdminSubscription[] = [
  { id: "sub_1", customer: "Nimbus Technologies Pvt. Ltd.", planId: "enterprise", interval: "yearly", amount: 180000, currency: "INR", status: "active", renewsAt: "2027-06-10" },
  { id: "sub_2", customer: "Northstar Growth Partners", planId: "business", interval: "monthly", amount: 999, currency: "INR", status: "active", renewsAt: "2027-01-01" },
  { id: "sub_3", customer: "Rohan's Chai Co.", planId: "business", interval: "yearly", amount: 9990, currency: "INR", status: "active", renewsAt: "2027-11-04" },
  { id: "sub_4", customer: "Veritas Legal LLP", planId: "business", interval: "monthly", amount: 999, currency: "INR", status: "trialing", renewsAt: "2026-12-22" },
  { id: "sub_5", customer: "Dr. Ananya Rao", planId: "pro", interval: "yearly", amount: 2990, currency: "INR", status: "active", renewsAt: "2027-03-12" },
  { id: "sub_6", customer: "Skyline Realty Group", planId: "business", interval: "monthly", amount: 999, currency: "INR", status: "past_due", renewsAt: "2026-12-01" },
];

export const MOCK_PAYMENTS: Payment[] = [
  { id: "pay_101", customer: "Aditi Sharma", amount: 299, currency: "INR", method: "upi", status: "succeeded", description: "Pro Monthly", createdAt: "2026-12-09T09:12:00+05:30" },
  { id: "pay_102", customer: "Vikram Malhotra", amount: 2499, currency: "INR", method: "card", status: "succeeded", description: "NFC Metal Black Card", createdAt: "2026-12-08T16:40:00+05:30" },
  { id: "pay_103", customer: "Rohan's Chai Co.", amount: 9990, currency: "INR", method: "netbanking", status: "succeeded", description: "Business Yearly", createdAt: "2026-12-07T11:05:00+05:30" },
  { id: "pay_104", customer: "Skyline Realty Group", amount: 999, currency: "INR", method: "card", status: "failed", description: "Business Monthly Renewal", createdAt: "2026-12-06T08:30:00+05:30" },
  { id: "pay_105", customer: "Prof. Sanjay Gupta", amount: 799, currency: "INR", method: "upi", status: "succeeded", description: "NFC PVC Matte Card", createdAt: "2026-12-05T14:22:00+05:30" },
  { id: "pay_106", customer: "Meera Iyer", amount: 499, currency: "INR", method: "wallet", status: "refunded", description: "Single Template Purchase", createdAt: "2026-12-03T12:15:00+05:30" },
];

export const MOCK_NFC_ORDERS: NfcOrder[] = [
  { id: "NFC-4821", customer: "Vikram Malhotra", cardType: "Metal Black", quantity: 2, amount: 4998, currency: "INR", status: "pending", city: "Gurugram", createdAt: "2026-12-09T08:40:00+05:30" },
  { id: "NFC-4820", customer: "Nimbus Technologies", cardType: "PVC Matte", quantity: 50, amount: 34950, currency: "INR", status: "processing", city: "Mumbai", createdAt: "2026-12-08T15:10:00+05:30" },
  { id: "NFC-4819", customer: "Isha Mehta", cardType: "Metal Gold", quantity: 3, amount: 8997, currency: "INR", status: "printed", city: "Mumbai", createdAt: "2026-12-07T17:20:00+05:30" },
  { id: "NFC-4818", customer: "Rohan's Chai Co.", cardType: "Bamboo", quantity: 10, amount: 8990, currency: "INR", status: "shipped", city: "Jaipur", createdAt: "2026-12-05T11:00:00+05:30" },
  { id: "NFC-4817", customer: "Dr. Ananya Rao", cardType: "PVC Glossy", quantity: 2, amount: 1598, currency: "INR", status: "delivered", city: "Bengaluru", createdAt: "2026-12-01T09:30:00+05:30" },
];

export const MOCK_COUPONS: Coupon[] = [
  { id: "cp_1", code: "LAUNCH30", discountType: "percent", value: 30, redemptions: 412, maxRedemptions: 1000, expiresAt: "2027-03-31", active: true },
  { id: "cp_2", code: "BENGALURU200", discountType: "fixed", value: 200, redemptions: 89, maxRedemptions: 250, expiresAt: "2027-01-31", active: true },
  { id: "cp_3", code: "NFCBUNDLE", discountType: "percent", value: 20, redemptions: 156, active: true },
  { id: "cp_4", code: "DIWALI2026", discountType: "percent", value: 25, redemptions: 630, maxRedemptions: 630, expiresAt: "2026-11-15", active: false },
];

export const MOCK_SUPPORT_TICKETS: SupportTicket[] = [
  { id: "TKT-901", subject: "Custom domain CNAME verification stuck on pending", customer: "Priya Nair (Nimbus)", priority: "high", status: "open", createdAt: "2026-12-09T07:50:00+05:30", updatedAt: "2026-12-09T09:15:00+05:30" },
  { id: "TKT-900", subject: "Bulk NFC engraving file format specification", customer: "Rohan Verma", priority: "medium", status: "pending", createdAt: "2026-12-08T14:10:00+05:30", updatedAt: "2026-12-08T18:00:00+05:30" },
  { id: "TKT-899", subject: "Request GST invoice update with new GSTIN", customer: "Aditi Sharma", priority: "low", status: "resolved", createdAt: "2026-12-06T10:30:00+05:30", updatedAt: "2026-12-07T11:20:00+05:30" },
  { id: "TKT-898", subject: "Need to transfer team ownership to another admin", customer: "Vikramaditya Sen", priority: "urgent", status: "open", createdAt: "2026-12-09T09:20:00+05:30", updatedAt: "2026-12-09T09:25:00+05:30" },
];

export const MOCK_AUDIT_LOGS: AuditLogEntry[] = [
  { id: "aud_1", actor: "rahul@businesssmartcard.in", action: "template.published", target: "template:atelier", ip: "103.21.124.18", severity: "info", createdAt: "2026-12-09T09:42:00+05:30" },
  { id: "aud_2", actor: "rahul@businesssmartcard.in", action: "user.suspended", target: "user:u_7 (tarun@spamtest.example)", ip: "103.21.124.18", severity: "warning", createdAt: "2026-12-08T18:14:00+05:30" },
  { id: "aud_3", actor: "system:billing", action: "subscription.past_due", target: "org:org_skyline", ip: "10.0.14.9", severity: "warning", createdAt: "2026-12-06T08:31:00+05:30" },
  { id: "aud_4", actor: "rahul@businesssmartcard.in", action: "card.flagged", target: "card:card_flag_1", ip: "103.21.124.18", severity: "critical", createdAt: "2026-12-05T19:05:00+05:30" },
  { id: "aud_5", actor: "priya.nair@nimbustech.io", action: "org.seats_upgraded", target: "org:org_nimbus (200 seats)", ip: "49.36.91.42", severity: "info", createdAt: "2026-12-04T13:20:00+05:30" },
];
