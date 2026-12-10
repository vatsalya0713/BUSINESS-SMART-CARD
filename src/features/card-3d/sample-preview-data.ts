import type { CardPublicView, TemplateDefinition } from "@/types";

interface SampleCardSeed {
  slug: string;
  name: string;
  fullName: string;
  designation: string;
  companyName: string;
  tagline: string;
  bio: string;
  category: CardPublicView["business"]["category"];
  phone: string;
  email: string;
  website: string;
  address: string;
  serviceTitle: string;
  serviceDesc: string;
  servicePrice: string;
}

const SAMPLE_SEEDS: Record<string, SampleCardSeed> = {
  aurora: {
    slug: "aarav-mehta-aurora",
    name: "Aarav Mehta — Product Design",
    fullName: "Aarav Mehta",
    designation: "Principal Product Designer",
    companyName: "Aurora Studio",
    tagline: "Crafting intuitive digital flagship products.",
    bio: "Helping fast-growing startups design conversion-focused SaaS interfaces and design systems.",
    category: "agency",
    phone: "+91 98201 44120",
    email: "aarav@aurorastudio.in",
    website: "https://aurorastudio.in",
    address: "Indiranagar, Bengaluru",
    serviceTitle: "Product Design Sprint",
    serviceDesc: "2-week zero-to-one UX/UI prototype & system handoff.",
    servicePrice: "₹75,000",
  },
  "noir-luxe": {
    slug: "devika-oberoi-luxe",
    name: "Devika Oberoi — Luxury Advisory",
    fullName: "Devika Oberoi",
    designation: "Founder & Creative Director",
    companyName: "Oberoi Maison",
    tagline: "Bespoke luxury brand direction & private client advisory.",
    bio: "Partnering with heritage labels and luxury hospitality houses across Mumbai, London, and Dubai.",
    category: "consultant",
    phone: "+91 98111 77090",
    email: "devika@oberoimaison.com",
    website: "https://oberoimaison.com",
    address: "Colaba, Mumbai",
    serviceTitle: "Private Brand Curation",
    serviceDesc: "End-to-end luxury identity, packaging & VIP salon direction.",
    servicePrice: "₹1,50,000",
  },
  meridian: {
    slug: "rohan-kapoor-meridian",
    name: "Rohan Kapoor — Enterprise Advisory",
    fullName: "Rohan Kapoor",
    designation: "Managing Partner",
    companyName: "Meridian Partners",
    tagline: "Cross-border M&A and corporate strategy.",
    bio: "Advising institutional boards and enterprise founders on strategic growth and governance.",
    category: "corporate",
    phone: "+91 98102 33210",
    email: "rohan@meridianpartners.in",
    website: "https://meridianpartners.in",
    address: "BKC, Mumbai",
    serviceTitle: "Board Strategy Advisory",
    serviceDesc: "Quarterly corporate finance & expansion retainers.",
    servicePrice: "Custom",
  },
  "slate-pro": {
    slug: "kabir-sharma-slate",
    name: "Kabir Sharma — Cloud Architecture",
    fullName: "Kabir Sharma",
    designation: "Principal Solutions Architect",
    companyName: "Slate Systems",
    tagline: "Resilient multi-region infrastructure at scale.",
    bio: "Designing zero-downtime distributed platforms for fintech and enterprise SaaS teams.",
    category: "consultant",
    phone: "+91 99001 55882",
    email: "kabir@slatesystems.io",
    website: "https://slatesystems.io",
    address: "Cyber City, Gurugram",
    serviceTitle: "Cloud Readiness Audit",
    serviceDesc: "Security, latency & cost optimization blueprint.",
    servicePrice: "₹45,000",
  },
  canvas: {
    slug: "meera-iyer-canvas",
    name: "Meera Iyer — Editorial Studio",
    fullName: "Meera Iyer",
    designation: "Editorial Art Director",
    companyName: "Canvas & Type",
    tagline: "Minimalist typography and brand publications.",
    bio: "Creating calm, timeless print and digital identities for cultural institutions and modern brands.",
    category: "freelancer",
    phone: "+91 98450 21908",
    email: "meera@canvasandtype.co",
    website: "https://canvasandtype.co",
    address: "Alwarpet, Chennai",
    serviceTitle: "Editorial Identity Kit",
    serviceDesc: "Custom typography grid, brand book & digital cards.",
    servicePrice: "₹35,000",
  },
  "clinic-care": {
    slug: "dr-ananya-desai",
    name: "Dr. Ananya Desai — Cardiology",
    fullName: "Dr. Ananya Desai",
    designation: "Senior Interventional Cardiologist",
    companyName: "CarePulse Heart Clinic",
    tagline: "Preventive & minimally invasive cardiac care.",
    bio: "15+ years of clinical excellence in preventive cardiology, echocardiography, and patient wellness.",
    category: "doctor",
    phone: "+91 98220 66114",
    email: "care@carepulseclinic.in",
    website: "https://carepulseclinic.in",
    address: "Koregaon Park, Pune",
    serviceTitle: "Comprehensive Heart Check",
    serviceDesc: "ECG, 2D Echo & personalized preventive consultation.",
    servicePrice: "₹1,800",
  },
  "estate-prime": {
    slug: "vikram-singhania-estates",
    name: "Vikram Singhania — Luxury Estates",
    fullName: "Vikram Singhania",
    designation: "Luxury Property Advisor",
    companyName: "Estate Prime Realty",
    tagline: "Curated penthouses, villas & commercial assets.",
    bio: "Exclusive representation for marquee residential and Grade-A commercial properties across NCR & Goa.",
    category: "real-estate",
    phone: "+91 98118 90231",
    email: "vikram@estateprime.in",
    website: "https://estateprime.in",
    address: "Golf Course Road, Gurugram",
    serviceTitle: "Private Property Viewing",
    serviceDesc: "Off-market portfolio tours & RERA diligence.",
    servicePrice: "By Appointment",
  },
  scholar: {
    slug: "prof-arvind-nair",
    name: "Prof. Arvind Nair — Research",
    fullName: "Prof. Arvind Nair",
    designation: "Chair of Applied Economics",
    companyName: "Beacon Policy Institute",
    tagline: "Public policy research & executive education.",
    bio: "Author of four monographs on emerging-market digital infrastructure and industrial growth.",
    category: "education",
    phone: "+91 98301 74110",
    email: "anair@beaconpolicy.edu",
    website: "https://beaconpolicy.edu",
    address: "Salt Lake, Kolkata",
    serviceTitle: "Executive Keynote & Workshop",
    serviceDesc: "Half-day macroeconomics briefing for leadership teams.",
    servicePrice: "₹60,000",
  },
  hearth: {
    slug: "tara-bhatia-hearth",
    name: "Tara Bhatia — Hospitality",
    fullName: "Tara Bhatia",
    designation: "Founder & Culinary Director",
    companyName: "Hearth & Grain",
    tagline: "Artisanal farm-to-table dining & catering.",
    bio: "Celebrating seasonal Indian heirloom grains, wood-fired baking, and intimate tasting menus.",
    category: "other",
    phone: "+91 98712 50399",
    email: "hello@hearthandgrain.in",
    website: "https://hearthandgrain.in",
    address: "Hauz Khas, New Delhi",
    serviceTitle: "Private Tasting Experience",
    serviceDesc: "Chef-led 7-course seasonal table for 8–24 guests.",
    servicePrice: "₹3,500 / guest",
  },
  counsel: {
    slug: "adv-siddharth-verma",
    name: "Adv. Siddharth Verma — Legal",
    fullName: "Adv. Siddharth Verma",
    designation: "Managing Counsel — Corporate Law",
    companyName: "Verma & Associates",
    tagline: "Venture transactions, IP & commercial dispute resolution.",
    bio: "Representing technology founders, funds, and enterprises before the High Court and arbitral tribunals.",
    category: "lawyer",
    phone: "+91 98100 88451",
    email: "siddharth@vermacounsel.in",
    website: "https://vermacounsel.in",
    address: "Jor Bagh, New Delhi",
    serviceTitle: "Venture Financing Counsel",
    serviceDesc: "Term sheet review, SHA structuring & IP protection.",
    servicePrice: "₹25,000",
  },
  terminal: {
    slug: "ishaan-rao-dev",
    name: "Ishaan Rao — Systems Engineer",
    fullName: "Ishaan Rao",
    designation: "Staff Infrastructure Engineer",
    companyName: "0xKernel Labs",
    tagline: "Rust runtimes, edge compilers & developer tooling.",
    bio: "Building open-source observability pipelines and ultra-low-latency WebAssembly runtimes.",
    category: "freelancer",
    phone: "+91 99801 10101",
    email: "ishaan@0xkernel.dev",
    website: "https://0xkernel.dev",
    address: "HSR Layout, Bengaluru",
    serviceTitle: "CLI & SDK Engineering",
    serviceDesc: "Developer experience audits & high-throughput APIs.",
    servicePrice: "₹85,000",
  },
  ledger: {
    slug: "ca-neha-kulkarni",
    name: "CA Neha Kulkarni — Wealth & Tax",
    fullName: "CA Neha Kulkarni",
    designation: "Chartered Accountant & CFA",
    companyName: "LedgerVault Advisory",
    tagline: "Cross-border tax, treasury & startup CFO services.",
    bio: "Helping funded startups and family offices structure compliant multi-jurisdiction growth.",
    category: "consultant",
    phone: "+91 98230 99340",
    email: "neha@ledgervault.in",
    website: "https://ledgervault.in",
    address: "Nariman Point, Mumbai",
    serviceTitle: "Fractional CFO Retainer",
    serviceDesc: "MIS reporting, board packs & FEMA/GST compliance.",
    servicePrice: "₹40,000 / mo",
  },
  "studio-folio": {
    slug: "reyansh-bose-film",
    name: "Reyansh Bose — Visual Director",
    fullName: "Reyansh Bose",
    designation: "Creative & Film Director",
    companyName: "Studio Folio",
    tagline: "Commercial campaigns & architectural photography.",
    bio: "Directing high-impact launch films and spatial visual essays for global consumer brands.",
    category: "agency",
    phone: "+91 98204 31290",
    email: "reyansh@studiofolio.tv",
    website: "https://studiofolio.tv",
    address: "Bandra West, Mumbai",
    serviceTitle: "Brand Launch Film",
    serviceDesc: "Concept, cinematography, grade & social cutdowns.",
    servicePrice: "₹1,20,000",
  },
  zen: {
    slug: "kavya-menon-wellness",
    name: "Kavya Menon — Holistic Space",
    fullName: "Kavya Menon",
    designation: "Mindfulness & Spatial Designer",
    companyName: "Zen Stillness Collective",
    tagline: "Restorative studio retreats & mindful architecture.",
    bio: "Curating calm acoustic spaces, breathwork programs, and corporate wellness residencies.",
    category: "healthcare",
    phone: "+91 98470 44912",
    email: "kavya@zenstillness.co",
    website: "https://zenstillness.co",
    address: "Fort Kochi, Kerala",
    serviceTitle: "Leadership Reset Retreat",
    serviceDesc: "Guided 2-day executive mindfulness immersion.",
    servicePrice: "₹55,000",
  },
  verve: {
    slug: "zoya-khan-growth",
    name: "Zoya Khan — Growth Marketing",
    fullName: "Zoya Khan",
    designation: "Head of Brand & Growth",
    companyName: "Verve Digital",
    tagline: "Creator ecosystems, D2C launches & performance media.",
    bio: "Scaling consumer-loved D2C brands with bold storytelling and full-funnel retention loops.",
    category: "agency",
    phone: "+91 98199 62811",
    email: "zoya@vervedigital.in",
    website: "https://vervedigital.in",
    address: "Lower Parel, Mumbai",
    serviceTitle: "90-Day D2C Launch Engine",
    serviceDesc: "Positioning, creator seeding & paid growth sprints.",
    servicePrice: "₹90,000",
  },
  atelier: {
    slug: "riya-chauhan-atelier",
    name: "Riya Chauhan — Couture Atelier",
    fullName: "Riya Chauhan",
    designation: "Couturier & Bespoke Stylist",
    companyName: "Atelier Chauhan",
    tagline: "Handwoven bridal & contemporary heritage couture.",
    bio: "Crafting heirloom textiles and made-to-measure silhouettes with master karigars in Jaipur.",
    category: "freelancer",
    phone: "+91 98290 77881",
    email: "appointments@atelierchauhan.in",
    website: "https://atelierchauhan.in",
    address: "C-Scheme, Jaipur",
    serviceTitle: "Private Trousseau Consultation",
    serviceDesc: "1-on-1 fabric curation, sketching & bespoke fitting.",
    servicePrice: "By Appointment",
  },
};

function buildSampleCard(templateId: string, seed: SampleCardSeed): CardPublicView {
  return {
    id: `sample-${templateId}`,
    slug: seed.slug,
    name: seed.name,
    templateId,
    templateVersion: "1.0.0",
    visibility: "public",
    accountType: "individual",
    profile: {
      fullName: seed.fullName,
      designation: seed.designation,
      bio: seed.bio,
    },
    business: {
      companyName: seed.companyName,
      tagline: seed.tagline,
      category: seed.category,
    },
    contact: {
      phone: seed.phone,
      whatsapp: seed.phone,
      email: seed.email,
      website: seed.website,
      address: seed.address,
    },
    socials: [
      { platform: "linkedin", url: "https://linkedin.com" },
      { platform: "instagram", url: "https://instagram.com" },
      { platform: "website", url: seed.website },
    ],
    sections: [
      { id: "sec-about", type: "about", visible: true },
      { id: "sec-contact", type: "contact", visible: true },
      { id: "sec-services", type: "services", visible: true },
      { id: "sec-social", type: "social", visible: true },
    ],
    services: [
      {
        id: `srv-${templateId}-1`,
        title: seed.serviceTitle,
        description: seed.serviceDesc,
        price: seed.servicePrice,
      },
    ],
    products: [],
    gallery: [],
    portfolio: [],
    testimonials: [],
    hours: [],
    theme: {},
    publishedAt: "2026-01-15T10:00:00.000Z",
  };
}

export const MARKETPLACE_SAMPLE_CARDS: Record<string, CardPublicView> = Object.fromEntries(
  Object.entries(SAMPLE_SEEDS).map(([templateId, seed]) => [
    templateId,
    buildSampleCard(templateId, seed),
  ]),
);

export function getMarketplaceSampleCard(
  template: TemplateDefinition,
  liveSamples?: CardPublicView[],
): CardPublicView {
  if (liveSamples && liveSamples.length > 0) {
    const exactMatch = liveSamples.find(
      (c) => c.id === template.preview.sampleCardId || c.templateId === template.id,
    );
    if (exactMatch) {
      return {
        ...exactMatch,
        templateId: template.id,
        templateVersion: template.version,
        theme: {},
      };
    }
  }

  const bespoke = MARKETPLACE_SAMPLE_CARDS[template.id];
  if (bespoke) {
    return {
      ...bespoke,
      templateVersion: template.version,
    };
  }

  if (liveSamples && liveSamples.length > 0) {
    return {
      ...liveSamples[0],
      templateId: template.id,
      templateVersion: template.version,
      theme: {},
    };
  }

  return buildSampleCard(template.id, SAMPLE_SEEDS.aurora);
}
