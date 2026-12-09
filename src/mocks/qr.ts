import { publicCardUrl } from "@/config/site";

export interface QrRecord {
  id: string;
  label: string;
  cardId: string;
  cardName: string;
  slug: string;
  targetUrl: string;
  fgColor: string;
  bgColor: string;
  hasLogo: boolean;
  scans: number;
  createdAt: string;
}

export const MOCK_QR_HISTORY: QrRecord[] = [
  {
    id: "qr_1",
    label: "D2C Summit Badge QR",
    cardId: "card_demo_1",
    cardName: "Aditi Sharma — Consulting",
    slug: "aditi-sharma",
    targetUrl: publicCardUrl("aditi-sharma"),
    fgColor: "#111827",
    bgColor: "#FFFFFF",
    hasLogo: true,
    scans: 214,
    createdAt: "2026-12-01T10:00:00+05:30",
  },
  {
    id: "qr_2",
    label: "Slide Deck Footer QR",
    cardId: "card_demo_1",
    cardName: "Aditi Sharma — Consulting",
    slug: "aditi-sharma",
    targetUrl: publicCardUrl("aditi-sharma"),
    fgColor: "#2563EB",
    bgColor: "#FFFFFF",
    hasLogo: false,
    scans: 128,
    createdAt: "2026-10-18T14:30:00+05:30",
  },
  {
    id: "qr_3",
    label: "Keynote Speaker QR",
    cardId: "card_demo_3",
    cardName: "Speaker Profile",
    slug: "aditi-speaker",
    targetUrl: publicCardUrl("aditi-speaker"),
    fgColor: "#4F46E5",
    bgColor: "#FFFFFF",
    hasLogo: false,
    scans: 96,
    createdAt: "2026-09-22T09:15:00+05:30",
  },
];
