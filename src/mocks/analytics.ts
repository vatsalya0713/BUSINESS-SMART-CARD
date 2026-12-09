import type { ActivityItem, AnalyticsReport, DateRange } from "@/types";
import { DEMO_NOW } from "@/lib/format";

const DAILY_SERIES_30D = [
  92, 108, 101, 118, 134, 88, 76,
  112, 129, 141, 136, 152, 99, 84,
  126, 148, 165, 159, 174, 118, 95,
  139, 162, 181, 173, 196, 134, 112,
  188, 214,
];

const MONTHLY_SERIES = [
  { date: "Jan", value: 1840 },
  { date: "Feb", value: 2120 },
  { date: "Mar", value: 2490 },
  { date: "Apr", value: 2310 },
  { date: "May", value: 2890 },
  { date: "Jun", value: 3140 },
  { date: "Jul", value: 2980 },
  { date: "Aug", value: 3420 },
  { date: "Sep", value: 3690 },
  { date: "Oct", value: 3910 },
  { date: "Nov", value: 4180 },
  { date: "Dec", value: 4460 },
];

export function buildMockAnalyticsReport(range: DateRange): AnalyticsReport {
  const multiplier = range.preset === "7d" ? 0.28 : range.preset === "90d" ? 2.75 : range.preset === "12m" ? 8.6 : 1;
  const days = range.preset === "7d" ? 7 : range.preset === "90d" ? 30 : range.preset === "12m" ? 30 : 30;

  const daily = DAILY_SERIES_30D.slice(30 - days).map((v, i) => {
    const d = new Date(DEMO_NOW);
    d.setDate(d.getDate() - (days - 1 - i));
    const val = Math.round(v * (range.preset === "90d" ? 1.15 : range.preset === "12m" ? 1.3 : 1));
    return {
      date: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      value: val,
      secondary: Math.round(val * 0.68),
    };
  });

  const scale = (base: number) => Math.round(base * multiplier);

  return {
    isDemoData: true,
    range,
    metrics: [
      { key: "views", label: "Total Views", value: scale(3756), change: 18.4 },
      { key: "uniqueVisitors", label: "Unique Visitors", value: scale(2640), change: 14.2 },
      { key: "qrScans", label: "QR Scans", value: scale(949), change: 22.8 },
      { key: "whatsappClicks", label: "WhatsApp Clicks", value: scale(418), change: 16.5 },
      { key: "callClicks", label: "Call Clicks", value: scale(214), change: 7.2 },
      { key: "emailClicks", label: "Email Clicks", value: scale(162), change: -2.4 },
      { key: "contactDownloads", label: "Contact Downloads", value: scale(445), change: 19.1 },
      { key: "leadSubmissions", label: "Lead Submissions", value: scale(67), change: 24.0 },
    ],
    daily,
    monthly: MONTHLY_SERIES,
    trafficSources: [
      { label: "QR Code", value: scale(949) },
      { label: "Direct URL", value: scale(1120) },
      { label: "NFC Tap", value: scale(642) },
      { label: "LinkedIn", value: scale(598) },
      { label: "WhatsApp Share", value: scale(447) },
    ],
    devices: [
      { label: "Mobile (iOS & Android)", value: scale(2980) },
      { label: "Desktop", value: scale(654) },
      { label: "Tablet", value: scale(122) },
    ],
    topCards: [
      { cardId: "card_demo_1", name: "Aditi Sharma — Consulting", views: scale(2680), leads: scale(48), ctr: 18.6 },
      { cardId: "card_demo_3", name: "Speaker Profile", views: scale(780), leads: scale(14), ctr: 14.2 },
      { cardId: "card_demo_4", name: "Old Agency Card (2025)", views: scale(296), leads: scale(5), ctr: 9.4 },
    ],
  };
}

export const MOCK_ACTIVITY: ActivityItem[] = [
  {
    id: "act_1",
    type: "lead",
    title: "New enquiry from Zoya Merchant",
    description: "Submitted via Aditi Sharma — Consulting",
    createdAt: "2026-12-09T09:10:00+05:30",
  },
  {
    id: "act_2",
    type: "scan",
    title: "18 QR code scans recorded",
    description: "D2C Summit Bengaluru badge QR",
    createdAt: "2026-12-08T19:30:00+05:30",
  },
  {
    id: "act_3",
    type: "save",
    title: "12 vCard contact downloads",
    description: "Aditi Sharma — Consulting · iOS & Android",
    createdAt: "2026-12-08T14:05:00+05:30",
  },
  {
    id: "act_4",
    type: "team",
    title: "Kunal Joshi joined Northstar Growth Partners",
    description: "Assigned to Strategy department",
    createdAt: "2026-12-07T16:40:00+05:30",
  },
  {
    id: "act_5",
    type: "publish",
    title: "Updated Speaker Profile",
    description: "Added 2027 workshop service block",
    createdAt: "2026-12-06T11:20:00+05:30",
  },
];
