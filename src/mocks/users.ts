import type { Organization, TeamRole, User } from "@/types";

import { IMG, avatar } from "./images";
import { DEMO_USER_ID } from "./cards";

/** The signed-in demo user for Phase 1 dashboard screens. */
export const DEMO_USER: User = {
  id: DEMO_USER_ID,
  name: "Aditi Sharma",
  email: "aditi@northstargrowth.in",
  avatarUrl: avatar(IMG.womanSmile),
  role: "user",
  accountType: "organization",
  status: "active",
  planId: "pro",
  country: "IN",
  language: "en",
  organizationId: "org_northstar",
  createdAt: "2026-08-01T10:00:00+05:30",
  lastActiveAt: "2026-12-09T09:40:00+05:30",
};

/** Demo viewer's role inside their organization (drives permission-aware nav). */
export const DEMO_TEAM_ROLE: TeamRole = "owner";

export const DEMO_ORGANIZATION: Organization = {
  id: "org_northstar",
  name: "Northstar Growth Partners",
  slug: "northstar",
  industry: "Management Consulting",
  size: "11–50",
  website: "https://northstargrowth.in",
  brandColor: "#2563EB",
  departments: ["Leadership", "Strategy", "Marketing", "Sales", "Operations"],
  seatsUsed: 9,
  seatsTotal: 25,
  createdAt: "2026-08-01T10:00:00+05:30",
};

export const DEMO_SUPER_ADMIN: User = {
  id: "user_admin",
  name: "Rahul Menon",
  email: "rahul@businesssmartcard.in",
  avatarUrl: avatar(IMG.man1),
  role: "super_admin",
  accountType: "individual",
  status: "active",
  planId: "enterprise",
  country: "IN",
  language: "en",
  createdAt: "2025-06-01T10:00:00+05:30",
  lastActiveAt: "2026-12-09T09:55:00+05:30",
};

export const COUNTRIES = [
  { code: "IN", name: "India" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "SG", name: "Singapore" },
  { code: "AU", name: "Australia" },
  { code: "CA", name: "Canada" },
] as const;

export const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "hi", name: "हिन्दी (Hindi)" },
  { code: "mr", name: "मराठी (Marathi)" },
  { code: "ta", name: "தமிழ் (Tamil)" },
  { code: "te", name: "తెలుగు (Telugu)" },
  { code: "bn", name: "বাংলা (Bengali)" },
] as const;
