/**
 * Business card domain contract.
 *
 * `BusinessCard` is pure data — it never contains rendering logic, HTML, or
 * scripts. Templates (see `src/features/templates`) render this data through
 * trusted, registered React components only.
 */

export type CardStatus = "draft" | "published" | "unpublished" | "archived";
export type CardVisibility = "public" | "unlisted" | "private";
export type AccountType = "individual" | "organization";

export type BusinessCategory =
  | "doctor"
  | "lawyer"
  | "freelancer"
  | "real-estate"
  | "consultant"
  | "agency"
  | "corporate"
  | "education"
  | "healthcare"
  | "other";

/** Every renderable section of a card. Order + visibility live in `CardSectionConfig`. */
export type CardSectionType =
  | "about"
  | "contact"
  | "social"
  | "services"
  | "products"
  | "gallery"
  | "portfolio"
  | "testimonials"
  | "location"
  | "hours"
  | "enquiry";

export interface CardSectionConfig {
  id: string;
  type: CardSectionType;
  visible: boolean;
  /** Optional custom heading shown instead of the template default. */
  title?: string;
}

export type SocialPlatform =
  | "linkedin"
  | "instagram"
  | "facebook"
  | "twitter"
  | "youtube"
  | "github"
  | "dribbble"
  | "behance"
  | "website";

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
}

export interface CardProfile {
  fullName: string;
  designation: string;
  photoUrl?: string;
  pronouns?: string;
  bio: string;
}

export interface CardBusiness {
  companyName: string;
  logoUrl?: string;
  tagline?: string;
  description?: string;
  category: BusinessCategory;
  coverImageUrl?: string;
  yearsInBusiness?: number;
}

export interface CardContact {
  phone?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  address?: string;
  /** Free-form query used to build a maps directions URL. */
  mapQuery?: string;
}

export interface CardService {
  id: string;
  title: string;
  description: string;
  /** Display price string, e.g. "₹1,500" or "From ₹25,000". */
  price?: string;
  icon?: string;
}

export interface CardProduct {
  id: string;
  name: string;
  description: string;
  price?: string;
  imageUrl?: string;
}

export interface CardMediaItem {
  id: string;
  imageUrl: string;
  alt: string;
  caption?: string;
}

export interface CardPortfolioItem {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  url?: string;
  tags?: string[];
}

export interface CardTestimonial {
  id: string;
  author: string;
  role?: string;
  quote: string;
  rating?: 1 | 2 | 3 | 4 | 5;
}

export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface WorkingHoursEntry {
  day: Weekday;
  /** 24h "HH:mm"; ignored when `closed` is true. */
  open: string;
  close: string;
  closed: boolean;
}

/** User overrides applied on top of the template's design tokens. */
export interface CardThemeOverrides {
  primaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  surfaceColor?: string;
  textColor?: string;
  headingFont?: import("@/lib/fonts").TemplateFontKey;
  bodyFont?: import("@/lib/fonts").TemplateFontKey;
  radius?: "none" | "sm" | "md" | "lg" | "full";
  buttonStyle?: "solid" | "outline" | "soft" | "pill";
  spacing?: "compact" | "comfortable" | "spacious";
  backgroundStyle?: "plain" | "gradient" | "pattern" | "image";
  backgroundImageUrl?: string;
  shadow?: "none" | "soft" | "elevated";
  borderStyle?: "none" | "hairline" | "bold";
}

export interface BusinessCard {
  id: string;
  /** Stable public slug — public URL and QR codes are derived from this. */
  slug: string;
  ownerId: string;
  organizationId?: string;
  name: string;
  templateId: string;
  status: CardStatus;
  visibility: CardVisibility;
  accountType: AccountType;
  profile: CardProfile;
  business: CardBusiness;
  contact: CardContact;
  socials: SocialLink[];
  sections: CardSectionConfig[];
  services: CardService[];
  products: CardProduct[];
  gallery: CardMediaItem[];
  portfolio: CardPortfolioItem[];
  testimonials: CardTestimonial[];
  hours: WorkingHoursEntry[];
  theme: CardThemeOverrides;
  stats: { views: number; scans: number; leads: number; saves: number };
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}
