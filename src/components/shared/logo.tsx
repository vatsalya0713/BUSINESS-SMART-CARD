import Link from "next/link";
import { cn } from "@/lib/utils";

/** Brand mark: a stylised card with a contactless arc. Pure SVG, theme aware. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7", className)}>
      <rect width="32" height="32" rx="8" className="fill-navy dark:fill-ivory" />
      <rect x="7" y="10" width="14" height="12" rx="2.5" className="fill-ivory dark:fill-navy" />
      <rect x="9.5" y="13" width="6" height="1.6" rx=".8" className="fill-navy dark:fill-ivory" />
      <rect x="9.5" y="16.4" width="8.5" height="1.6" rx=".8" className="fill-navy/45 dark:fill-ivory/45" />
      <path d="M23.2 12.4a6 6 0 0 1 0 7.2" strokeWidth="1.8" strokeLinecap="round" fill="none" stroke="#C69A43" />
      <path d="M25.6 10.4a9.2 9.2 0 0 1 0 11.2" strokeWidth="1.8" strokeLinecap="round" fill="none" stroke="#E4C57A" />
    </svg>
  );
}

export function Logo({ className, href = "/", showText = true }: { className?: string; href?: string; showText?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 rounded-md", className)} aria-label="Business Smart Card home">
      <LogoMark />
      {showText && (
        <span className="text-[15px] font-semibold tracking-tight">
          Business<span className="text-muted-foreground"> Smart Card</span>
        </span>
      )}
    </Link>
  );
}
