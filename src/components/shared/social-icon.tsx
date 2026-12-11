import {
  FaBehance,
  FaDribbble,
  FaFacebookF,
  FaGithub,
  FaInstagram,
  FaLinkedinIn,
  FaWhatsapp,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";
import { LuGlobe } from "react-icons/lu";

import { cn } from "@/lib/utils";
import type { SocialPlatform } from "@/types";

export function WhatsAppIcon({ className }: { className?: string }) {
  return <FaWhatsapp className={cn("size-4 shrink-0", className)} aria-hidden="true" />;
}

/**
 * Clean vector icons for social platforms powered by react-icons.
 */
export function SocialPlatformIcon({
  platform,
  className,
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  const cls = cn("size-4 shrink-0", className);
  switch (platform) {
    case "linkedin":
      return <FaLinkedinIn className={cls} aria-hidden="true" />;
    case "instagram":
      return <FaInstagram className={cls} aria-hidden="true" />;
    case "twitter":
      return <FaXTwitter className={cls} aria-hidden="true" />;
    case "youtube":
      return <FaYoutube className={cls} aria-hidden="true" />;
    case "github":
      return <FaGithub className={cls} aria-hidden="true" />;
    case "facebook":
      return <FaFacebookF className={cls} aria-hidden="true" />;
    case "dribbble":
      return <FaDribbble className={cls} aria-hidden="true" />;
    case "behance":
      return <FaBehance className={cls} aria-hidden="true" />;
    default:
      return <LuGlobe className={cls} aria-hidden="true" />;
  }
}
