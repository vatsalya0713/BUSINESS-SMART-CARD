/**
 * Safe URL helpers for user-supplied links.
 *
 * All links rendered from card data MUST pass through these helpers. They only
 * ever return http(s), mailto, tel or WhatsApp URLs — never `javascript:`,
 * `data:` or other executable schemes.
 */

const SAFE_WEB_PROTOCOLS = new Set(["http:", "https:"]);

/** Returns a normalised https URL or `null` when the input is unsafe/invalid. */
export function toSafeWebUrl(input: string | undefined | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withProtocol = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withProtocol);
    if (!SAFE_WEB_PROTOCOLS.has(url.protocol)) return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Keep digits and a single leading "+". */
export function normalisePhone(input: string | undefined | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  const plus = trimmed.startsWith("+") ? "+" : "";
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 6 || digits.length > 15) return null;
  return `${plus}${digits}`;
}

export function telHref(phone: string | undefined | null): string | null {
  const p = normalisePhone(phone);
  return p ? `tel:${p}` : null;
}

/** wa.me requires the number in international format without "+" or symbols. */
export function whatsappHref(phone: string | undefined | null, message?: string): string | null {
  const p = normalisePhone(phone);
  if (!p) return null;
  const digits = p.replace(/^\+/, "");
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${text}`;
}

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

export function isValidEmail(input: string | undefined | null): boolean {
  return !!input && EMAIL_RE.test(input.trim());
}

export function mailtoHref(email: string | undefined | null, subject?: string): string | null {
  if (!email || !isValidEmail(email)) return null;
  const q = subject ? `?subject=${encodeURIComponent(subject)}` : "";
  return `mailto:${email.trim()}${q}`;
}

export function directionsHref(query: string | undefined | null): string | null {
  if (!query || !query.trim()) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query.trim())}`;
}

/** Display-friendly host, e.g. "https://www.acme.in/about" -> "acme.in/about" */
export function prettyUrl(input: string | undefined | null): string {
  const safe = toSafeWebUrl(input);
  if (!safe) return "";
  const u = new URL(safe);
  const path = u.pathname === "/" ? "" : u.pathname.replace(/\/$/, "");
  return `${u.hostname.replace(/^www\./, "")}${path}`;
}
