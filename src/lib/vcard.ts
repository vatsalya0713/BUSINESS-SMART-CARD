import type { BusinessCard, CardPublicView } from "@/types";

import { normalisePhone, toSafeWebUrl } from "./safe-url";

/**
 * Escape text values per RFC 6350 / RFC 2426 and strip CR (`\r`) characters
 * so user-supplied values cannot inject additional vCard property lines.
 */
function esc(value: string): string {
  return value
    .replace(/\r/g, "")
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

/** Strip CR/LF completely from structured single-line header fields (emails, URLs, phones). */
function stripNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

/** Build a vCard 3.0 string (widest device support, incl. iOS/Android). */
export function buildVCard(card: BusinessCard | CardPublicView, publicUrl?: string): string {
  const { profile, business, contact } = card;
  const cleanName = stripNewlines(profile.fullName);
  const [first, ...rest] = cleanName.split(/\s+/);
  const last = rest.join(" ");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(last)};${esc(first ?? "")};;;`,
    `FN:${esc(cleanName)}`,
  ];
  if (business.companyName) lines.push(`ORG:${esc(business.companyName)}`);
  if (profile.designation) lines.push(`TITLE:${esc(profile.designation)}`);
  const phone = normalisePhone(contact.phone);
  if (phone) lines.push(`TEL;TYPE=CELL,VOICE:${stripNewlines(phone)}`);
  const wa = normalisePhone(contact.whatsapp);
  if (wa && wa !== phone) lines.push(`TEL;TYPE=WORK,VOICE:${stripNewlines(wa)}`);
  if (contact.email) lines.push(`EMAIL;TYPE=INTERNET,WORK:${esc(stripNewlines(contact.email))}`);
  const site = toSafeWebUrl(contact.website);
  if (site) lines.push(`URL:${stripNewlines(site)}`);
  const safePublicUrl = publicUrl ? toSafeWebUrl(publicUrl) : undefined;
  if (safePublicUrl) lines.push(`URL;TYPE=PROFILE:${stripNewlines(safePublicUrl)}`);
  if (contact.address) lines.push(`ADR;TYPE=WORK:;;${esc(contact.address)};;;;`);
  if (profile.bio) lines.push(`NOTE:${esc(profile.bio.slice(0, 280))}`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}

/** Trigger a client-side download of the vCard. Browser-only. */
export function downloadVCard(card: BusinessCard | CardPublicView, publicUrl?: string) {
  const blob = new Blob([buildVCard(card, publicUrl)], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${card.slug.replace(/[^a-z0-9_-]/gi, "-")}.vcf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
