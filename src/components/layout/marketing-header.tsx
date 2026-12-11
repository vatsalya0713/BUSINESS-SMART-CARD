"use client";

import { LuArrowRight as ArrowRight, LuMenu as Menu } from "react-icons/lu";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { marketingNav } from "@/config/navigation";
import { cn } from "@/lib/utils";

export function MarketingHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-all duration-300",
        scrolled
          ? "border-border bg-card/95 shadow-xs backdrop-blur-md dark:bg-background/95"
          : "border-border/75 bg-background/90 backdrop-blur-sm",
      )}
    >
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex xl:gap-1">
          {marketingNav.map((item) => {
            const baseHref = item.href.split("#")[0];
            const active =
              baseHref !== "/features"
                ? pathname === baseHref || pathname.startsWith(`${baseHref}/`)
                : pathname === "/features" && !item.href.includes("#");
            return (
              <Link
                key={`${item.title}-${item.href}`}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md px-2.5 py-2 text-sm font-medium transition-colors xl:px-3",
                  active
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                )}
              >
                {item.title}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="outline" asChild className="hidden xl:inline-flex border-border bg-card hover:bg-secondary">
            <Link href="/dashboard">Demo Dashboard</Link>
          </Button>
          <Button variant="ghost" asChild className="hidden lg:inline-flex text-foreground hover:bg-secondary">
            <Link href="/login">Log in</Link>
          </Button>
          <Button asChild className="hidden lg:inline-flex bg-navy text-white hover:bg-navy/90 dark:bg-gold dark:text-navy dark:hover:bg-gold-light">
            <Link href="/signup">
              Create Free Card <ArrowRight className="size-4" />
            </Link>
          </Button>

          {/* Mobile & tablet drawer */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="lg:hidden bg-card" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-background">
              <SheetHeader>
                <SheetTitle>
                  <Logo />
                </SheetTitle>
              </SheetHeader>
              <nav className="mt-6 flex flex-col gap-1" aria-label="Mobile navigation">
                {marketingNav.map((item) => (
                  <Link
                    key={`${item.title}-${item.href}`}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "rounded-lg px-3 py-2.5 text-sm font-medium",
                      pathname === item.href
                        ? "bg-secondary text-foreground"
                        : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
                    )}
                  >
                    {item.title}
                  </Link>
                ))}
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                >
                  Demo Dashboard
                </Link>
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                >
                  Admin Panel (Demo)
                </Link>
              </nav>
              <div className="mt-6 flex flex-col gap-2 border-t pt-4">
                <Button variant="outline" asChild onClick={() => setMobileOpen(false)} className="bg-card">
                  <Link href="/login">Log in</Link>
                </Button>
                <Button asChild onClick={() => setMobileOpen(false)}>
                  <Link href="/signup">Create Your Free Card</Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
