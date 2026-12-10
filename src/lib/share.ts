/**
 * Builds the canonical WhatsApp direct-contact prefilled message when opening
 * a card owner's WhatsApp chat from the public business card.
 */
export function buildWhatsAppContactMessage(personName: string): string {
  const cleanName = personName.trim();
  if (cleanName) {
    return `Hello ${cleanName}, I found your digital business card and would like to connect.`;
  }
  return "Hello, I found your digital business card and would like to connect.";
}

/**
 * Builds the canonical WhatsApp prefilled message when clicking WhatsApp
 * inside a shared interactive Business Smart Card PDF.
 */
export function buildWhatsAppPdfContactMessage(personName: string): string {
  const cleanName = personName.trim();
  if (cleanName) {
    return `Hello ${cleanName}, I received your digital business card and would like to connect.`;
  }
  return "Hello, I received your digital business card and would like to connect.";
}

/**
 * Builds the rich multi-line WhatsApp share message using the card owner's name
 * and canonical public URL so recipients immediately recognize whose card is shared.
 */
export function buildWhatsAppShareMessage(ownerName: string, url: string): string {
  const cleanName = ownerName.trim();
  if (cleanName) {
    return `Here is ${cleanName}'s Digital Business Card.\n\nView the card, see both sides, save contact and connect:\n\n${url}`;
  }
  return `View this Digital Business Card, see both sides, save contact and connect:\n\n${url}`;
}

/**
 * Returns the encoded `https://wa.me/?text=...` share URL for a published business card.
 */
export function buildWhatsAppShareHref(ownerName: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(buildWhatsAppShareMessage(ownerName, url))}`;
}
