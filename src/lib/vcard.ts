import type { BusinessCard } from "@/types";

import { normalisePhone, toSafeWebUrl } from "./safe-url";

/** Escape per RFC 6350 (vCard 4.0 / 3.0 compatible). */
function esc(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

/** Build a vCard 3.0 string (widest device support, incl. iOS/Android). */
export function buildVCard(card: BusinessCard, publicUrl?: string): string {
  const { profile, business, contact } = card;
  const [first, ...rest] = profile.fullName.trim().split(/\s+/);
  const last = rest.join(" ");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(last)};${esc(first ?? "")};;;`,
    `FN:${esc(profile.fullName)}`,
  ];
  if (business.companyName) lines.push(`ORG:${esc(business.companyName)}`);
  if (profile.designation) lines.push(`TITLE:${esc(profile.designation)}`);
  const phone = normalisePhone(contact.phone);
  if (phone) lines.push(`TEL;TYPE=CELL,VOICE:${phone}`);
  const wa = normalisePhone(contact.whatsapp);
  if (wa && wa !== phone) lines.push(`TEL;TYPE=WORK,VOICE:${wa}`);
  if (contact.email) lines.push(`EMAIL;TYPE=INTERNET,WORK:${esc(contact.email)}`);
  const site = toSafeWebUrl(contact.website);
  if (site) lines.push(`URL:${site}`);
  if (publicUrl) lines.push(`URL;TYPE=PROFILE:${publicUrl}`);
  if (contact.address) lines.push(`ADR;TYPE=WORK:;;${esc(contact.address)};;;;`);
  if (profile.bio) lines.push(`NOTE:${esc(profile.bio.slice(0, 280))}`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}

/** Trigger a client-side download of the vCard. Browser-only. */
export function downloadVCard(card: BusinessCard, publicUrl?: string) {
  const blob = new Blob([buildVCard(card, publicUrl)], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${card.slug}.vcf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
