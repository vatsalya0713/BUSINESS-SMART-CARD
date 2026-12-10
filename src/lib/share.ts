/**
 * Builds the rich multi-line WhatsApp share message using the card owner's name
 * and canonical public URL so recipients immediately recognize whose card is shared.
 */
export function buildWhatsAppShareMessage(ownerName: string, url: string): string {
  const cleanName = ownerName.trim();
  if (cleanName) {
    return `Connect with ${cleanName}'s digital business card:\n\n${url}`;
  }
  return `View this digital business card:\n\n${url}`;
}

/**
 * Returns the encoded `https://wa.me/?text=...` share URL for a published business card.
 */
export function buildWhatsAppShareHref(ownerName: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(buildWhatsAppShareMessage(ownerName, url))}`;
}
