export interface FeatureHighlight {
  id: string;
  title: string;
  description: string;
  badge?: string;
  highlights: string[];
  iconName:
    | "id-card"
    | "layout-template"
    | "qr-code"
    | "share-2"
    | "briefcase"
    | "inbox"
    | "bar-chart-3"
    | "users"
    | "nfc"
    | "languages";
}

export const MARKETING_FEATURES: FeatureHighlight[] = [
  {
    id: "cards",
    title: "Digital Business Cards",
    description: "Publish clean, fast-loading business profiles tailored for mobile tap-and-scan sharing.",
    highlights: ["Custom URL slug (/v/your-name)", "One-tap Save Contact (vCard)", "Works without any app installed"],
    iconName: "id-card",
  },
  {
    id: "templates",
    title: "Template Marketplace",
    description: "16+ distinct, industry-crafted templates spanning Minimal, Luxury, Healthcare, Real Estate, Legal and more.",
    highlights: ["Distinct layouts & typography", "Switch templates anytime without losing data", "Free & Premium tiers"],
    iconName: "layout-template",
  },
  {
    id: "qr",
    title: "Smart QR Codes",
    description: "Generate print-ready SVG and high-DPI PNG QR codes encoding your stable public profile URL.",
    highlights: ["Custom foreground & background colours", "Brand logo overlay", "Never breaks when you edit your card"],
    iconName: "qr-code",
  },
  {
    id: "sharing",
    title: "Instant Contact Sharing",
    description: "Let prospects call, WhatsApp, email, open directions or save your contact in a single tap.",
    highlights: ["Native WhatsApp & Phone actions", "RFC-compliant .vcf download", "Web Share & copy link"],
    iconName: "share-2",
  },
  {
    id: "portfolio",
    title: "Business Portfolio & Catalogue",
    description: "Showcase your services with pricing, featured products, project case studies and photo galleries.",
    highlights: ["Services with INR/global pricing", "Product cards with images", "Verified client testimonials"],
    iconName: "briefcase",
  },
  {
    id: "leads",
    title: "Lead Generation Inbox",
    description: "Turn every profile visit into a conversation with built-in enquiry forms and pipeline statuses.",
    highlights: ["Built-in card enquiry form", "New -> Contacted -> Qualified -> Converted", "Notes & CSV export"],
    iconName: "inbox",
  },
  {
    id: "analytics",
    title: "Performance Analytics",
    description: "Understand which cards, QR placements and channels drive views, saves and customer enquiries.",
    highlights: ["Views, QR scans & contact downloads", "WhatsApp, Call & Email click tracking", "Device & traffic source breakdown"],
    iconName: "bar-chart-3",
  },
  {
    id: "teams",
    title: "Team & Organization Management",
    description: "Roll out consistent, on-brand digital cards for every employee from a central workspace.",
    highlights: ["Department & role-based access", "Bulk member onboarding", "Centralised organization branding"],
    iconName: "users",
  },
  {
    id: "nfc",
    title: "Physical NFC Smart Cards",
    description: "Pair your digital identity with precision-engraved PVC, Metal or Bamboo NFC cards.",
    highlights: ["Tap on any iPhone or Android", "QR backup printed on reverse", "Managed corporate NFC orders"],
    iconName: "nfc",
  },
  {
    id: "ai",
    title: "AI Identity Assistant",
    badge: "Coming Soon",
    description: "Draft compelling bios, service descriptions and translated cards in Indian & global languages.",
    highlights: ["Bio & tagline suggestions", "Multi-language card translation", "Smart follow-up message drafts"],
    iconName: "languages",
  },
];

export const MARKETING_TESTIMONIALS = [
  {
    quote: "Our sales team stopped printing 5,000 paper cards every quarter. Every client scans or taps once and lands straight in our WhatsApp.",
    author: "Priya Nair",
    role: "Director of Partnerships, Nimbus Technologies",
    city: "Mumbai",
  },
  {
    quote: "Patients find my clinic timings, Indiranagar directions and teleconsultation booking link in ten seconds. Enquiries doubled in a month.",
    author: "Dr. Ananya Rao",
    role: "Consultant Dermatologist, SkinWise Clinic",
    city: "Bengaluru",
  },
  {
    quote: "Estate Prime looks like a bespoke property microsite. Sending my card on WhatsApp closes site visits far faster than PDFs.",
    author: "Vikram Malhotra",
    role: "Senior Property Advisor, Prime Estates",
    city: "Gurugram",
  },
];

export const MARKETING_FAQS = [
  {
    category: "Getting Started",
    q: "Do my customers need an app to view my Business Smart Card?",
    a: "No. Your card opens directly in any mobile or desktop browser via a clean URL, QR scan or NFC tap — no app download required.",
  },
  {
    category: "Getting Started",
    q: "What is the difference between the Simple Editor and Advanced Editor?",
    a: "The Simple Editor gives you clean, form-based fields for your bio, contacts, services and basic colours. The Advanced Editor adds drag-and-drop section ordering, typography pairing, spacing, borders, shadows and live mobile/desktop canvas switching.",
  },
  {
    category: "Templates & QR",
    q: "Will my printed QR code break if I change my template or phone number?",
    a: "Never. Every QR code encodes your permanent public URL (/v/your-slug). You can switch templates, colours or contact numbers anytime and the same QR code updates immediately.",
  },
  {
    category: "Teams & NFC",
    q: "Can I manage cards for my entire company or sales team?",
    a: "Yes. On the Business and Enterprise plans you can invite team members, assign departments and roles (Owner, Admin, Manager, Employee), and enforce consistent company branding.",
  },
  {
    category: "Pricing & Plans",
    q: "Is there a free plan and are prices shown in INR?",
    a: "Yes. Our Free plan includes 1 digital business card, 7 free templates, Smart QR and vCard download. Paid plans are displayed in INR (with USD preview toggle) and support monthly or yearly billing.",
  },
  {
    category: "Pricing & Plans",
    q: "What happens in Phase 1 vs upcoming releases?",
    a: "Phase 1 delivers the complete frontend design system, templates, editors, public card rendering and demo workspaces. Live database persistence, authentication and Razorpay/Stripe billing arrive in Phase 2.",
  },
];

export const TRUST_LOGOS = [
  "Nimbus Tech",
  "SkinWise Clinic",
  "Prime Estates",
  "Northstar Partners",
  "Rohan's Chai Co.",
  "Veritas Legal",
];
