"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/shared/logo";
import { SocialPlatformIcon } from "@/components/shared/social-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { footerNav } from "@/config/navigation";
import { siteConfig } from "@/config/site";

export function MarketingFooter() {
  const [email, setEmail] = useState("");

  function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    toast.success("Subscribed to product updates (demo)");
    setEmail("");
  }

  return (
    <footer className="border-t border-[#E9DDCC] bg-[#F7F4ED] dark:border-border dark:bg-background">
      <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#C69A43]/55 to-transparent" />
      <div className="container-page py-16">
        <div className="grid gap-10 lg:grid-cols-[1.5fr_repeat(4,1fr)]">
          <div className="space-y-4">
            <Logo />
            <p className="type-body-sm max-w-xs text-muted-foreground">
              The Digital Business Identity Platform transforming physical and digital networking for professionals, teams, and modern enterprises.
            </p>
            <form onSubmit={handleSubscribe} className="flex max-w-xs gap-2">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Work email for updates"
                aria-label="Newsletter email"
                className="bg-card"
              />
              <Button
                type="submit"
                size="sm"
                className="h-10 shrink-0 bg-[#101F3C] px-4 text-white hover:bg-[#182D56] dark:bg-[#C69A43] dark:text-[#101F3C]"
              >
                Join
              </Button>
            </form>
            <div className="flex items-center gap-2 pt-1">
              <a
                href={siteConfig.social.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Business Smart Card on LinkedIn"
                className="inline-flex size-8 items-center justify-center rounded-full border bg-card text-muted-foreground transition-colors hover:border-gold/60 hover:text-foreground"
              >
                <SocialPlatformIcon platform="linkedin" className="size-3.5" />
              </a>
              <a
                href={siteConfig.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Business Smart Card on Instagram"
                className="inline-flex size-8 items-center justify-center rounded-full border bg-card text-muted-foreground transition-colors hover:border-gold/60 hover:text-foreground"
              >
                <SocialPlatformIcon platform="instagram" className="size-3.5" />
              </a>
              <a
                href={siteConfig.social.youtube}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Business Smart Card on YouTube"
                className="inline-flex size-8 items-center justify-center rounded-full border bg-card text-muted-foreground transition-colors hover:border-gold/60 hover:text-foreground"
              >
                <SocialPlatformIcon platform="youtube" className="size-3.5" />
              </a>
              <a
                href={siteConfig.social.twitter}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Business Smart Card Website & X"
                className="inline-flex size-8 items-center justify-center rounded-full border bg-card text-muted-foreground transition-colors hover:border-gold/60 hover:text-foreground"
              >
                <SocialPlatformIcon platform="twitter" className="size-3.5" />
              </a>
            </div>
            <p className="type-caption text-muted-foreground">{siteConfig.address}</p>
          </div>

          {footerNav.map((group) => (
            <div key={group.label}>
              <h3 className="type-overline text-foreground">{group.label}</h3>
              <ul className="mt-4 space-y-2.5">
                {group.items.map((item) => (
                  <li key={`${group.label}-${item.title}-${item.href}`}>
                    <Link
                      href={item.href}
                      className="type-body-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#E9DDCC] pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center dark:border-border">
          <p>© {new Date().getFullYear()} Business Smart Card. Crafted for India &amp; global teams.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/dashboard" className="hover:text-foreground">
              User Dashboard
            </Link>
            <Link href="/admin" className="hover:text-foreground">
              Super Admin
            </Link>
            <Link href="/onboarding" className="hover:text-foreground">
              Onboarding
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
