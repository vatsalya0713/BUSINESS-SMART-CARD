import type {
  BusinessCard,
  CardSectionConfig,
  CardSectionType,
  WorkingHoursEntry,
} from "@/types";

import { IMG, unsplash, avatar } from "./images";

/* ------------------------------------------------------------- helpers */

export const ALL_SECTION_TYPES: CardSectionType[] = [
  "about",
  "contact",
  "social",
  "services",
  "products",
  "gallery",
  "portfolio",
  "testimonials",
  "location",
  "hours",
  "enquiry",
];

export function buildSections(visible: CardSectionType[], hidden: CardSectionType[] = []): CardSectionConfig[] {
  return [...visible.map((type) => ({ type, visible: true })), ...hidden.map((type) => ({ type, visible: false }))].map(
    (s) => ({ id: `sec_${s.type}`, ...s }),
  );
}

export function weekdayHours(open = "09:00", close = "18:00", saturday: [string, string] | null = ["10:00", "14:00"]): WorkingHoursEntry[] {
  return [
    { day: "mon", open, close, closed: false },
    { day: "tue", open, close, closed: false },
    { day: "wed", open, close, closed: false },
    { day: "thu", open, close, closed: false },
    { day: "fri", open, close, closed: false },
    { day: "sat", open: saturday?.[0] ?? "00:00", close: saturday?.[1] ?? "00:00", closed: !saturday },
    { day: "sun", open: "00:00", close: "00:00", closed: true },
  ];
}

const T = (d: string) => `${d}T10:00:00+05:30`;

/* ------------------------------------------------- public example cards */

const doctor: BusinessCard = {
  id: "card_doctor",
  slug: "dr-ananya-rao",
  ownerId: "user_ananya",
  name: "Dr. Ananya Rao — Clinic",
  templateId: "clinic-care",
  status: "published",
  visibility: "public",
  accountType: "individual",
  profile: {
    fullName: "Dr. Ananya Rao",
    designation: "Consultant Dermatologist, MD",
    photoUrl: avatar(IMG.doctorFemale),
    bio: "Board-certified dermatologist with 12 years of experience in clinical and cosmetic dermatology. I focus on evidence-based treatment plans for acne, pigmentation and hair loss.",
  },
  business: {
    companyName: "SkinWise Dermatology Clinic",
    tagline: "Healthy skin, backed by science.",
    description: "A modern outpatient dermatology clinic in Indiranagar offering medical, surgical and aesthetic care.",
    category: "doctor",
    coverImageUrl: unsplash(IMG.clinic, 1400, 600),
    yearsInBusiness: 12,
  },
  contact: {
    phone: "+91 98450 12345",
    whatsapp: "+91 98450 12345",
    email: "appointments@skinwise.in",
    website: "https://skinwise.in",
    address: "2nd Floor, 100 Feet Road, Indiranagar, Bengaluru 560038",
    mapQuery: "100 Feet Road Indiranagar Bengaluru",
  },
  socials: [
    { platform: "instagram", url: "https://instagram.com/skinwise.clinic" },
    { platform: "linkedin", url: "https://linkedin.com/in/ananya-rao-derm" },
    { platform: "youtube", url: "https://youtube.com/@skinwise" },
  ],
  sections: buildSections(["about", "contact", "services", "hours", "testimonials", "location", "enquiry", "social"], ["gallery", "products", "portfolio"]),
  services: [
    { id: "s1", title: "Acne & Scar Treatment", description: "Personalised medical plans with chemical peels and laser options.", price: "From ₹1,200" },
    { id: "s2", title: "Pigmentation Clinic", description: "Melasma, tanning and uneven tone with dermatologist-led protocols.", price: "From ₹1,500" },
    { id: "s3", title: "Hair Loss Consultation", description: "Trichoscopy-based diagnosis and PRP therapy.", price: "₹900 consult" },
    { id: "s4", title: "Teleconsultation", description: "Follow-up video consults for existing patients.", price: "₹600" },
  ],
  products: [],
  gallery: [
    { id: "g1", imageUrl: unsplash(IMG.clinic, 800, 600), alt: "Clinic reception" },
    { id: "g2", imageUrl: unsplash(IMG.medical, 800, 600), alt: "Consultation room" },
  ],
  portfolio: [],
  testimonials: [
    { id: "t1", author: "Kavya S.", role: "Patient", quote: "Dr. Rao explained everything clearly and my skin has never been better. The clinic runs on time, too.", rating: 5 },
    { id: "t2", author: "Rahul M.", role: "Patient", quote: "Very professional and honest — no unnecessary upselling. Highly recommended.", rating: 5 },
  ],
  hours: weekdayHours("10:00", "19:00", ["10:00", "15:00"]),
  theme: {},
  stats: { views: 4821, scans: 1203, leads: 96, saves: 612 },
  createdAt: T("2026-03-12"),
  updatedAt: T("2026-11-28"),
  publishedAt: T("2026-03-14"),
};

const realEstate: BusinessCard = {
  id: "card_realestate",
  slug: "vikram-malhotra",
  ownerId: "user_vikram",
  name: "Vikram Malhotra — Prime Estates",
  templateId: "estate-prime",
  status: "published",
  visibility: "public",
  accountType: "individual",
  profile: {
    fullName: "Vikram Malhotra",
    designation: "Senior Property Advisor",
    photoUrl: avatar(IMG.manSuit),
    bio: "Helping families and investors find the right homes across Gurugram and South Delhi for over a decade. RERA-registered advisor.",
  },
  business: {
    companyName: "Prime Estates Realty",
    tagline: "Luxury homes. Honest advice.",
    description: "Residential and commercial real estate advisory specialising in premium Gurugram properties.",
    category: "real-estate",
    coverImageUrl: unsplash(IMG.house1, 1400, 800),
    yearsInBusiness: 11,
  },
  contact: {
    phone: "+91 98110 45678",
    whatsapp: "+91 98110 45678",
    email: "vikram@primeestates.in",
    website: "https://primeestates.in",
    address: "Tower B, DLF Cyber City, Gurugram, Haryana 122002",
    mapQuery: "DLF Cyber City Gurugram",
  },
  socials: [
    { platform: "instagram", url: "https://instagram.com/primeestates" },
    { platform: "facebook", url: "https://facebook.com/primeestates" },
    { platform: "linkedin", url: "https://linkedin.com/in/vikrammalhotra" },
  ],
  sections: buildSections(["about", "contact", "products", "gallery", "testimonials", "location", "enquiry", "social"], ["services", "hours", "portfolio"]),
  services: [
    { id: "s1", title: "Buyer Advisory", description: "Shortlisting, site visits and negotiation." },
    { id: "s2", title: "Property Management", description: "Tenant search and rental management." },
  ],
  products: [
    { id: "p1", name: "4 BHK Villa — Golf Course Road", description: "4,200 sq ft · private garden · ready to move", price: "₹6.8 Cr", imageUrl: unsplash(IMG.house1, 800, 560) },
    { id: "p2", name: "3 BHK Penthouse — Sector 54", description: "2,950 sq ft · terrace deck · club access", price: "₹4.2 Cr", imageUrl: unsplash(IMG.house2, 800, 560) },
    { id: "p3", name: "Independent Floor — DLF Phase 2", description: "2,400 sq ft · newly renovated", price: "₹2.9 Cr", imageUrl: unsplash(IMG.house3, 800, 560) },
  ],
  gallery: [
    { id: "g1", imageUrl: unsplash(IMG.interior1, 800, 600), alt: "Living room interior" },
    { id: "g2", imageUrl: unsplash(IMG.bedroom, 800, 600), alt: "Master bedroom" },
    { id: "g3", imageUrl: unsplash(IMG.interior2, 800, 600), alt: "Lounge interior" },
    { id: "g4", imageUrl: unsplash(IMG.house2, 800, 600), alt: "Villa exterior" },
  ],
  portfolio: [],
  testimonials: [
    { id: "t1", author: "The Khanna Family", role: "Home buyers", quote: "Vikram found us a home that ticked every box and handled the paperwork end-to-end.", rating: 5 },
    { id: "t2", author: "Sameer J.", role: "Investor", quote: "Data-driven advice, zero pressure. Already working on my second purchase with him.", rating: 5 },
  ],
  hours: weekdayHours("10:00", "20:00", ["10:00", "18:00"]),
  theme: {},
  stats: { views: 7340, scans: 2210, leads: 184, saves: 903 },
  createdAt: T("2026-01-20"),
  updatedAt: T("2026-12-02"),
  publishedAt: T("2026-01-22"),
};

const freelancer: BusinessCard = {
  id: "card_freelancer",
  slug: "aarav-designs",
  ownerId: "user_aarav",
  name: "Aarav Kulkarni — Portfolio",
  templateId: "studio-folio",
  status: "published",
  visibility: "public",
  accountType: "individual",
  profile: {
    fullName: "Aarav Kulkarni",
    designation: "Brand & Product Designer",
    photoUrl: avatar(IMG.man2),
    pronouns: "he/him",
    bio: "Independent designer crafting brand identities and product interfaces for early-stage startups. Previously at a Bengaluru fintech unicorn.",
  },
  business: {
    companyName: "Aarav Designs",
    tagline: "Design that ships.",
    description: "Brand identity, UI/UX and design systems for startups.",
    category: "freelancer",
    coverImageUrl: unsplash(IMG.design1, 1400, 600),
    yearsInBusiness: 6,
  },
  contact: {
    phone: "+91 99200 33445",
    whatsapp: "+91 99200 33445",
    email: "hello@aaravdesigns.in",
    website: "https://aaravdesigns.in",
    address: "Koregaon Park, Pune, Maharashtra",
    mapQuery: "Koregaon Park Pune",
  },
  socials: [
    { platform: "dribbble", url: "https://dribbble.com/aarav" },
    { platform: "behance", url: "https://behance.net/aarav" },
    { platform: "linkedin", url: "https://linkedin.com/in/aaravk" },
    { platform: "instagram", url: "https://instagram.com/aarav.designs" },
  ],
  sections: buildSections(["about", "portfolio", "services", "testimonials", "contact", "enquiry", "social"], ["gallery", "products", "hours", "location"]),
  services: [
    { id: "s1", title: "Brand Identity", description: "Logo, typography, colour and brand guidelines.", price: "From ₹60,000" },
    { id: "s2", title: "Product UI/UX", description: "Research-led web and mobile product design.", price: "From ₹1,20,000" },
    { id: "s3", title: "Design Systems", description: "Scalable component libraries in Figma.", price: "Custom quote" },
  ],
  products: [],
  gallery: [],
  portfolio: [
    { id: "pf1", title: "Paysa — Fintech App", description: "End-to-end product design for a UPI savings app.", imageUrl: unsplash(IMG.design2, 900, 640), url: "https://dribbble.com/aarav", tags: ["Product", "Mobile"] },
    { id: "pf2", title: "Kora Coffee — Identity", description: "Brand identity and packaging for a D2C coffee label.", imageUrl: unsplash(IMG.design3, 900, 640), url: "https://behance.net/aarav", tags: ["Branding"] },
    { id: "pf3", title: "Lumen Analytics", description: "Dashboard design system for a B2B SaaS.", imageUrl: unsplash(IMG.analytics, 900, 640), tags: ["SaaS", "Design System"] },
  ],
  testimonials: [
    { id: "t1", author: "Nikhil P.", role: "Founder, Paysa", quote: "Aarav took our messy MVP and turned it into a product users love. Our retention went up 30%.", rating: 5 },
  ],
  hours: weekdayHours("10:00", "19:00", null),
  theme: {},
  stats: { views: 3150, scans: 640, leads: 58, saves: 288 },
  createdAt: T("2026-05-02"),
  updatedAt: T("2026-12-01"),
  publishedAt: T("2026-05-03"),
};

const corporate: BusinessCard = {
  id: "card_corporate",
  slug: "priya-nair",
  ownerId: "user_priya",
  organizationId: "org_nimbus",
  name: "Priya Nair — Nimbus Technologies",
  templateId: "meridian",
  status: "published",
  visibility: "public",
  accountType: "organization",
  profile: {
    fullName: "Priya Nair",
    designation: "Director, Enterprise Partnerships",
    photoUrl: avatar(IMG.womanPro),
    bio: "I lead strategic partnerships for Nimbus across India and the Middle East, helping enterprises modernise their cloud infrastructure.",
  },
  business: {
    companyName: "Nimbus Technologies Pvt. Ltd.",
    tagline: "Cloud infrastructure for India's enterprises.",
    description: "Nimbus is a managed cloud and data platform trusted by 400+ enterprises.",
    category: "corporate",
    coverImageUrl: unsplash(IMG.office, 1400, 600),
    yearsInBusiness: 9,
  },
  contact: {
    phone: "+91 98201 77889",
    whatsapp: "+91 98201 77889",
    email: "priya.nair@nimbustech.io",
    website: "https://nimbustech.io",
    address: "One BKC, Bandra Kurla Complex, Mumbai 400051",
    mapQuery: "One BKC Mumbai",
  },
  socials: [
    { platform: "linkedin", url: "https://linkedin.com/in/priyanair" },
    { platform: "twitter", url: "https://twitter.com/nimbustech" },
  ],
  sections: buildSections(["about", "contact", "services", "location", "enquiry", "social"], ["testimonials", "gallery", "products", "portfolio", "hours"]),
  services: [
    { id: "s1", title: "Managed Kubernetes", description: "Production-grade clusters with 99.95% SLA." },
    { id: "s2", title: "Data Platform", description: "Lakehouse analytics with Indian data residency." },
    { id: "s3", title: "Cloud Migration", description: "Assessment-to-cutover migration programmes." },
  ],
  products: [],
  gallery: [],
  portfolio: [],
  testimonials: [],
  hours: weekdayHours("09:30", "18:30", null),
  theme: {},
  stats: { views: 2290, scans: 870, leads: 41, saves: 455 },
  createdAt: T("2026-06-11"),
  updatedAt: T("2026-11-19"),
  publishedAt: T("2026-06-12"),
};

const owner: BusinessCard = {
  id: "card_owner",
  slug: "rohan-chai-co",
  ownerId: "user_rohan",
  name: "Rohan's Chai Co.",
  templateId: "hearth",
  status: "published",
  visibility: "public",
  accountType: "organization",
  profile: {
    fullName: "Rohan Verma",
    designation: "Founder & Head Brewer",
    photoUrl: avatar(IMG.man3),
    bio: "Started Chai Co. from a 6-seat counter in 2019. Today we serve single-estate chai and coffee across three cafés in Jaipur.",
  },
  business: {
    companyName: "Rohan's Chai Co.",
    tagline: "Single-estate chai. Brewed slow.",
    description: "Neighbourhood café serving estate chai, specialty coffee and all-day breakfast.",
    category: "other",
    coverImageUrl: unsplash(IMG.cafe, 1400, 700),
    yearsInBusiness: 7,
  },
  contact: {
    phone: "+91 94140 22113",
    whatsapp: "+91 94140 22113",
    email: "hello@chaico.in",
    website: "https://chaico.in",
    address: "C-Scheme, Prithviraj Road, Jaipur, Rajasthan 302001",
    mapQuery: "C-Scheme Jaipur",
  },
  socials: [
    { platform: "instagram", url: "https://instagram.com/rohanschaico" },
    { platform: "facebook", url: "https://facebook.com/rohanschaico" },
  ],
  sections: buildSections(["about", "products", "gallery", "hours", "location", "testimonials", "contact", "enquiry", "social"], ["services", "portfolio"]),
  services: [{ id: "s1", title: "Event Catering", description: "Chai bars for weddings and corporate events.", price: "From ₹15,000" }],
  products: [
    { id: "p1", name: "Masala Estate Chai", description: "Assam CTC, fresh spices, slow-brewed.", price: "₹90", imageUrl: unsplash(IMG.coffeeCup, 600, 600) },
    { id: "p2", name: "Pour-over Coffee", description: "Chikmagalur single origin.", price: "₹180", imageUrl: unsplash(IMG.coffee1, 600, 600) },
    { id: "p3", name: "Chai Leaf Pack — 250g", description: "Take our house blend home.", price: "₹349", imageUrl: unsplash(IMG.coffee2, 600, 600) },
  ],
  gallery: [
    { id: "g1", imageUrl: unsplash(IMG.cafe, 800, 600), alt: "Café interior" },
    { id: "g2", imageUrl: unsplash(IMG.restaurant, 800, 600), alt: "Seating area" },
    { id: "g3", imageUrl: unsplash(IMG.coffee2, 800, 600), alt: "Coffee preparation" },
  ],
  portfolio: [],
  testimonials: [
    { id: "t1", author: "Meghna R.", role: "Regular", quote: "The best masala chai in Jaipur, hands down. Cosy space to work from too.", rating: 5 },
    { id: "t2", author: "Arjun T.", role: "Event client", quote: "Their chai bar was the highlight of our wedding sangeet!", rating: 5 },
  ],
  hours: [
    { day: "mon", open: "07:30", close: "22:00", closed: false },
    { day: "tue", open: "07:30", close: "22:00", closed: false },
    { day: "wed", open: "07:30", close: "22:00", closed: false },
    { day: "thu", open: "07:30", close: "22:00", closed: false },
    { day: "fri", open: "07:30", close: "23:00", closed: false },
    { day: "sat", open: "08:00", close: "23:00", closed: false },
    { day: "sun", open: "08:00", close: "21:00", closed: false },
  ],
  theme: {},
  stats: { views: 9120, scans: 4380, leads: 132, saves: 1204 },
  createdAt: T("2025-11-04"),
  updatedAt: T("2026-12-05"),
  publishedAt: T("2025-11-05"),
};

/* --------------------------------------- additional template sample cards */

const lawyer: BusinessCard = {
  ...corporate,
  id: "card_lawyer",
  slug: "adv-meera-iyer",
  ownerId: "user_meera",
  organizationId: undefined,
  name: "Adv. Meera Iyer",
  templateId: "counsel",
  accountType: "individual",
  profile: {
    fullName: "Adv. Meera Iyer",
    designation: "Partner, Corporate & Commercial Law",
    photoUrl: avatar(IMG.woman3),
    bio: "Advising founders, family businesses and multinationals on M&A, contracts and regulatory compliance for 15 years. Enrolled with the Bar Council of Tamil Nadu.",
  },
  business: {
    companyName: "Iyer & Associates",
    tagline: "Counsel you can rely on.",
    description: "A boutique corporate law firm based in Chennai.",
    category: "lawyer",
    coverImageUrl: unsplash(IMG.meeting, 1400, 600),
    yearsInBusiness: 15,
  },
  contact: {
    phone: "+91 94440 55667",
    whatsapp: "+91 94440 55667",
    email: "meera@iyerlaw.in",
    website: "https://iyerlaw.in",
    address: "Nungambakkam High Road, Chennai 600034",
    mapQuery: "Nungambakkam High Road Chennai",
  },
  socials: [{ platform: "linkedin", url: "https://linkedin.com/in/meeraiyer" }],
  sections: buildSections(["about", "services", "testimonials", "hours", "contact", "location", "enquiry", "social"]),
  services: [
    { id: "s1", title: "Mergers & Acquisitions", description: "Due diligence, structuring and transaction documents." },
    { id: "s2", title: "Commercial Contracts", description: "Drafting and negotiation of high-value agreements." },
    { id: "s3", title: "Startup Advisory", description: "Incorporation, ESOPs and fundraising documentation." },
  ],
  testimonials: [{ id: "t1", author: "CFO, Chennai manufacturing group", quote: "Meticulous, commercially sharp and always available when it mattered.", rating: 5 }],
  hours: weekdayHours("10:00", "19:00", ["10:00", "13:00"]),
  stats: { views: 1840, scans: 320, leads: 27, saves: 190 },
};

const tech: BusinessCard = {
  ...freelancer,
  id: "card_tech",
  slug: "kabir-dev",
  ownerId: "user_kabir",
  name: "Kabir Shah — Engineer",
  templateId: "terminal",
  profile: {
    fullName: "Kabir Shah",
    designation: "Staff Software Engineer · Open Source",
    photoUrl: avatar(IMG.man4),
    bio: "I build distributed systems and developer tools. Maintainer of two popular open-source Go libraries. Available for architecture consulting.",
  },
  business: {
    companyName: "kabir.dev",
    tagline: "Systems that scale.",
    description: "Backend architecture and developer tooling consultancy.",
    category: "freelancer",
    coverImageUrl: unsplash(IMG.laptops, 1400, 600),
  },
  contact: { ...freelancer.contact, email: "kabir@kabir.dev", website: "https://kabir.dev", phone: "+91 98330 11002", whatsapp: "+91 98330 11002", address: "HSR Layout, Bengaluru", mapQuery: "HSR Layout Bengaluru" },
  socials: [
    { platform: "github", url: "https://github.com/kabirshah" },
    { platform: "twitter", url: "https://twitter.com/kabirshah" },
    { platform: "linkedin", url: "https://linkedin.com/in/kabirshah" },
  ],
  services: [
    { id: "s1", title: "Architecture Review", description: "2-week deep dive into your backend.", price: "₹2,50,000" },
    { id: "s2", title: "Go Performance Tuning", description: "Profiling and latency reduction.", price: "Custom" },
  ],
  portfolio: [
    { id: "pf1", title: "fastqueue", description: "Lock-free queue for Go — 4.2k stars.", url: "https://github.com/kabirshah", tags: ["Go", "OSS"] },
    { id: "pf2", title: "tracekit", description: "Lightweight OpenTelemetry helpers.", url: "https://github.com/kabirshah", tags: ["Observability"] },
  ],
  stats: { views: 2650, scans: 210, leads: 33, saves: 140 },
};

const finance: BusinessCard = {
  ...corporate,
  id: "card_finance",
  slug: "neha-kapoor-cfp",
  ownerId: "user_neha",
  organizationId: undefined,
  name: "Neha Kapoor, CFP",
  templateId: "ledger",
  accountType: "individual",
  profile: {
    fullName: "Neha Kapoor",
    designation: "Certified Financial Planner (CFP)",
    photoUrl: avatar(IMG.woman5),
    bio: "SEBI-registered investment adviser helping salaried professionals plan for retirement, education and wealth creation — fee-only, no commissions.",
  },
  business: { companyName: "Kapoor Wealth Advisory", tagline: "Plan today. Prosper tomorrow.", category: "consultant", coverImageUrl: unsplash(IMG.analytics, 1400, 600), yearsInBusiness: 8 },
  contact: { phone: "+91 98100 90807", whatsapp: "+91 98100 90807", email: "neha@kapoorwealth.in", website: "https://kapoorwealth.in", address: "Hauz Khas, New Delhi 110016", mapQuery: "Hauz Khas New Delhi" },
  socials: [{ platform: "linkedin", url: "https://linkedin.com/in/nehakapoorcfp" }, { platform: "youtube", url: "https://youtube.com/@kapoorwealth" }],
  sections: buildSections(["about", "services", "testimonials", "contact", "hours", "enquiry", "social"]),
  services: [
    { id: "s1", title: "Retirement Planning", description: "Goal-based corpus and withdrawal strategy.", price: "₹25,000 / year" },
    { id: "s2", title: "Tax-efficient Investing", description: "Portfolio review with tax harvesting.", price: "₹15,000" },
    { id: "s3", title: "Child Education Fund", description: "Inflation-adjusted education planning.", price: "₹12,000" },
  ],
  testimonials: [{ id: "t1", author: "Ankit & Ritu", role: "Clients since 2021", quote: "For the first time we actually understand where our money goes.", rating: 5 }],
  hours: weekdayHours("10:00", "18:00", null),
  stats: { views: 1520, scans: 280, leads: 39, saves: 166 },
};

const education: BusinessCard = {
  ...corporate,
  id: "card_education",
  slug: "prof-sanjay-gupta",
  ownerId: "user_sanjay",
  organizationId: undefined,
  name: "Prof. Sanjay Gupta",
  templateId: "scholar",
  accountType: "individual",
  profile: {
    fullName: "Prof. Sanjay Gupta",
    designation: "Professor of Physics · JEE Mentor",
    photoUrl: avatar(IMG.man5),
    bio: "Former IIT faculty, now running a small-batch coaching academy. 2,000+ students mentored into IITs and NITs.",
  },
  business: { companyName: "Gupta Physics Academy", tagline: "Understand, don't memorise.", category: "education", coverImageUrl: unsplash(IMG.team2, 1400, 600), yearsInBusiness: 18 },
  contact: { phone: "+91 98290 44556", whatsapp: "+91 98290 44556", email: "admissions@guptaphysics.in", website: "https://guptaphysics.in", address: "Talwandi, Kota, Rajasthan 324005", mapQuery: "Talwandi Kota" },
  socials: [{ platform: "youtube", url: "https://youtube.com/@guptaphysics" }, { platform: "instagram", url: "https://instagram.com/guptaphysics" }],
  sections: buildSections(["about", "services", "testimonials", "hours", "location", "enquiry", "contact", "social"]),
  services: [
    { id: "s1", title: "JEE Advanced Batch", description: "2-year classroom programme, 30 students per batch.", price: "₹1,40,000" },
    { id: "s2", title: "Doubt-clearing Sessions", description: "Weekly 1:1 sessions.", price: "₹2,000 / month" },
  ],
  testimonials: [{ id: "t1", author: "Ishaan R.", role: "AIR 312, JEE Advanced", quote: "Sir made mechanics intuitive. I wouldn't be at IIT Bombay without him.", rating: 5 }],
  hours: weekdayHours("07:00", "20:00", ["08:00", "14:00"]),
  stats: { views: 3980, scans: 1450, leads: 210, saves: 520 },
};

const luxury: BusinessCard = {
  ...owner,
  id: "card_luxury",
  slug: "isha-mehta-jewels",
  ownerId: "user_isha",
  name: "Isha Mehta Fine Jewellery",
  templateId: "noir-luxe",
  accountType: "individual",
  profile: {
    fullName: "Isha Mehta",
    designation: "Founder & Creative Director",
    photoUrl: avatar(IMG.woman4),
    bio: "Third-generation jeweller reimagining heritage Indian craft for the modern bride. Every piece is handmade in our Mumbai atelier.",
  },
  business: { companyName: "Isha Mehta Fine Jewellery", tagline: "Heirlooms, reimagined.", category: "other", coverImageUrl: unsplash(IMG.interior2, 1400, 700), yearsInBusiness: 22 },
  contact: { phone: "+91 98200 12121", whatsapp: "+91 98200 12121", email: "atelier@ishamehta.com", website: "https://ishamehta.com", address: "Kala Ghoda, Fort, Mumbai 400001", mapQuery: "Kala Ghoda Mumbai" },
  socials: [{ platform: "instagram", url: "https://instagram.com/ishamehtajewels" }, { platform: "facebook", url: "https://facebook.com/ishamehtajewels" }],
  products: [
    { id: "p1", name: "Polki Bridal Set", description: "Uncut diamonds in 22k gold.", price: "On request", imageUrl: unsplash(IMG.interior1, 600, 600) },
    { id: "p2", name: "Emerald Jhumkas", description: "Colombian emeralds, hand-set.", price: "₹3,40,000", imageUrl: unsplash(IMG.interior2, 600, 600) },
  ],
  services: [{ id: "s1", title: "Private Bridal Consultation", description: "By appointment at our Kala Ghoda atelier." }],
  hours: weekdayHours("11:00", "20:00", ["11:00", "20:00"]),
  stats: { views: 2210, scans: 610, leads: 48, saves: 300 },
};

/* --------------------------------------------- demo user's own cards */

export const DEMO_USER_ID = "user_demo";

const demoPrimary: BusinessCard = {
  id: "card_demo_1",
  slug: "aditi-sharma",
  ownerId: DEMO_USER_ID,
  name: "Aditi Sharma — Consulting",
  templateId: "slate-pro",
  status: "published",
  visibility: "public",
  accountType: "individual",
  profile: {
    fullName: "Aditi Sharma",
    designation: "Growth Strategy Consultant",
    photoUrl: avatar(IMG.womanSmile),
    bio: "I help D2C and SaaS founders build repeatable growth engines — from positioning to performance marketing. Ex-McKinsey, IIM Ahmedabad.",
  },
  business: {
    companyName: "Northstar Growth Partners",
    tagline: "Clarity for ambitious founders.",
    description: "Boutique growth strategy consultancy for venture-backed startups.",
    category: "consultant",
    coverImageUrl: unsplash(IMG.meeting, 1400, 600),
    yearsInBusiness: 5,
  },
  contact: {
    phone: "+91 98765 43210",
    whatsapp: "+91 98765 43210",
    email: "aditi@northstargrowth.in",
    website: "https://northstargrowth.in",
    address: "Bandra West, Mumbai, Maharashtra 400050",
    mapQuery: "Bandra West Mumbai",
  },
  socials: [
    { platform: "linkedin", url: "https://linkedin.com/in/aditisharma" },
    { platform: "twitter", url: "https://twitter.com/aditigrowth" },
    { platform: "instagram", url: "https://instagram.com/aditi.growth" },
  ],
  sections: buildSections(["about", "contact", "services", "portfolio", "testimonials", "enquiry", "social"], ["gallery", "products", "hours", "location"]),
  services: [
    { id: "s1", title: "Growth Audit", description: "Two-week diagnostic of your funnel, channels and unit economics.", price: "₹1,50,000" },
    { id: "s2", title: "Go-to-Market Sprint", description: "Positioning, pricing and launch plan in six weeks.", price: "₹4,00,000" },
    { id: "s3", title: "Fractional CMO", description: "Ongoing leadership for Series A teams.", price: "Monthly retainer" },
  ],
  products: [],
  gallery: [],
  portfolio: [
    { id: "pf1", title: "Brewhouse D2C — 3.4× ROAS", description: "Rebuilt paid acquisition and retention flows.", imageUrl: unsplash(IMG.analytics, 900, 640), tags: ["D2C", "Performance"] },
    { id: "pf2", title: "LedgerLoop SaaS — GTM", description: "Repositioned for mid-market; ARR doubled in 9 months.", imageUrl: unsplash(IMG.team1, 900, 640), tags: ["SaaS", "GTM"] },
  ],
  testimonials: [
    { id: "t1", author: "Karan Bedi", role: "Co-founder, Brewhouse", quote: "Aditi brought rigour and calm to a chaotic growth phase. Worth every rupee.", rating: 5 },
    { id: "t2", author: "Sana Q.", role: "CEO, LedgerLoop", quote: "Sharp thinking, practical plans, and she stays until it works.", rating: 5 },
  ],
  hours: weekdayHours("10:00", "19:00", null),
  theme: {},
  stats: { views: 1284, scans: 342, leads: 38, saves: 214 },
  createdAt: T("2026-08-02"),
  updatedAt: T("2026-12-07"),
  publishedAt: T("2026-08-03"),
};

const demoDraft: BusinessCard = {
  ...demoPrimary,
  id: "card_demo_2",
  slug: "aditi-workshops",
  name: "Founder Workshops 2027",
  templateId: "canvas",
  status: "draft",
  visibility: "unlisted",
  profile: { ...demoPrimary.profile, designation: "Workshop Host · Growth for Founders" },
  business: { ...demoPrimary.business, companyName: "Northstar Workshops", tagline: "Hands-on growth workshops." },
  sections: buildSections(["about", "services", "enquiry", "contact"], ["portfolio", "testimonials", "social"]),
  stats: { views: 0, scans: 0, leads: 0, saves: 0 },
  createdAt: T("2026-12-04"),
  updatedAt: T("2026-12-08"),
  publishedAt: undefined,
};

const demoUnpublished: BusinessCard = {
  ...demoPrimary,
  id: "card_demo_3",
  slug: "aditi-speaker",
  name: "Speaker Profile",
  templateId: "aurora",
  status: "unpublished",
  profile: { ...demoPrimary.profile, designation: "Keynote Speaker · Growth & Brand" },
  stats: { views: 412, scans: 96, leads: 7, saves: 51 },
  createdAt: T("2026-04-10"),
  updatedAt: T("2026-10-21"),
};

const demoArchived: BusinessCard = {
  ...demoPrimary,
  id: "card_demo_4",
  slug: "aditi-2025",
  name: "Old Agency Card (2025)",
  templateId: "zen",
  status: "archived",
  visibility: "private",
  business: { ...demoPrimary.business, companyName: "BrightPath Agency" },
  profile: { ...demoPrimary.profile, designation: "Associate Director" },
  stats: { views: 2060, scans: 511, leads: 22, saves: 180 },
  createdAt: T("2025-02-01"),
  updatedAt: T("2026-07-30"),
};

export const MOCK_CARDS: BusinessCard[] = [
  demoPrimary,
  demoDraft,
  demoUnpublished,
  demoArchived,
  doctor,
  realEstate,
  freelancer,
  corporate,
  owner,
  lawyer,
  tech,
  finance,
  education,
  luxury,
];

/** Slugs showcased as public examples (marketing site / footer). */
export const EXAMPLE_CARD_SLUGS = ["dr-ananya-rao", "vikram-malhotra", "aarav-designs", "priya-nair", "rohan-chai-co"] as const;
