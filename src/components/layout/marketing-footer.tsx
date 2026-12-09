"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/shared/logo";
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
    <footer className="border-t bg-subtle">
      <div className="container-page py-14">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="space-y-4">
            <Logo />
            <p className="type-body-sm max-w-xs text-muted-foreground">
              The Digital Business Identity Platform for professionals, teams and modern Indian enterprises.
            </p>
            <form onSubmit={handleSubscribe} className="flex max-w-xs gap-2">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Work email for updates"
                aria-label="Newsletter email"
              />
              <Button type="submit" size="sm" className="h-10 shrink-0">
                Join
              </Button>
            </form>
            <p className="type-caption text-muted-foreground">{siteConfig.address}</p>
          </div>

          {footerNav.map((group) => (
            <div key={group.label}>
              <h3 className="type-overline text-foreground">{group.label}</h3>
              <ul className="mt-4 space-y-2.5">
                {group.items.map((item) => (
                  <li key={item.href}>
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

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Business Smart Card. Built for India &amp; global teams.</p>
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
